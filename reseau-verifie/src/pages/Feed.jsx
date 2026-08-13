import React, { useEffect, useState, useCallback } from 'react';
import { Send, Heart, Image as ImageIcon, X } from 'lucide-react';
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

export default function Feed() {
  const { profile } = useAuth();
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('posts')
      .select('*, author:profiles(pseudo), likes(user_id)')
      .order('created_at', { ascending: false })
      .limit(100);
    setPosts(data || []);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('posts-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, load)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [load]);

  function onPhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function publish() {
    if (!text.trim() && !photo) return;
    setBusy(true);
    try {
      let imagePath = null;
      if (photo) {
        const ext = photo.name.split('.').pop() || 'jpg';
        imagePath = `${profile.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('post-photos').upload(imagePath, photo);
        if (upErr) throw upErr;
      }
      const { error } = await supabase.from('posts').insert({ author_id: profile.id, content: text.trim(), image_path: imagePath });
      if (error) throw error;
      setText('');
      setPhoto(null);
      setPhotoPreview(null);
      await load();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(post) {
    const liked = post.likes.some((l) => l.user_id === profile.id);
    if (liked) {
      await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', profile.id);
    } else {
      await supabase.from('likes').insert({ post_id: post.id, user_id: profile.id });
    }
    await load();
  }

  function photoUrl(path) {
    return supabase.storage.from('post-photos').getPublicUrl(path).data.publicUrl;
  }

  return (
    <div>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 16 }}>Fil</h2>

      <div className="card" style={{ marginBottom: 22 }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Partagez quelque chose…"
          rows={3}
          style={{ border: 'none', background: 'transparent', resize: 'none', padding: 0, marginBottom: 8 }}
        />
        {photoPreview && (
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: 8 }}>
            <img src={photoPreview} alt="aperçu" style={{ maxHeight: 140, borderRadius: 8 }} />
            <button onClick={() => { setPhoto(null); setPhotoPreview(null); }} style={{ position: 'absolute', top: 6, right: 6, background: '#000a', border: 'none', borderRadius: 6, color: '#fff', cursor: 'pointer', padding: 4 }}>
              <X size={12} />
            </button>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={{ cursor: 'pointer', color: 'var(--muted)' }}>
            <ImageIcon size={18} />
            <input type="file" accept="image/*" onChange={onPhotoChange} style={{ display: 'none' }} />
          </label>
          <button onClick={publish} disabled={busy || (!text.trim() && !photo)} className="btn btn-primary">
            <Send size={14} /> Publier
          </button>
        </div>
      </div>

      {posts.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 28 }}>Aucune publication pour l'instant.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {posts.map((p) => {
          const liked = p.likes.some((l) => l.user_id === profile.id);
          return (
            <div key={p.id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Identicon seed={p.author?.pseudo} size={28} />
                <span className="mono" style={{ fontSize: 12.5 }}>{p.author?.pseudo}</span>
                <span className="muted" style={{ fontSize: 11 }}>· {timeAgo(p.created_at)}</span>
              </div>
              {p.content && <div style={{ fontSize: 14.5, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{p.content}</div>}
              {p.image_path && <img src={photoUrl(p.image_path)} alt="" style={{ maxWidth: '100%', borderRadius: 10, marginTop: 8 }} />}
              <div style={{ marginTop: 10 }}>
                <button
                  onClick={() => toggleLike(p)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: liked ? 'var(--accent)' : 'var(--muted)', fontSize: 12.5 }}
                >
                  <Heart size={14} fill={liked ? 'var(--accent)' : 'none'} /> {p.likes.length}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
