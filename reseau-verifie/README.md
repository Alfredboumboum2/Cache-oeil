# Réseau vérifié — guide de mise en ligne

Ce projet est prêt à être connecté à ton projet Supabase et publié sur Vercel.
Les clés dans `.env` sont déjà remplies avec ton projet.

## 1. Configurer la base de données Supabase

1. Va sur https://supabase.com/dashboard, ouvre ton projet.
2. Menu de gauche → **SQL Editor** → **New query**.
3. Ouvre le fichier `supabase/schema.sql` de ce projet, copie tout son contenu, colle-le dans l'éditeur, puis clique **Run**.
4. Menu de gauche → **Storage** → **New bucket** :
   - Crée un bucket nommé exactement `verification-photos`, et **laisse la case "Public bucket" décochée**.
   - Crée un second bucket nommé exactement `post-photos`, et **coche "Public bucket"**.
5. Menu de gauche → **Authentication** → **Providers** → **Email** :
   - Désactive **"Confirm email"** (sinon les comptes resteront bloqués en attente de confirmation par e-mail, ce qui ne correspond pas à ton système d'approbation manuelle).

## 2. Installer et tester en local (optionnel)

```bash
npm install
npm run dev
```

Ouvre l'adresse affichée (ex: http://localhost:5173).

## 3. Envoyer le code sur GitHub

```bash
git init
git add .
git commit -m "premier envoi"
git branch -M main
git remote add origin https://github.com/TON-NOM-UTILISATEUR/reseau-verifie.git
git push -u origin main
```

(Crée d'abord un dépôt vide sur github.com nommé `reseau-verifie`.)

## 4. Déployer sur Vercel

1. Sur vercel.com, clique **Add New → Project**, choisis ton dépôt GitHub `reseau-verifie`.
2. Vercel détecte automatiquement Vite. Avant de cliquer "Deploy", ouvre **Environment Variables** et ajoute :
   - `VITE_SUPABASE_URL` = `https://lzfmeaqjophwyztdwlsq.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = (la longue clé que tu m'as donnée)
3. Clique **Deploy**. Après une minute, ton site est en ligne à une adresse `xxx.vercel.app`.
4. Pour un nom de domaine personnalisé : Vercel → ton projet → **Settings → Domains** → ajoute ton domaine et suis les instructions DNS.

## 5. Devenir administrateur

1. Va sur ton site en ligne, inscris-toi normalement (avec ta photo, ton téléphone ou e-mail).
2. Dans Supabase → **Table Editor** → table `profiles`, trouve la ligne avec ton pseudo.
3. Modifie cette ligne : mets `status` = `approved` et `is_admin` = `true`.
4. Recharge le site, connecte-toi : le menu **Administration** apparaît. Depuis là, tu approuves ou rejettes toutes les nouvelles inscriptions (avec photo et contact visibles).

## Notes importantes

- Les photos de vérification (`verification-photos`) ne sont **jamais visibles par les autres membres**, uniquement par toi (administrateur).
- Les photos publiées dans le fil (`post-photos`) sont visibles par tous les membres approuvés.
- Les numéros de téléphone et e-mails sont stockés uniquement dans la table `verifications`, accessible uniquement au propriétaire du compte et à l'administrateur.
- Pense à informer tes membres de la manière dont leurs données (photo, contact) seront utilisées et conservées — c'est une bonne pratique, même en dehors de toute obligation légale.
