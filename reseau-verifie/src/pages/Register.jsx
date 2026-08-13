import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, ArrowLeft, Loader2, Camera } from 'lucide-react';
import { supabase, toAuthEmail } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

export default function Register() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [pseudo, setPseudo] = useState('');
  const [contactType, setContactType] = useState('phone');
  const [contactValue, setContactValue] = useState('');
  const [password, setPassword] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function onPhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSubmit() {
    setError('');
    const cleanPseudo = pseudo.trim();
    if (cleanPseudo.length < 3) return setError('Le pseudonyme doit faire au moins 3 caractères.');
    if (!contactValue.trim()) return setError(contactType === 'email' ? 'Entrez un e-mail.' : 'Entrez un numéro de téléphone.');
    if (password.length < 6) return setError('Le mot de passe doit faire au moins 6 caractères.');
    if (!photo) return setError('Une photo est requise pour vérifier votre identité.');

    setBusy(true);
    try {
      const authEmail = toAuthEmail(contactType, contactValue.trim());

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: authEmail,
        password,
      });
      if (signUpError) throw signUpError;

      const userId = signUpData.user?.id;
      if (!userId) throw new Error("Impossible de créer le compte. Vérifiez la configuration Supabase (confirmation d'e-mail doit être désactivée).");

      // upload de la photo de vérification (bucket privé)
      const ext = photo.name.split('.').pop() || 'jpg';
      const path = `${userId}/verification.${ext}`;
      const { error: uploadError } = await supabase.storage.from('verification-photos').upload(path, photo, { upsert: true });
      if (uploadError) throw uploadError;

      // profil public (statut "pending")
      const { error: profileError } = await supabase.from('profiles').insert({
        id: userId,
        pseudo: cleanPseudo,
        status: 'pending',
      });
      if (profileError) throw profileError;

      // données sensibles (contact + photo)
      const { error: verifError } = await supabase.from('verifications').insert({
        id: userId,
        contact_type: contactType,
        contact_value: contactValue.trim(),
        photo_path: path,
      });
      if (verifError) throw verifError;

      await refreshProfile();
      navigate('/en-attente');
    } catch (e) {
      setError(e.message || "Une erreur s'est produite.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--muted)', fontSize: 13, marginBottom: 22, textDecoration: 'none' }}>
          <ArrowLeft size={14} /> retour
        </Link>

        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 4 }}>Créer un compte</h2>
        <p className="muted" style={{ fontSize: 13, marginBottom: 20 }}>
          Chaque inscription est vérifiée manuellement avant activation.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} placeholder="Pseudonyme" className="mono" />

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setContactType('phone')}
              className={`btn ${contactType === 'phone' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              Téléphone
            </button>
            <button
              onClick={() => setContactType('email')}
              className={`btn ${contactType === 'email' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              E-mail
            </button>
          </div>

          <input
            value={contactValue}
            onChange={(e) => setContactValue(e.target.value)}
            placeholder={contactType === 'email' ? 'nom@exemple.com' : '+224 6XX XX XX XX'}
            type={contactType === 'email' ? 'email' : 'tel'}
          />

          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" type="password" />

          <label
            htmlFor="photo-upload"
            className="card"
            style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', padding: 12 }}
          >
            {photoPreview ? (
              <img src={photoPreview} alt="aperçu" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8 }} />
            ) : (
              <div style={{ width: 44, height: 44, borderRadius: 8, background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Camera size={18} color="var(--muted)" />
              </div>
            )}
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>Photo de vérification</div>
              <div className="muted" style={{ fontSize: 11.5 }}>Visible uniquement par l'administrateur</div>
            </div>
          </label>
          <input id="photo-upload" type="file" accept="image/*" onChange={onPhotoChange} style={{ display: 'none' }} />
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 12, background: '#FF6B6B15', border: '1px solid #FF6B6B33', padding: '8px 12px', borderRadius: 8 }}>
            {error}
          </div>
        )}

        <button onClick={handleSubmit} disabled={busy} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}>
          {busy ? <Loader2 size={15} /> : <Shield size={15} />}
          Envoyer ma demande d'inscription
        </button>

        <p style={{ textAlign: 'center', fontSize: 13, marginTop: 18 }}>
          Déjà inscrit ? <Link to="/connexion" style={{ color: 'var(--accent2)', fontWeight: 600 }}>Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
