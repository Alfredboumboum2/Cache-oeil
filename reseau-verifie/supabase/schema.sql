-- ============================================================
-- SCHÉMA DE BASE DE DONNÉES — Réseau vérifié
-- À exécuter dans Supabase : Éditeur SQL (SQL Editor) > New query > Run
-- ============================================================

-- Extension nécessaire pour générer des identifiants uniques
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- TABLE : profiles (données publiques, visibles des membres approuvés)
-- ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text unique not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABLE : verifications (données sensibles : contact + photo)
-- Visible uniquement par le propriétaire et l'administrateur
-- ------------------------------------------------------------
create table public.verifications (
  id uuid primary key references public.profiles(id) on delete cascade,
  contact_type text not null check (contact_type in ('email','phone')),
  contact_value text not null,
  photo_path text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABLE : posts (fil public)
-- ------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  image_path text,
  created_at timestamptz not null default now()
);

create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

-- ------------------------------------------------------------
-- TABLE : messages (messagerie privée)
-- ------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABLES : forums
-- ------------------------------------------------------------
create table public.forum_categories (
  id text primary key,
  name text not null,
  description text
);

insert into public.forum_categories (id, name, description) values
  ('general', 'Général', 'Discussions libres.'),
  ('entraide', 'Entraide', 'Demandez de l''aide.'),
  ('debats', 'Débats', 'Confrontez vos idées.'),
  ('securite', 'Vie privée & sécurité', 'Anonymat et sécurité numérique.');

create table public.forum_threads (
  id uuid primary key default gen_random_uuid(),
  category_id text not null references public.forum_categories(id),
  title text not null,
  author_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.forum_threads(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- FONCTIONS UTILITAIRES (SECURITY DEFINER pour éviter la récursion RLS)
-- ============================================================
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce((select is_admin from public.profiles where id = uid), false);
$$;

create or replace function public.is_approved(uid uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce((select status = 'approved' from public.profiles where id = uid), false);
$$;

-- ============================================================
-- ACTIVATION DE LA SÉCURITÉ AU NIVEAU DES LIGNES (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.verifications enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.messages enable row level security;
alter table public.forum_categories enable row level security;
alter table public.forum_threads enable row level security;
alter table public.forum_replies enable row level security;

-- ---------------- profiles ----------------
create policy "voir son propre profil" on public.profiles
  for select using (auth.uid() = id);
create policy "voir les profils approuvés" on public.profiles
  for select using (status = 'approved');
create policy "admin voit tout" on public.profiles
  for select using (public.is_admin(auth.uid()));
create policy "creer son profil a l'inscription" on public.profiles
  for insert with check (auth.uid() = id);
create policy "admin modifie le statut" on public.profiles
  for update using (public.is_admin(auth.uid()));

-- ---------------- verifications ----------------
create policy "voir sa propre verification" on public.verifications
  for select using (auth.uid() = id);
create policy "admin voit les verifications" on public.verifications
  for select using (public.is_admin(auth.uid()));
create policy "creer sa verification" on public.verifications
  for insert with check (auth.uid() = id);

-- ---------------- posts ----------------
create policy "lire le fil si approuve" on public.posts
  for select using (public.is_approved(auth.uid()) or public.is_admin(auth.uid()));
create policy "publier si approuve" on public.posts
  for insert with check (author_id = auth.uid() and public.is_approved(auth.uid()));
create policy "supprimer son propre post" on public.posts
  for delete using (author_id = auth.uid());

-- ---------------- likes ----------------
create policy "lire les likes si approuve" on public.likes
  for select using (public.is_approved(auth.uid()) or public.is_admin(auth.uid()));
create policy "aimer si approuve" on public.likes
  for insert with check (user_id = auth.uid() and public.is_approved(auth.uid()));
create policy "retirer son like" on public.likes
  for delete using (user_id = auth.uid());

-- ---------------- messages ----------------
create policy "lire ses messages" on public.messages
  for select using (auth.uid() = from_id or auth.uid() = to_id);
create policy "envoyer un message si approuve" on public.messages
  for insert with check (from_id = auth.uid() and public.is_approved(auth.uid()));

-- ---------------- forums ----------------
create policy "categories publiques" on public.forum_categories
  for select using (true);

create policy "lire les fils si approuve" on public.forum_threads
  for select using (public.is_approved(auth.uid()) or public.is_admin(auth.uid()));
create policy "creer un fil si approuve" on public.forum_threads
  for insert with check (author_id = auth.uid() and public.is_approved(auth.uid()));

create policy "lire les reponses si approuve" on public.forum_replies
  for select using (public.is_approved(auth.uid()) or public.is_admin(auth.uid()));
create policy "repondre si approuve" on public.forum_replies
  for insert with check (author_id = auth.uid() and public.is_approved(auth.uid()));

-- ============================================================
-- STOCKAGE (Storage) — buckets à créer manuellement dans le tableau de bord
-- Storage > New bucket :
--   1) "verification-photos"  -> PRIVÉ (décoché "Public bucket")
--   2) "post-photos"          -> PUBLIC (coché "Public bucket")
-- Puis exécuter les politiques ci-dessous.
-- ============================================================

create policy "upload sa propre photo de verification"
on storage.objects for insert
with check (
  bucket_id = 'verification-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "voir sa propre photo de verification"
on storage.objects for select
using (
  bucket_id = 'verification-photos'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin(auth.uid())
  )
);

create policy "poster une photo publique si approuve"
on storage.objects for insert
with check (
  bucket_id = 'post-photos'
  and public.is_approved(auth.uid())
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "voir les photos publiques"
on storage.objects for select
using (bucket_id = 'post-photos');

-- ============================================================
-- DERNIÈRE ÉTAPE MANUELLE (à faire après ta propre inscription sur le site) :
-- Rends-toi dans Table editor > profiles, trouve ta ligne, et mets :
--   status = approved
--   is_admin = true
-- C'est ce qui te donne accès au panneau d'administration.
-- ============================================================
