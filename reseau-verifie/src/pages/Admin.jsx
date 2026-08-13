import React, { useEffect, useState, useCallback } from 'react';
import { Check, X, ShieldCheck, Phone, Mail } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Identicon from '../components/Identicon';

export default function Admin() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, pseudo, status, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    const withDetails = await Promise.all(
      (profiles || []).map(async (p) => {
        const { data: verif } = await supabase.from('verifications').select('*').eq('id', p.id).single();
        let photoUrl = null;
        if (verif?.photo_path) {
          const { data: signed } = await supabase.storage.from('verification-photos').createSignedUrl(verif.photo_path, 300);
          photoUrl = signed?.signedUrl || null;
        }
        return { ...p, verif, photoUrl };
      })
    );
    setPending(withDetails);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(id, status) {
    await supabase.from('profiles').update({ status }).eq('id', id);
    setPending((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '28px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <ShieldCheck size={22} color="var(--accent)" />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: 0 }}>Demandes en attente</h2>
      </div>

      {loading && <p className="muted">Chargement…</p>}
      {!loading && pending.length === 0 && <p className="muted">Aucune demande en attente pour le moment.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {pending.map((p) => (
          <div key={p.id} className="card" style={{ display: 'flex', gap: 14 }}>
            {p.photoUrl ? (
              <img src={p.photoUrl} alt="vérification" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10 }} />
            ) : (
              <Identicon seed={p.pseudo} size={64} />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{p.pseudo}</div>
              <div className="muted" style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                {p.verif?.contact_type === 'email' ? <Mail size={12} /> : <Phone size={12} />}
                {p.verif?.contact_value}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button onClick={() => decide(p.id, 'approved')} className="btn btn-primary" style={{ padding: '6px 12px', fontSize: 13 }}>
                  <Check size={14} /> Approuver
                </button>
                <button onClick={() => decide(p.id, 'rejected')} className="btn btn-danger" style={{ padding: '6px 12px', fontSize: 13 }}>
                  <X size={14} /> Rejeter
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
