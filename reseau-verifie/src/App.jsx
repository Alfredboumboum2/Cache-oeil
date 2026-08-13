import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import Landing from './pages/Landing';
import Register from './pages/Register';
import Login from './pages/Login';
import Pending from './pages/Pending';
import Admin from './pages/Admin';
import Feed from './pages/Feed';
import Messages from './pages/Messages';
import Forums from './pages/Forums';
import AppLayout from './components/AppLayout';

function Gate() {
  const { session, profile, loading } = useAuth();

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="muted">Chargement…</div>;

  return (
    <Routes>
      <Route path="/" element={session ? <Navigate to={profile?.status === 'approved' ? '/app' : '/en-attente'} /> : <Landing />} />
      <Route path="/inscription" element={session ? <Navigate to="/en-attente" /> : <Register />} />
      <Route path="/connexion" element={session ? <Navigate to="/app" /> : <Login />} />
      <Route path="/en-attente" element={session ? <Pending /> : <Navigate to="/" />} />

      <Route
        path="/app"
        element={session && profile?.status === 'approved' ? <AppLayout /> : <Navigate to={session ? '/en-attente' : '/'} />}
      >
        <Route index element={<Feed />} />
        <Route path="messages" element={<Messages />} />
        <Route path="forums" element={<Forums />} />
      </Route>

      <Route
        path="/admin"
        element={session && profile?.is_admin ? <Admin /> : <Navigate to="/" />}
      />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
