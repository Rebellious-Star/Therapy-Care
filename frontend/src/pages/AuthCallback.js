import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processAuth = async () => {
      try {
        const hash = window.location.hash;
        const sessionId = hash.split('session_id=')[1]?.split('&')[0];
        if (!sessionId) {
          navigate('/select-role', { replace: true });
          return;
        }
        // Get role from URL search params
        const params = new URLSearchParams(location.search || window.location.search);
        const role = params.get('role') || 'patient';

        const res = await fetch(`${API}/auth/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ session_id: sessionId, role }),
        });
        if (!res.ok) throw new Error('Auth failed');
        const userData = await res.json();
        setUser(userData);
        // Redirect based on role
        const dest = userData.role === 'admin' ? '/admin'
          : userData.role === 'doctor' ? '/doctor/dashboard'
          : '/patient/dashboard';
        navigate(dest, { replace: true, state: { user: userData } });
      } catch (err) {
        console.error('Auth callback error:', err);
        navigate('/select-role', { replace: true });
      }
    };
    processAuth();
  }, [navigate, location, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--sage-bg)' }}>
      <div className="text-center">
        <div className="spinner mx-auto mb-4" />
        <p className="text-sm" style={{ color: 'var(--sage-text-secondary)' }}>Authenticating...</p>
      </div>
    </div>
  );
}
