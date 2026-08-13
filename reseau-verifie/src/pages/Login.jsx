import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, ArrowLeft, Loader2 } from 'lucide-react';
import { supabase, toAuthEmail } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [contactValue, setContactValue] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setError('');
    if (!contactValue.trim() || !password) return setError('Remplissez tous les champs.');
    setBusy(true);
    try {
      const contactType = contactValue.includes('@') ? 'email' : 'phone';
      const authEmail = toAuthEmail(contactType, contactValue.trim());
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: authEmail, password });
      if (signInError) throw new Error('Identifiants incorrects.');
      await refreshProfile();
      navigate('/app');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--muted)', fontSize: 13, marginBottom: 22, textDecoration: 'none' }}>
          <ArrowLeft size={14} /> retour
        </Link>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 20 }}>Connexion</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input value={contactValue} onChange={(e) => setContactValue(e.target.value)} placeholder="Téléphone ou e-mail" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" type="password" />
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 12, background: '#FF6B6B15', border: '1px solid #FF6B6B33', padding: '8px 12px', borderRadius: 8 }}>
            {error}
          </div>
        )}

        <button onClick={handleSubmit} disabled={busy} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}>
          {busy ? <Loader2 size={15} /> : <Lock size={15} />}
          Entrer
        </button>

        <p style={{ textAlign: 'center', fontSize: 13, marginTop: 18 }}>
          Pas encore de compte ? <Link to="/inscription" style={{ color: 'var(--accent2)', fontWeight: 600 }}>Créer un compte</Link>
        </p>
      </div>
    </div>
  );
}
