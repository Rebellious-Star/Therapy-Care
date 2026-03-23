import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { WaveScene, ThreeParticleScene } from '@/components/canvas/ThreeScene';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import {
  Home, BookOpen, Calendar as CalIcon, FileText, Pill, Settings, Sparkles,
  LogOut, Search, Filter, Star, Clock, DollarSign, Video, RefreshCw,
  AlertTriangle, Trash2, User, ChevronRight, Heart, Brain, Moon, Smile,
  Shield, MessageSquare, Loader2
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const f = (url, opts = {}) => fetch(`${API}${url}`, { credentials: 'include', ...opts });

const MORNING_SLOTS = ['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];
const EVENING_SLOTS = ['14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00','18:30','19:00','19:30'];

const getSlots = (shift) => {
  if (shift === 'morning') return MORNING_SLOTS;
  if (shift === 'evening') return EVENING_SLOTS;
  return [...MORNING_SLOTS, ...EVENING_SLOTS];
};

const getConsultStatus = (c) => {
  if (c.status === 'completed' || c.status === 'cancelled') return c.status;
  const now = new Date();
  const start = new Date(`${c.date}T${c.time_slot}:00`);
  const end = new Date(start.getTime() + 30 * 60000);
  const today = now.toISOString().split('T')[0];
  if (c.date === today && now >= start && now <= end) return 'join';
  if (now > end) return 'expired';
  return 'upcoming';
};

const tabs = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'guide', label: 'Guide', icon: BookOpen },
  { id: 'consultation', label: 'Consultation', icon: CalIcon },
  { id: 'reports', label: 'Reports & Complaints', icon: FileText },
  { id: 'medicine', label: 'Medicine & Emergency', icon: Pill },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function PatientDashboard() {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('home');
  const [dash, setDash] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [reports, setReports] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [bookingDoc, setBookingDoc] = useState(null);
  const [bookDate, setBookDate] = useState(null);
  const [bookSlot, setBookSlot] = useState('');
  const [filters, setFilters] = useState({ shift: 'all', sort: '', search: '' });
  const [subTab, setSubTab] = useState('book');
  const [complaintForm, setComplaintForm] = useState({ doctor_id: '', consultation_id: '', subject: '', description: '' });
  const [rescheduleId, setRescheduleId] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(null);
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [loading, setLoading] = useState(false);
  const [sideOpen, setSideOpen] = useState(true);

  const loadDash = useCallback(async () => { try { const r = await f('/dashboard/patient'); if (r.ok) setDash(await r.json()); } catch {} }, []);
  const loadDoctors = useCallback(async () => {
    let url = '/doctors?';
    if (filters.shift !== 'all') url += `shift=${filters.shift}&`;
    if (filters.sort) url += `sort_price=${filters.sort}&`;
    if (filters.search) url += `search=${filters.search}&`;
    try { const r = await f(url); if (r.ok) setDoctors(await r.json()); } catch {}
  }, [filters]);
  const loadConsultations = useCallback(async () => { try { const r = await f('/consultations/patient'); if (r.ok) setConsultations(await r.json()); } catch {} }, []);
  const loadReports = useCallback(async () => { try { const r = await f('/reports/patient'); if (r.ok) setReports(await r.json()); } catch {} }, []);
  const loadComplaints = useCallback(async () => { try { const r = await f('/complaints/patient'); if (r.ok) setComplaints(await r.json()); } catch {} }, []);
  const loadPrescriptions = useCallback(async () => { try { const r = await f('/prescriptions/patient'); if (r.ok) setPrescriptions(await r.json()); } catch {} }, []);

  useEffect(() => { loadDash(); }, [loadDash]);
  useEffect(() => { if (tab === 'consultation') { loadDoctors(); loadConsultations(); } }, [tab, loadDoctors, loadConsultations]);
  useEffect(() => { if (tab === 'reports') { loadReports(); loadComplaints(); loadConsultations(); } }, [tab, loadReports, loadComplaints, loadConsultations]);
  useEffect(() => { if (tab === 'medicine') loadPrescriptions(); }, [tab, loadPrescriptions]);

  const bookConsultation = async () => {
    if (!bookDate || !bookSlot) { toast.error('Select date and time'); return; }
    setLoading(true);
    try {
      const r = await f('/consultations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctor_id: bookingDoc.user_id, date: bookDate.toISOString().split('T')[0], time_slot: bookSlot }),
      });
      if (!r.ok) throw new Error((await r.json()).detail);
      toast.success('Consultation booked!');
      setBookingDoc(null); setBookDate(null); setBookSlot('');
      loadConsultations(); loadDash();
    } catch (e) { toast.error(e.message); }
    setLoading(false);
  };

  const handleReschedule = async () => {
    if (!rescheduleDate || !rescheduleSlot) { toast.error('Select new date and time'); return; }
    setLoading(true);
    try {
      const r = await f(`/consultations/${rescheduleId}/reschedule`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: rescheduleDate.toISOString().split('T')[0], time_slot: rescheduleSlot }),
      });
      if (r.ok) { toast.success('Rescheduled!'); setRescheduleId(null); loadConsultations(); }
    } catch {}
    setLoading(false);
  };

  const fileComplaint = async () => {
    if (!complaintForm.doctor_id || !complaintForm.subject || !complaintForm.description) { toast.error('Fill all fields'); return; }
    setLoading(true);
    try {
      const r = await f('/complaints', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(complaintForm),
      });
      if (r.ok) { toast.success('Complaint filed'); setComplaintForm({ doctor_id: '', consultation_id: '', subject: '', description: '' }); loadComplaints(); }
    } catch {}
    setLoading(false);
  };

  const triggerEmergency = async () => {
    if (!window.confirm('Are you sure? Misuse will result in a fine.')) return;
    try { const r = await f('/emergency', { method: 'POST' }); if (r.ok) toast.success('Emergency alert sent!'); } catch {}
  };

  const deleteAccount = async () => {
    if (!window.confirm('This action is irreversible. Delete your account?')) return;
    try {
      const r = await f('/users/me', { method: 'DELETE' });
      if (!r.ok) { const e = await r.json(); throw new Error(e.detail); }
      toast.success('Account deleted'); logout(); navigate('/');
    } catch (e) { toast.error(e.message); }
  };

  const handleLogout = async () => { await logout(); navigate('/'); };

  const fineAmount = () => {
    const c = user?.currency;
    if (!c) return '$21';
    const amt = (21 * c.rate).toFixed(c.rate >= 10 ? 0 : 2);
    return `$21 (${c.symbol}${amt} ${c.code})`;
  };

  const wellnessCards = [
    { icon: Heart, title: 'Mindful Breathing', desc: 'Practice deep breathing exercises for calm', color: '#2A4F4F', img: 'https://images.unsplash.com/photo-1767611126731-42ff814c62dd?w=400&h=250&fit=crop' },
    { icon: Brain, title: 'Stress Management', desc: 'Learn techniques to manage daily stress', color: '#8DA399', img: 'https://images.unsplash.com/photo-1758274530259-9a3b144acc9e?w=400&h=250&fit=crop' },
    { icon: Moon, title: 'Sleep Hygiene', desc: 'Improve your sleep quality naturally', color: '#5C7070', img: 'https://images.unsplash.com/photo-1772528211145-6aa456e8db34?w=400&h=250&fit=crop' },
    { icon: Smile, title: 'Gratitude Journal', desc: 'Build a positive mindset with daily gratitude', color: '#E6B8A2', img: 'https://images.unsplash.com/photo-1758274526584-7f42956db4b5?w=400&h=250&fit=crop' },
  ];

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--sage-bg)' }}>
      {/* Sidebar */}
      <aside className={`${sideOpen ? 'w-64' : 'w-20'} transition-all duration-300 glass border-r flex flex-col py-6 px-3 fixed h-full z-20`} data-testid="dashboard-sidebar">
        <div className="flex items-center gap-3 px-3 mb-8">
          <Heart className="w-6 h-6 flex-shrink-0" style={{ color: 'var(--sage-primary)' }} />
          {sideOpen && <span className="font-display text-lg font-semibold" style={{ color: 'var(--sage-text)' }}>Therapy & Care</span>}
        </div>
        <nav className="flex-1 space-y-1">
          {tabs.map(t => (
            <button key={t.id} data-testid={`tab-${t.id}`} onClick={() => setTab(t.id)}
              className={`sidebar-item w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all ${tab === t.id ? 'active' : ''}`}
              style={{ background: tab === t.id ? 'rgba(42,79,79,0.08)' : 'transparent', color: tab === t.id ? 'var(--sage-primary)' : 'var(--sage-text-secondary)' }}>
              <t.icon className="w-5 h-5 flex-shrink-0" />
              {sideOpen && <span>{t.label}</span>}
            </button>
          ))}
          <button data-testid="tab-comfort" onClick={() => navigate('/patient/comfort-zone')}
            className="sidebar-item w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm" style={{ color: 'var(--comfort-text)' }}>
            <Sparkles className="w-5 h-5 flex-shrink-0" />
            {sideOpen && <span className="font-comfort">Comfort Zone</span>}
          </button>
        </nav>
        <button data-testid="logout-btn" onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm mt-auto" style={{ color: 'var(--sage-text-secondary)' }}>
          <LogOut className="w-5 h-5" /> {sideOpen && 'Logout'}
        </button>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 ${sideOpen ? 'ml-64' : 'ml-20'} transition-all duration-300 p-6 md:p-8`}>
        {/* Home Tab */}
        {tab === 'home' && (
          <div className="tab-content space-y-8" data-testid="patient-home">
            {/* Hero with Wave Scene */}
            <div className="relative rounded-3xl overflow-hidden" style={{ minHeight: 280 }}>
              <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #1a3a3a 0%, #2A4F4F 50%, #3a5f5f 100%)' }} />
              <div className="absolute inset-0 opacity-60">
                <WaveScene variant="dashboard" />
              </div>
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(26,58,58,0.8) 0%, transparent 60%)' }} />
              <div className="relative z-10 p-8 md:p-12 flex items-end" style={{ minHeight: 280 }}>
                <div>
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
                    <p className="text-xs tracking-[0.2em] uppercase mb-3" style={{ color: 'rgba(255,255,255,0.5)' }}>Welcome back</p>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-light text-white mb-3">{user?.name?.split(' ')[0]}</h1>
                    <p className="text-sm text-white/60 max-w-md">Your mental wellness journey continues. Track appointments, connect with therapists, and nurture your well-being.</p>
                  </motion.div>
                </div>
              </div>
              {/* Floating image */}
              <div className="absolute top-6 right-8 w-36 h-36 rounded-2xl overflow-hidden hidden lg:block opacity-30 rotate-3"
                style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
                <img src="https://images.unsplash.com/photo-1767605785194-dfc2c64635cb?w=300&h=300&fit=crop" alt="" className="w-full h-full object-cover" />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Consultations', val: dash?.total_consultations || 0, icon: CalIcon, accent: '#2A4F4F' },
                { label: 'Upcoming', val: dash?.upcoming?.length || 0, icon: Clock, accent: '#8DA399' },
                { label: 'Reports', val: dash?.reports_count || 0, icon: FileText, accent: '#5C7070' },
                { label: 'Prescriptions', val: dash?.prescriptions_count || 0, icon: Pill, accent: '#E6B8A2' },
              ].map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                  className="glass rounded-2xl p-5 wellness-card relative overflow-hidden" data-testid={`stat-${s.label.toLowerCase()}`}>
                  <div className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-5" style={{ background: s.accent, transform: 'translate(30%, -30%)' }} />
                  <s.icon className="w-5 h-5 mb-3" style={{ color: s.accent }} />
                  <p className="text-3xl font-semibold font-display" style={{ color: 'var(--sage-text)' }}>{s.val}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--sage-text-secondary)' }}>{s.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Two Column: Upcoming + Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <h3 className="font-display text-xl mb-4 flex items-center gap-2" style={{ color: 'var(--sage-text)' }}>
                  <Clock className="w-5 h-5" style={{ color: 'var(--sage-primary)' }} /> Upcoming Consultations
                </h3>
                {(!dash?.upcoming || dash.upcoming.length === 0) ? (
                  <div className="glass rounded-2xl p-8 text-center">
                    <img src="https://images.unsplash.com/photo-1758274531664-6f340855f3a9?w=300&h=200&fit=crop" alt="" className="w-32 h-24 rounded-xl mx-auto mb-4 object-cover opacity-60" />
                    <p className="text-sm font-medium" style={{ color: 'var(--sage-text)' }}>No upcoming sessions</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--sage-text-secondary)' }}>Book your first consultation</p>
                    <Button data-testid="book-from-home" onClick={() => { setTab('consultation'); setSubTab('book'); }} className="rounded-full mt-4 text-xs" style={{ background: 'var(--sage-primary)' }}>
                      Book Now <ChevronRight className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dash.upcoming.map((c, i) => (
                      <motion.div key={c.consultation_id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                        className="glass rounded-xl p-5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(42,79,79,0.08)' }}>
                            <Video className="w-5 h-5" style={{ color: 'var(--sage-primary)' }} />
                          </div>
                          <div>
                            <p className="font-medium text-sm" style={{ color: 'var(--sage-text)' }}>{c.doctor_name}</p>
                            <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>{c.date} at {c.time_slot}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs capitalize">{c.status}</Badge>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div>
                <h3 className="font-display text-xl mb-4" style={{ color: 'var(--sage-text)' }}>Quick Actions</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Book Consultation', icon: CalIcon, onClick: () => { setTab('consultation'); setSubTab('book'); } },
                    { label: 'My Reports', icon: FileText, onClick: () => setTab('reports') },
                    { label: 'Emergency', icon: AlertTriangle, onClick: () => setTab('medicine') },
                    { label: 'Comfort Zone', icon: Sparkles, onClick: () => navigate('/patient/comfort-zone') },
                  ].map((a, i) => (
                    <motion.button key={a.label} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                      data-testid={`quick-${a.label.replace(/\s/g, '-').toLowerCase()}`}
                      onClick={a.onClick}
                      className="w-full glass rounded-xl p-4 flex items-center gap-3 text-left wellness-card">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'rgba(42,79,79,0.06)' }}>
                        <a.icon className="w-4 h-4" style={{ color: 'var(--sage-primary)' }} />
                      </div>
                      <span className="text-sm font-medium" style={{ color: 'var(--sage-text)' }}>{a.label}</span>
                      <ChevronRight className="w-4 h-4 ml-auto" style={{ color: 'var(--sage-text-secondary)' }} />
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>

            {/* Wellness Cards with Images */}
            <div>
              <h3 className="font-display text-xl mb-2" style={{ color: 'var(--sage-text)' }}>Mental Wellness</h3>
              <p className="text-xs mb-6" style={{ color: 'var(--sage-text-secondary)' }}>Resources to support your healing journey</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {wellnessCards.map((w, i) => (
                  <motion.div key={w.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.1 }}
                    className="wellness-card rounded-2xl overflow-hidden cursor-pointer group" data-testid={`wellness-${w.title.replace(/\s/g, '-').toLowerCase()}`}
                    style={{ background: 'var(--sage-surface)' }}>
                    <div className="relative h-36 overflow-hidden">
                      <img src={w.img} alt={w.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${w.color}CC 0%, transparent 60%)` }} />
                      <w.icon className="absolute bottom-3 left-4 w-6 h-6 text-white" />
                    </div>
                    <div className="p-4">
                      <h4 className="font-semibold text-sm mb-1" style={{ color: 'var(--sage-text)' }}>{w.title}</h4>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--sage-text-secondary)' }}>{w.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Motivational Banner */}
            <div className="relative rounded-2xl overflow-hidden p-8" style={{ background: 'linear-gradient(135deg, rgba(42,79,79,0.05) 0%, rgba(141,163,153,0.08) 100%)' }}>
              <div className="absolute top-0 right-0 w-40 h-40 opacity-10">
                <ThreeParticleScene variant="dashboard" />
              </div>
              <div className="relative flex items-center gap-6">
                <div className="hidden md:block w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0">
                  <img src="https://images.unsplash.com/photo-1767611123906-04a7f3cb7e5e?w=150&h=150&fit=crop" alt="" className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="font-display text-lg" style={{ color: 'var(--sage-text)' }}>"The greatest wealth is health."</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--sage-text-secondary)' }}>- Virgil</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Guide Tab */}
        {tab === 'guide' && (
          <div className="tab-content max-w-3xl" data-testid="patient-guide">
            <h2 className="font-display text-3xl font-light mb-8" style={{ color: 'var(--sage-text)' }}>Platform Guide</h2>
            {[
              { title: 'Book a Consultation', desc: 'Go to Consultation tab > Book Consultation. Browse available therapists, filter by shift or price, and select a convenient time slot.', icon: CalIcon },
              { title: 'View My Consultations', desc: 'Under My Consultations, see all your bookings. Join sessions when it\'s time, or reschedule if needed.', icon: Video },
              { title: 'Reports & Complaints', desc: 'View reports from your doctors and file complaints if you face any issues during consultations.', icon: FileText },
              { title: 'Medicine & Emergency', desc: 'View prescribed medications and use the emergency button for urgent situations (misuse will incur a fine).', icon: Pill },
              { title: 'Comfort Zone', desc: 'Take a break with relaxing mini-games and a calming atmosphere designed for your well-being.', icon: Sparkles },
              { title: 'Settings', desc: 'Update your profile, change themes, or manage your account from the Settings tab.', icon: Settings },
            ].map((g, i) => (
              <motion.div key={g.title} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                className="glass rounded-xl p-6 mb-4 flex gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(42,79,79,0.08)' }}>
                  <g.icon className="w-5 h-5" style={{ color: 'var(--sage-primary)' }} />
                </div>
                <div>
                  <h4 className="font-semibold text-sm mb-1" style={{ color: 'var(--sage-text)' }}>{g.title}</h4>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--sage-text-secondary)' }}>{g.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Consultation Tab */}
        {tab === 'consultation' && (
          <div className="tab-content" data-testid="patient-consultation">
            <div className="flex gap-3 mb-6">
              <Button data-testid="sub-book" onClick={() => setSubTab('book')} variant={subTab === 'book' ? 'default' : 'outline'}
                className="rounded-full" style={subTab === 'book' ? { background: 'var(--sage-primary)' } : {}}>Book Consultation</Button>
              <Button data-testid="sub-my" onClick={() => setSubTab('my')} variant={subTab === 'my' ? 'default' : 'outline'}
                className="rounded-full" style={subTab === 'my' ? { background: 'var(--sage-primary)' } : {}}>My Consultations</Button>
            </div>

            {subTab === 'book' && (
              <div>
                <div className="flex flex-wrap gap-3 mb-6">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--sage-text-secondary)' }} />
                    <Input data-testid="search-doctors" placeholder="Search doctors..." className="pl-9 rounded-full"
                      value={filters.search} onChange={e => setFilters(p => ({ ...p, search: e.target.value }))} />
                  </div>
                  <Select value={filters.shift} onValueChange={v => setFilters(p => ({ ...p, shift: v }))}>
                    <SelectTrigger data-testid="filter-shift" className="w-40 rounded-full"><SelectValue placeholder="Shift" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Shifts</SelectItem>
                      <SelectItem value="morning">Morning</SelectItem>
                      <SelectItem value="evening">Evening</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filters.sort} onValueChange={v => setFilters(p => ({ ...p, sort: v }))}>
                    <SelectTrigger data-testid="filter-price" className="w-44 rounded-full"><SelectValue placeholder="Sort by price" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Default</SelectItem>
                      <SelectItem value="low_to_high">Price: Low to High</SelectItem>
                      <SelectItem value="high_to_low">Price: High to Low</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button data-testid="apply-filters" onClick={loadDoctors} variant="outline" className="rounded-full gap-1">
                    <Filter className="w-4 h-4" /> Filter
                  </Button>
                </div>

                {doctors.length === 0 ? (
                  <p className="text-center py-12 text-sm" style={{ color: 'var(--sage-text-secondary)' }}>No doctors available. Check back later.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {doctors.map(doc => (
                      <div key={doc.user_id} className="doctor-card glass rounded-2xl p-5 cursor-pointer" data-testid={`doctor-card-${doc.user_id}`}
                        onClick={() => setSelectedDoc(doc)}>
                        <div className="flex items-center gap-3 mb-3">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={doc.picture} />
                            <AvatarFallback style={{ background: 'rgba(42,79,79,0.1)', color: 'var(--sage-primary)' }}>{doc.name?.[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-sm" style={{ color: 'var(--sage-text)' }}>{doc.name}</p>
                            <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>{doc.specialization}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs mb-2" style={{ color: 'var(--sage-text-secondary)' }}>
                          <Star className="w-3 h-3 fill-current" style={{ color: '#E6B8A2' }} /> {doc.rating || 'New'}
                          <span className="mx-1">|</span>
                          <DollarSign className="w-3 h-3" /> ${doc.cost_min}-${doc.cost_max}
                        </div>
                        <Badge variant="outline" className="text-xs capitalize">{doc.shift} shift</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {subTab === 'my' && (
              <div className="space-y-3" data-testid="my-consultations">
                {consultations.length === 0 ? (
                  <p className="text-center py-12 text-sm" style={{ color: 'var(--sage-text-secondary)' }}>No consultations yet. Book your first session!</p>
                ) : consultations.map(c => {
                  const st = getConsultStatus(c);
                  return (
                    <div key={c.consultation_id} className="glass rounded-xl p-5 flex items-center justify-between" data-testid={`consultation-${c.consultation_id}`}>
                      <div>
                        <p className="font-semibold text-sm" style={{ color: 'var(--sage-text)' }}>{c.doctor_name}</p>
                        <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>{c.date} at {c.time_slot}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {st === 'join' && (
                          <Button data-testid={`join-${c.consultation_id}`} size="sm" className="rounded-full gap-1"
                            style={{ background: 'var(--sage-primary)' }} onClick={() => window.open(c.zoom_link, '_blank')}>
                            <Video className="w-3 h-3" /> Join
                          </Button>
                        )}
                        {st === 'expired' && (
                          <Button data-testid={`reschedule-${c.consultation_id}`} size="sm" variant="outline" className="rounded-full gap-1"
                            onClick={() => { setRescheduleId(c.consultation_id); setRescheduleDate(null); setRescheduleSlot(''); }}>
                            <RefreshCw className="w-3 h-3" /> Reschedule
                          </Button>
                        )}
                        {st === 'upcoming' && <Badge className="text-xs" style={{ background: 'rgba(42,79,79,0.1)', color: 'var(--sage-primary)' }}>Upcoming</Badge>}
                        {st === 'completed' && <Badge variant="outline" className="text-xs">Completed</Badge>}
                        {st === 'cancelled' && <Badge variant="destructive" className="text-xs">Cancelled</Badge>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Reports Tab */}
        {tab === 'reports' && (
          <div className="tab-content" data-testid="patient-reports">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>Reports & Complaints</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h3 className="font-semibold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--sage-text)' }}>
                  <FileText className="w-4 h-4" /> My Reports
                </h3>
                {reports.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>No reports yet.</p>
                ) : reports.map(r => (
                  <div key={r.report_id} className="glass rounded-xl p-4 mb-3">
                    <p className="font-semibold text-sm" style={{ color: 'var(--sage-text)' }}>{r.title}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--sage-text-secondary)' }}>By {r.doctor_name} | {new Date(r.created_at).toLocaleDateString()}</p>
                    <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--sage-text)' }}>{r.content}</p>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--sage-text)' }}>
                  <MessageSquare className="w-4 h-4" /> File a Complaint
                </h3>
                <div className="glass rounded-xl p-5 space-y-3">
                  <div>
                    <Label className="text-xs">Select Consultation</Label>
                    <Select value={complaintForm.consultation_id} onValueChange={v => {
                      const c = consultations.find(x => x.consultation_id === v);
                      setComplaintForm(p => ({ ...p, consultation_id: v, doctor_id: c?.doctor_id || '' }));
                    }}>
                      <SelectTrigger data-testid="complaint-consultation"><SelectValue placeholder="Choose consultation" /></SelectTrigger>
                      <SelectContent>{consultations.map(c => <SelectItem key={c.consultation_id} value={c.consultation_id}>{c.doctor_name} - {c.date}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Subject</Label><Input data-testid="complaint-subject" value={complaintForm.subject} onChange={e => setComplaintForm(p => ({ ...p, subject: e.target.value }))} placeholder="Brief subject" /></div>
                  <div><Label className="text-xs">Description</Label><Textarea data-testid="complaint-description" value={complaintForm.description} onChange={e => setComplaintForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Describe the issue..." /></div>
                  <Button data-testid="submit-complaint" onClick={fileComplaint} disabled={loading} className="rounded-full" style={{ background: 'var(--sage-primary)' }}>Submit Complaint</Button>
                </div>
                {complaints.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-xs font-semibold mb-3" style={{ color: 'var(--sage-text-secondary)' }}>Previous Complaints</h4>
                    {complaints.map(c => (
                      <div key={c.complaint_id} className="glass rounded-lg p-3 mb-2">
                        <p className="text-xs font-medium" style={{ color: 'var(--sage-text)' }}>{c.subject}</p>
                        <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>Status: <Badge variant="outline" className="text-xs ml-1">{c.status}</Badge></p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Medicine Tab */}
        {tab === 'medicine' && (
          <div className="tab-content" data-testid="patient-medicine">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>Medicine & Emergency</h2>
            <div className="glass rounded-2xl p-6 mb-8 text-center" data-testid="emergency-section">
              <AlertTriangle className="w-10 h-10 mx-auto mb-3" style={{ color: '#EF4444' }} />
              <Button data-testid="emergency-btn" onClick={triggerEmergency}
                className="rounded-full px-8 py-5 text-base mb-3" style={{ background: '#EF4444', color: '#fff' }}>
                EMERGENCY
              </Button>
              <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>
                Misuse of emergency services can lead to a fine of <strong>{fineAmount()}</strong>
              </p>
            </div>
            <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--sage-text)' }}>Prescribed Medications</h3>
            {prescriptions.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>No prescriptions yet.</p>
            ) : prescriptions.map(p => (
              <div key={p.prescription_id} className="glass rounded-xl p-5 mb-3" data-testid={`prescription-${p.prescription_id}`}>
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--sage-text-secondary)' }}>By {p.doctor_name} | {new Date(p.created_at).toLocaleDateString()}</p>
                <div className="space-y-2">
                  {p.medicines?.map((m, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm" style={{ color: 'var(--sage-text)' }}>
                      <Pill className="w-3 h-3" style={{ color: 'var(--sage-primary)' }} />
                      <span className="font-medium">{m.name}</span> - {m.dosage}, {m.frequency} for {m.duration}
                    </div>
                  ))}
                </div>
                {p.notes && <p className="text-xs mt-2 italic" style={{ color: 'var(--sage-text-secondary)' }}>{p.notes}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Settings Tab */}
        {tab === 'settings' && (
          <div className="tab-content max-w-2xl" data-testid="patient-settings">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>Settings</h2>
            <div className="glass rounded-2xl p-6 mb-6">
              <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--sage-text)' }}>Profile Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-xs">Name</Label><Input data-testid="settings-name" defaultValue={user?.name} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: e.target.value }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
                <div><Label className="text-xs">Email</Label><Input value={user?.email || ''} disabled className="opacity-60" /></div>
                <div><Label className="text-xs">Height (cm)</Label><Input data-testid="settings-height" type="number" defaultValue={user?.height || ''} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ height: parseFloat(e.target.value) || null }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
                <div><Label className="text-xs">Weight (kg)</Label><Input data-testid="settings-weight" type="number" defaultValue={user?.weight || ''} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ weight: parseFloat(e.target.value) || null }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
              </div>
            </div>
            <div className="glass rounded-2xl p-6 mb-6">
              <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--sage-text)' }}>Theme</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'default', label: 'Sage', colors: ['#2A4F4F', '#8DA399', '#F5F5F0'] },
                  { id: 'ocean', label: 'Ocean', colors: ['#1E3A5F', '#4A90D9', '#E8F1F8'] },
                  { id: 'sunset', label: 'Sunset', colors: ['#8B4513', '#CD853F', '#FFF8F0'] },
                  { id: 'lavender', label: 'Lavender', colors: ['#4A3B6B', '#8B7CB5', '#F5F0FA'] },
                ].map(theme => (
                  <button key={theme.id} data-testid={`theme-${theme.id}`} onClick={() => { localStorage.setItem('tc-theme', theme.id); toast.success(`${theme.label} theme applied! Refresh to see changes.`); }}
                    className="rounded-xl p-3 text-center border-2 transition-all hover:border-current" style={{ borderColor: 'transparent' }}>
                    <div className="flex gap-1 justify-center mb-2">
                      {theme.colors.map((c, i) => <div key={i} className="w-5 h-5 rounded-full" style={{ background: c }} />)}
                    </div>
                    <span className="text-xs" style={{ color: 'var(--sage-text)' }}>{theme.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="glass rounded-2xl p-6 border-2" style={{ borderColor: 'rgba(239,68,68,0.2)' }}>
              <h3 className="font-semibold text-sm mb-2 flex items-center gap-2" style={{ color: '#EF4444' }}>
                <Trash2 className="w-4 h-4" /> Danger Zone
              </h3>
              <p className="text-xs mb-4" style={{ color: 'var(--sage-text-secondary)' }}>Deleting your account is permanent. You cannot delete if you have active consultations.</p>
              <Button data-testid="delete-account-btn" variant="destructive" onClick={deleteAccount} className="rounded-full">Delete Account</Button>
            </div>
          </div>
        )}
      </main>

      {/* Doctor Profile Dialog */}
      <Dialog open={!!selectedDoc} onOpenChange={() => setSelectedDoc(null)}>
        <DialogContent className="max-w-md" data-testid="doctor-profile-dialog">
          <DialogHeader>
            <DialogTitle className="font-display">{selectedDoc?.name}</DialogTitle>
          </DialogHeader>
          {selectedDoc && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={selectedDoc.picture} />
                  <AvatarFallback style={{ background: 'rgba(42,79,79,0.1)' }}>{selectedDoc.name?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold" style={{ color: 'var(--sage-text)' }}>{selectedDoc.specialization}</p>
                  <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--sage-text-secondary)' }}>
                    <Star className="w-3 h-3" style={{ color: '#E6B8A2' }} /> {selectedDoc.rating || 'New'} ({selectedDoc.rating_count || 0} reviews)
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg" style={{ background: 'rgba(42,79,79,0.04)' }}>
                  <span style={{ color: 'var(--sage-text-secondary)' }}>Cost Range</span>
                  <p className="font-semibold" style={{ color: 'var(--sage-text)' }}>${selectedDoc.cost_min} - ${selectedDoc.cost_max}</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: 'rgba(42,79,79,0.04)' }}>
                  <span style={{ color: 'var(--sage-text-secondary)' }}>Shift</span>
                  <p className="font-semibold capitalize" style={{ color: 'var(--sage-text)' }}>{selectedDoc.shift}</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: 'rgba(42,79,79,0.04)' }}>
                  <span style={{ color: 'var(--sage-text-secondary)' }}>Experience</span>
                  <p className="font-semibold" style={{ color: 'var(--sage-text)' }}>{selectedDoc.experience_years} years</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: 'rgba(42,79,79,0.04)' }}>
                  <span style={{ color: 'var(--sage-text-secondary)' }}>Qualifications</span>
                  <p className="font-semibold" style={{ color: 'var(--sage-text)' }}>{selectedDoc.qualifications || 'N/A'}</p>
                </div>
              </div>
              {selectedDoc.bio && <p className="text-xs leading-relaxed" style={{ color: 'var(--sage-text-secondary)' }}>{selectedDoc.bio}</p>}
              <Button data-testid="book-session-btn" onClick={() => { setBookingDoc(selectedDoc); setSelectedDoc(null); }}
                className="w-full rounded-full" style={{ background: 'var(--sage-primary)' }}>Book Session</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Booking Dialog */}
      <Dialog open={!!bookingDoc} onOpenChange={() => setBookingDoc(null)}>
        <DialogContent className="max-w-sm" data-testid="booking-dialog">
          <DialogHeader>
            <DialogTitle className="font-display">Book with {bookingDoc?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Calendar mode="single" selected={bookDate} onSelect={setBookDate} disabled={(date) => date < new Date()}
              className="rounded-xl border mx-auto" data-testid="booking-calendar" />
            <div>
              <Label className="text-xs">Time Slot</Label>
              <Select value={bookSlot} onValueChange={setBookSlot}>
                <SelectTrigger data-testid="booking-time"><SelectValue placeholder="Select time" /></SelectTrigger>
                <SelectContent>{getSlots(bookingDoc?.shift).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button data-testid="confirm-booking" onClick={bookConsultation} disabled={loading} className="w-full rounded-full" style={{ background: 'var(--sage-primary)' }}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Booking'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog open={!!rescheduleId} onOpenChange={() => setRescheduleId(null)}>
        <DialogContent className="max-w-sm" data-testid="reschedule-dialog">
          <DialogHeader><DialogTitle className="font-display">Reschedule Consultation</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Calendar mode="single" selected={rescheduleDate} onSelect={setRescheduleDate} disabled={(date) => date < new Date()} className="rounded-xl border mx-auto" />
            <div>
              <Label className="text-xs">New Time</Label>
              <Select value={rescheduleSlot} onValueChange={setRescheduleSlot}>
                <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
                <SelectContent>{[...MORNING_SLOTS, ...EVENING_SLOTS].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button data-testid="confirm-reschedule" onClick={handleReschedule} disabled={loading} className="w-full rounded-full" style={{ background: 'var(--sage-primary)' }}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Reschedule'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
