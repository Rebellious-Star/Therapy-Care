import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { ArrowLeft, MapPin, Loader2, Eye, EyeOff } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PatientAuth() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [mode, setMode] = useState('choice'); // choice, signup, signin
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [captcha, setCaptcha] = useState(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', password: '', height: '', weight: '',
    dob: '', gender: '', blood_type: '', allergies: '',
    location_city: '', location_country: '', location_lat: null, location_lng: null,
  });

  const updateForm = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const fetchCaptcha = async () => {
    try {
      const res = await fetch(`${API}/auth/captcha`);
      const data = await res.json();
      setCaptcha(data);
      setCaptchaInput('');
    } catch { toast.error('Failed to load captcha'); }
  };

  useEffect(() => {
    if (mode === 'signin') fetchCaptcha();
  }, [mode]);

  const detectLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        updateForm('location_lat', latitude);
        updateForm('location_lng', longitude);
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await res.json();
          const city = data.address?.city || data.address?.town || data.address?.village || '';
          const country = data.address?.country_code?.toUpperCase() || 'US';
          updateForm('location_city', city);
          updateForm('location_country', country);
          toast.success(`Location detected: ${city}, ${country}`);
        } catch { toast.error('Could not detect location details'); }
        setLoading(false);
      },
      () => { toast.error('Location access denied'); setLoading(false); },
      { enableHighAccuracy: true }
    );
  };

  const handleSignup = async () => {
    if (!form.name || !form.email || !form.password) { toast.error('Please fill required fields'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/signup`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, role: 'patient',
          height: form.height ? parseFloat(form.height) : null,
          weight: form.weight ? parseFloat(form.weight) : null,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail); }
      const user = await res.json();
      setUser(user);
      toast.success('Account created!');
      navigate('/patient/dashboard', { replace: true });
    } catch (e) { toast.error(e.message); }
    setLoading(false);
  };

  const handleSignin = async () => {
    if (!form.email || !form.password) { toast.error('Please fill all fields'); return; }
    if (!captcha) { toast.error('Captcha not loaded'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/signin`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email, password: form.password,
          captcha_id: captcha.captcha_id, captcha_answer: parseInt(captchaInput),
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail); }
      const user = await res.json();
      setUser(user);
      toast.success('Welcome back!');
      const dest = user.role === 'admin' ? '/admin' : '/patient/dashboard';
      navigate(dest, { replace: true });
    } catch (e) { toast.error(e.message); fetchCaptcha(); }
    setLoading(false);
  };

  const handleGoogleAuth = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/auth-callback?role=patient';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8" style={{ background: 'var(--sage-bg)' }}>
      <Button data-testid="back-btn" variant="ghost" onClick={() => mode === 'choice' ? navigate('/select-role') : setMode('choice')}
        className="absolute top-6 left-6 gap-2" style={{ color: 'var(--sage-text-secondary)' }}>
        <ArrowLeft className="w-4 h-4" /> Back
      </Button>

      <AnimatePresence mode="wait">
        {mode === 'choice' && (
          <motion.div key="choice" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="glass rounded-2xl p-8 md:p-12 max-w-md w-full text-center">
            <h2 className="font-display text-2xl sm:text-3xl font-light mb-2" style={{ color: 'var(--sage-text)' }}>Patient Portal</h2>
            <p className="text-sm mb-8" style={{ color: 'var(--sage-text-secondary)' }}>Create an account or sign in</p>
            <div className="space-y-4">
              <Button data-testid="patient-signup-btn" onClick={() => setMode('signup')}
                className="w-full rounded-full py-6 text-base" style={{ background: 'var(--sage-primary)', color: '#fff' }}>
                Sign Up
              </Button>
              <Button data-testid="patient-signin-btn" onClick={() => setMode('signin')}
                variant="outline" className="w-full rounded-full py-6 text-base">
                Sign In
              </Button>
              <div className="relative my-4"><div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white/60 px-2" style={{ color: 'var(--sage-text-secondary)' }}>or</span></div>
              </div>
              <Button data-testid="google-auth-btn" onClick={handleGoogleAuth} variant="outline" className="w-full rounded-full py-6 text-base gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Continue with Google
              </Button>
            </div>
          </motion.div>
        )}

        {mode === 'signup' && (
          <motion.div key="signup" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="glass rounded-2xl p-8 md:p-10 max-w-lg w-full">
            <h2 className="font-display text-2xl font-light mb-1" style={{ color: 'var(--sage-text)' }}>Create Account</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--sage-text-secondary)' }}>Step {step} of 3</p>
            <div className="flex gap-1 mb-6">
              {[1,2,3].map(s => (
                <div key={s} className="h-1 flex-1 rounded-full transition-all" style={{ background: s <= step ? 'var(--sage-primary)' : '#e0e0e0' }} />
              ))}
            </div>

            {step === 1 && (
              <div className="space-y-4" data-testid="signup-step-1">
                <div><Label>Full Name *</Label><Input data-testid="signup-name" value={form.name} onChange={e => updateForm('name', e.target.value)} placeholder="Your full name" /></div>
                <div><Label>Email *</Label><Input data-testid="signup-email" type="email" value={form.email} onChange={e => updateForm('email', e.target.value)} placeholder="your@email.com" /></div>
                <div className="relative">
                  <Label>Password *</Label>
                  <Input data-testid="signup-password" type={showPw ? 'text' : 'password'} value={form.password} onChange={e => updateForm('password', e.target.value)} placeholder="Min 6 characters" />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-8" style={{ color: 'var(--sage-text-secondary)' }}>
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <Button data-testid="signup-next-1" onClick={() => { if (!form.name || !form.email || !form.password) { toast.error('Fill all required fields'); return; } setStep(2); }}
                  className="w-full rounded-full py-5" style={{ background: 'var(--sage-primary)', color: '#fff' }}>Next</Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4" data-testid="signup-step-2">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Height (cm)</Label><Input data-testid="signup-height" type="number" value={form.height} onChange={e => updateForm('height', e.target.value)} placeholder="170" /></div>
                  <div><Label>Weight (kg)</Label><Input data-testid="signup-weight" type="number" value={form.weight} onChange={e => updateForm('weight', e.target.value)} placeholder="70" /></div>
                </div>
                <div><Label>Date of Birth</Label><Input data-testid="signup-dob" type="date" value={form.dob} onChange={e => updateForm('dob', e.target.value)} /></div>
                <div>
                  <Label>Gender</Label>
                  <Select value={form.gender} onValueChange={v => updateForm('gender', v)}>
                    <SelectTrigger data-testid="signup-gender"><SelectValue placeholder="Select gender" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="non-binary">Non-binary</SelectItem>
                      <SelectItem value="prefer-not">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Blood Type</Label>
                  <Select value={form.blood_type} onValueChange={v => updateForm('blood_type', v)}>
                    <SelectTrigger data-testid="signup-blood"><SelectValue placeholder="Select blood type" /></SelectTrigger>
                    <SelectContent>
                      {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bt => <SelectItem key={bt} value={bt}>{bt}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Allergies</Label><Input data-testid="signup-allergies" value={form.allergies} onChange={e => updateForm('allergies', e.target.value)} placeholder="Any known allergies" /></div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(1)} className="flex-1 rounded-full py-5">Back</Button>
                  <Button data-testid="signup-next-2" onClick={() => setStep(3)} className="flex-1 rounded-full py-5" style={{ background: 'var(--sage-primary)', color: '#fff' }}>Next</Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4" data-testid="signup-step-3">
                <div><Label>City</Label><Input data-testid="signup-city" value={form.location_city} onChange={e => updateForm('location_city', e.target.value)} placeholder="Your city" /></div>
                <div>
                  <Label>Country Code</Label>
                  <Select value={form.location_country} onValueChange={v => updateForm('location_country', v)}>
                    <SelectTrigger data-testid="signup-country"><SelectValue placeholder="Select country" /></SelectTrigger>
                    <SelectContent>
                      {[{v:'US',l:'United States'},{v:'IN',l:'India'},{v:'GB',l:'United Kingdom'},{v:'DE',l:'Germany'},{v:'FR',l:'France'},{v:'JP',l:'Japan'},{v:'CA',l:'Canada'},{v:'AU',l:'Australia'},{v:'BR',l:'Brazil'},{v:'MX',l:'Mexico'},{v:'KR',l:'South Korea'},{v:'CN',l:'China'},{v:'AE',l:'UAE'}].map(c => (
                        <SelectItem key={c.v} value={c.v}>{c.l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button data-testid="detect-location-btn" variant="outline" onClick={detectLocation} disabled={loading} className="w-full rounded-full py-5 gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                  Find Automatically (GPS)
                </Button>
                {form.location_lat && <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>GPS: {form.location_lat.toFixed(4)}, {form.location_lng.toFixed(4)}</p>}
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(2)} className="flex-1 rounded-full py-5">Back</Button>
                  <Button data-testid="signup-submit" onClick={handleSignup} disabled={loading} className="flex-1 rounded-full py-5" style={{ background: 'var(--sage-primary)', color: '#fff' }}>
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Account'}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {mode === 'signin' && (
          <motion.div key="signin" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="glass rounded-2xl p-8 md:p-10 max-w-md w-full">
            <h2 className="font-display text-2xl font-light mb-1" style={{ color: 'var(--sage-text)' }}>Welcome Back</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--sage-text-secondary)' }}>Sign in to your account</p>
            <div className="space-y-4">
              <div><Label>Email</Label><Input data-testid="signin-email" type="email" value={form.email} onChange={e => updateForm('email', e.target.value)} placeholder="your@email.com" /></div>
              <div className="relative">
                <Label>Password</Label>
                <Input data-testid="signin-password" type={showPw ? 'text' : 'password'} value={form.password} onChange={e => updateForm('password', e.target.value)} placeholder="Your password" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-8" style={{ color: 'var(--sage-text-secondary)' }}>
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {captcha && (
                <div className="p-4 rounded-xl" style={{ background: 'rgba(42,79,79,0.04)' }} data-testid="captcha-section">
                  <Label className="text-xs uppercase tracking-wider" style={{ color: 'var(--sage-text-secondary)' }}>
                    Solve: {captcha.question} = ?
                  </Label>
                  <div className="flex gap-2 mt-2">
                    <Input data-testid="captcha-input" type="number" value={captchaInput} onChange={e => setCaptchaInput(e.target.value)} placeholder="Answer" className="flex-1" />
                    <Button data-testid="refresh-captcha-btn" variant="outline" size="sm" onClick={fetchCaptcha} className="text-xs">Refresh</Button>
                  </div>
                </div>
              )}
              <Button data-testid="signin-submit" onClick={handleSignin} disabled={loading} className="w-full rounded-full py-5"
                style={{ background: 'var(--sage-primary)', color: '#fff' }}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In'}
              </Button>
              <div className="relative my-2"><div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white/60 px-2" style={{ color: 'var(--sage-text-secondary)' }}>or</span></div>
              </div>
              <Button data-testid="google-signin-btn" onClick={handleGoogleAuth} variant="outline" className="w-full rounded-full py-5 gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Continue with Google
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
