import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Rss, MessageSquare, Users, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import Identicon from './Identicon';

export default function AppLayout() {
  const { profile, signOut } = useAuth();

  const items = [
    { to: '/app', label: 'Fil', icon: Rss, end: true },
    { to: '/app/messages', label: 'Messages', icon: MessageSquare },
    { to: '/app/forums', label: 'Forums', icon: Users },
  ];
  if (profile?.is_admin) items.push({ to: '/admin', label: 'Administration', icon: ShieldCheck });

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <div style={{ width: 220, borderRight: '1px solid var(--border)', padding: '24px 14px', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px 24px' }}>
          <Identicon seed={profile?.pseudo} size={34} />
          <div style={{ minWidth: 0 }}>
            <div className="mono" style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{profile?.pseudo}</div>
            <div style={{ fontSize: 11, color: 'var(--accent2)' }}>vérifié</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8,
                textDecoration: 'none', fontSize: 14, fontWeight: 600,
                background: isActive ? 'var(--surface-alt)' : 'transparent',
                color: isActive ? 'var(--text)' : 'var(--muted)',
              })}
            >
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={signOut} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', fontSize: 13 }}>
          <LogOut size={15} /> Déconnexion
        </button>
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: '28px 24px', maxWidth: 720, margin: '0 auto', width: '100%' }}>
        <Outlet />
      </div>
    </div>
  );
}
