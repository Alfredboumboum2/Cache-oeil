import React from 'react';
import { Clock, XCircle } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

export default function Pending() {
  const { profile, signOut } = useAuth();
  const rejected = profile?.status === 'rejected';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 380 }}>
        {rejected ? <XCircle size={32} color="var(--danger)" /> : <Clock size={32} color="var(--accent)" />}
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '16px 0 8px' }}>
          {rejected ? 'Demande refusée' : 'Vérification en cours'}
        </h2>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
          {rejected
            ? "Votre demande d'inscription n'a pas été validée par l'administrateur."
            : "Votre inscription a bien été reçue. L'administrateur doit vérifier votre photo et vos informations avant d'activer votre compte."}
        </p>
        <button onClick={signOut} className="btn btn-ghost" style={{ marginTop: 20 }}>Se déconnecter</button>
      </div>
    </div>
  );
}
