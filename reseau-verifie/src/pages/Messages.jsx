import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Send, Plus, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import Identicon from '../components/Identicon';

function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return `il y a ${Math.floor(s / 86400)} j`;
}

export default function Messages() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activePseudo, setActivePseudo] = useState(null);
  const [text, setText] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const scrollRef = useRef(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('messages')
      .select('*, from_profile:profiles!messages_from_id_fkey(pseudo), to_profile:profiles!messages_to_id_fkey(pseudo)')
      .or(`from_id.eq.${profile.id},to_id.eq.${profile.id}`)
      .order('created_at', { ascending: true });
    setMessages(data || []);
  }, [profile.id]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('messages-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, load)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [load]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, activeId]);

  async function runSearch(q) {
    setSearch(q);
    if (!q.trim()) return setResults([]);
    const { data } = await supabase.from('profiles').select('id, pseudo').eq('status', 'approved').ilike('pseudo', `%${q.trim()}%`).neq('id', profile.id).limit(6);
    setResults(data || []);
  }

  async function send() {
    if (!text.trim() || !activeId) return;
    const t = text;
    setText('');
    await supabase.from('messages').insert({ from_id: profile.id, to_id: activeId, content: t.trim() });
    await load();
  }

  // liste des conversations distinctes
  const convos = {};
  messages.forEach((m) => {
    const otherId = m.from_id === profile.id ? m.to_id : m.from_id;
    const otherPseudo = m.from_id === profile.id ? m.to_profile?.pseudo : m.from_profile?.pseudo;
    convos[otherId] = { id: otherId, pseudo: otherPseudo, last: m };
  });
  const convoList = Object.values(convos).sort((a, b) => new Date(b.last.created_at) - new Date(a.last.created_at));

  const thread = activeId ? messages.filter((m) => m.from_id === activeId || m.to_id === activeId) : [];

  return (
    <div style={{ display: 'flex', gap: 18, height: 'calc(100vh - 56px)', maxHeight: 640 }}>
      <div style={{ width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: 0 }}>Messages</h2>
          <button onClick={() => setShowNew((s) => !s)} className="btn btn-subtle" style={{ padding: 6 }}>
            <Plus size={14} />
          </button>
        </div>

        {showNew && (
          <div className="card" style={{ marginBottom: 10, padding: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="muted" style={{ fontSize: 12 }}>Rechercher un pseudo</span>
              <X size={13} style={{ cursor: 'pointer' }} onClick={() => setShowNew(false)} />
            </div>
            <input value={search} onChange={(e) => runSearch(e.target.value)} placeholder="Pseudonyme" className="mono" />
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => { setActiveId(r.id); setActivePseudo(r.pseudo); setShowNew(false); setSearch(''); setResults([]); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 6, textAlign: 'left' }}
                >
                  <Identicon seed={r.pseudo} size={22} />
                  <span className="mono" style={{ fontSize: 12.5 }}>{r.pseudo}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
          {convoList.length === 0 && !showNew && <p className="muted" style={{ fontSize: 12, padding: 12 }}>Aucune conversation.</p>}
          {convoList.map((c) => (
            <button
              key={c.id}
              onClick={() => { setActiveId(c.id); setActivePseudo(c.pseudo); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, border: 'none', cursor: 'pointer', textAlign: 'left', background: activeId === c.id ? 'var(--surface-alt)' : 'transparent' }}
            >
              <Identicon seed={c.pseudo} size={26} />
              <div style={{ minWidth: 0 }}>
                <div className="mono" style={{ fontSize: 12.5 }}>{c.pseudo}</div>
                <div className="muted" style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>{c.last.content}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', padding: 0 }}>
        {!activeId && <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><p className="muted">Choisissez une conversation.</p></div>}
        {activeId && (
          <>
            <div style={{ padding: 12, borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Identicon seed={activePseudo} size={26} />
              <span className="mono" style={{ fontSize: 13 }}>{activePseudo}</span>
            </div>
            <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {thread.map((m) => (
                <div key={m.id} style={{ alignSelf: m.from_id === profile.id ? 'flex-end' : 'flex-start', maxWidth: '75%' }}>
                  <div style={{ background: m.from_id === profile.id ? 'var(--accent)' : 'var(--surface-alt)', color: m.from_id === profile.id ? '#fff' : 'var(--text)', padding: '8px 12px', borderRadius: 10, fontSize: 13.5 }}>
                    {m.content}
                  </div>
                  <div className="muted" style={{ fontSize: 10, marginTop: 3, textAlign: m.from_id === profile.id ? 'right' : 'left' }}>{timeAgo(m.created_at)}</div>
                </div>
              ))}
            </div>
            <div style={{ padding: 10, borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Votre message…" onKeyDown={(e) => e.key === 'Enter' && send()} />
              <button onClick={send} disabled={!text.trim()} className="btn btn-primary"><Send size={14} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
