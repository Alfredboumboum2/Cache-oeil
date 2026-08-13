import React, { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, Plus, Send } from 'lucide-react';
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

export default function Forums() {
  const { profile } = useAuth();
  const [categories, setCategories] = useState([]);
  const [catId, setCatId] = useState(null);
  const [threads, setThreads] = useState([]);
  const [threadId, setThreadId] = useState(null);
  const [replies, setReplies] = useState([]);
  const [showNewThread, setShowNewThread] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [reply, setReply] = useState('');

  useEffect(() => {
    supabase.from('forum_categories').select('*').then(({ data }) => setCategories(data || []));
  }, []);

  const loadThreads = useCallback(async (cid) => {
    const { data } = await supabase
      .from('forum_threads')
      .select('*, author:profiles(pseudo)')
      .eq('category_id', cid)
      .order('created_at', { ascending: false });
    setThreads(data || []);
  }, []);

  const loadReplies = useCallback(async (tid) => {
    const { data } = await supabase
      .from('forum_replies')
      .select('*, author:profiles(pseudo)')
      .eq('thread_id', tid)
      .order('created_at', { ascending: true });
    setReplies(data || []);
  }, []);

  useEffect(() => {
    if (catId) loadThreads(catId);
  }, [catId, loadThreads]);

  useEffect(() => {
    if (threadId) loadReplies(threadId);
  }, [threadId, loadReplies]);

  async function createThread() {
    if (!title.trim() || !body.trim()) return;
    const { data, error } = await supabase
      .from('forum_threads')
      .insert({ category_id: catId, title: title.trim(), author_id: profile.id })
      .select()
      .single();
    if (error) return alert(error.message);
    await supabase.from('forum_replies').insert({ thread_id: data.id, author_id: profile.id, content: body.trim() });
    setTitle('');
    setBody('');
    setShowNewThread(false);
    await loadThreads(catId);
    setThreadId(data.id);
  }

  async function sendReply() {
    if (!reply.trim()) return;
    const t = reply;
    setReply('');
    await supabase.from('forum_replies').insert({ thread_id: threadId, author_id: profile.id, content: t.trim() });
    await loadReplies(threadId);
  }

  if (!catId) {
    return (
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 16 }}>Forums</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {categories.map((c) => (
            <button key={c.id} onClick={() => setCatId(c.id)} className="card" style={{ textAlign: 'left', cursor: 'pointer' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>{c.name}</div>
              <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{c.description}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const cat = categories.find((c) => c.id === catId);
  const thread = threads.find((t) => t.id === threadId);

  if (thread) {
    return (
      <div>
        <button onClick={() => setThreadId(null)} className="muted" style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', marginBottom: 16, fontSize: 13 }}>
          <ArrowLeft size={14} /> {cat.name}
        </button>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, marginBottom: 16 }}>{thread.title}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
          {replies.map((r) => (
            <div key={r.id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Identicon seed={r.author?.pseudo} size={24} />
                <span className="mono" style={{ fontSize: 12 }}>{r.author?.pseudo}</span>
                <span className="muted" style={{ fontSize: 11 }}>· {timeAgo(r.created_at)}</span>
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{r.content}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Répondre…" onKeyDown={(e) => e.key === 'Enter' && sendReply()} />
          <button onClick={sendReply} disabled={!reply.trim()} className="btn btn-primary"><Send size={14} /></button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => setCatId(null)} className="muted" style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', marginBottom: 16, fontSize: 13 }}>
        <ArrowLeft size={14} /> Forums
      </button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: 0 }}>{cat.name}</h2>
        <button onClick={() => setShowNewThread((s) => !s)} className="btn btn-primary"><Plus size={14} /> Nouveau fil</button>
      </div>

      {showNewThread && (
        <div className="card" style={{ marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre du fil" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message d'ouverture…" rows={3} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={createThread} disabled={!title.trim() || !body.trim()} className="btn btn-primary">Publier le fil</button>
          </div>
        </div>
      )}

      {threads.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>Aucun fil pour l'instant.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {threads.map((t) => (
          <button key={t.id} onClick={() => setThreadId(t.id)} className="card" style={{ textAlign: 'left', cursor: 'pointer' }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{t.title}</div>
            <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 11.5 }}>
              <Identicon seed={t.author?.pseudo} size={18} /> {t.author?.pseudo} · {timeAgo(t.created_at)}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
