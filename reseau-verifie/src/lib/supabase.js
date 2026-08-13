import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Transforme un numéro de téléphone en "email interne" utilisé par
// Supabase Auth (qui exige un email), sans jamais l'afficher à l'utilisateur.
export function toAuthEmail(contactType, contactValue) {
  if (contactType === 'email') return contactValue.trim().toLowerCase();
  const digits = contactValue.replace(/\D/g, '');
  return `tel${digits}@compte.local`;
}
