import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ maxWidth: 560, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--surface-alt)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={26} color="var(--accent)" />
          </div>
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 38, lineHeight: 1.15, margin: '0 0 14px' }}>
          Une communauté <span style={{ color: 'var(--accent)' }}>vérifiée</span>.
        </h1>
        <p className="muted" style={{ fontSize: 16, lineHeight: 1.6, maxWidth: 440, margin: '0 auto 32px' }}>
          Chaque membre est validé manuellement avant de rejoindre le réseau.
          Inscription par téléphone ou e-mail, avec une photo de vérification.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/inscription" className="btn btn-primary">Créer un compte</Link>
          <Link to="/connexion" className="btn btn-ghost">Se connecter</Link>
        </div>
      </div>
    </div>
  );
}
