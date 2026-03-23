import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider, ProtectedRoute } from '@/contexts/AuthContext';
import { Toaster } from 'sonner';
import '@/App.css';

import IntroPage from '@/pages/IntroPage';
import RoleSelectPage from '@/pages/RoleSelectPage';
import PatientAuth from '@/pages/PatientAuth';
import DoctorAuth from '@/pages/DoctorAuth';
import AuthCallback from '@/pages/AuthCallback';
import PatientDashboard from '@/pages/PatientDashboard';
import DoctorDashboard from '@/pages/DoctorDashboard';
import AdminPanel from '@/pages/AdminPanel';
import ComfortZone from '@/pages/ComfortZone';

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
function AppRouter() {
  const location = useLocation();
  // Check URL fragment for session_id synchronously during render
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/" element={<IntroPage />} />
      <Route path="/select-role" element={<RoleSelectPage />} />
      <Route path="/patient/auth" element={<PatientAuth />} />
      <Route path="/doctor/auth" element={<DoctorAuth />} />
      <Route path="/auth-callback" element={<AuthCallback />} />
      <Route path="/patient/dashboard" element={
        <ProtectedRoute allowedRoles={['patient', 'admin']}>
          <PatientDashboard />
        </ProtectedRoute>
      } />
      <Route path="/doctor/dashboard" element={
        <ProtectedRoute allowedRoles={['doctor', 'admin']}>
          <DoctorDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminPanel />
        </ProtectedRoute>
      } />
      <Route path="/patient/comfort-zone" element={
        <ProtectedRoute allowedRoles={['patient', 'admin']}>
          <ComfortZone />
        </ProtectedRoute>
      } />
    </Routes>
  );
}

function App() {
  return (
    <div className="noise-overlay">
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
