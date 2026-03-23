import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import {
  Home, Calendar, FileText, Pill, Settings, LogOut,
  Users, Star, Clock, Video, Loader2, Stethoscope
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const f = (url, opts = {}) => fetch(`${API}${url}`, { credentials: 'include', ...opts });

const docTabs = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'appointments', label: 'My Appointments', icon: Calendar },
  { id: 'reports', label: 'Upload Report', icon: FileText },
  { id: 'prescriptions', label: 'Prescribe', icon: Pill },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function DoctorDashboard() {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('home');
  const [dash, setDash] = useState(null);
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reportForm, setReportForm] = useState({ consultation_id: '', patient_id: '', title: '', content: '' });
  const [presForm, setPresForm] = useState({ consultation_id: '', patient_id: '', medicines: [{ name: '', dosage: '', frequency: '', duration: '' }], notes: '' });

  const loadDash = useCallback(async () => { try { const r = await f('/dashboard/doctor'); if (r.ok) setDash(await r.json()); } catch {} }, []);
  const loadConsultations = useCallback(async () => { try { const r = await f('/consultations/doctor'); if (r.ok) setConsultations(await r.json()); } catch {} }, []);

  useEffect(() => { loadDash(); loadConsultations(); }, [loadDash, loadConsultations]);

  const submitReport = async () => {
    if (!reportForm.consultation_id || !reportForm.title || !reportForm.content) { toast.error('Fill all fields'); return; }
    setLoading(true);
    try {
      const r = await f('/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(reportForm) });
      if (r.ok) { toast.success('Report uploaded!'); setReportForm({ consultation_id: '', patient_id: '', title: '', content: '' }); }
      else { const e = await r.json(); throw new Error(e.detail); }
    } catch (e) { toast.error(e.message); }
    setLoading(false);
  };

  const submitPrescription = async () => {
    if (!presForm.consultation_id || presForm.medicines.some(m => !m.name)) { toast.error('Fill required fields'); return; }
    setLoading(true);
    try {
      const r = await f('/prescriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(presForm) });
      if (r.ok) { toast.success('Prescription added!'); setPresForm({ consultation_id: '', patient_id: '', medicines: [{ name: '', dosage: '', frequency: '', duration: '' }], notes: '' }); }
      else { const e = await r.json(); throw new Error(e.detail); }
    } catch (e) { toast.error(e.message); }
    setLoading(false);
  };

  const addMedicine = () => setPresForm(p => ({ ...p, medicines: [...p.medicines, { name: '', dosage: '', frequency: '', duration: '' }] }));
  const updateMed = (i, k, v) => setPresForm(p => ({ ...p, medicines: p.medicines.map((m, idx) => idx === i ? { ...m, [k]: v } : m) }));
  const handleLogout = async () => { await logout(); navigate('/'); };

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--sage-bg)' }}>
      <aside className="w-64 glass border-r flex flex-col py-6 px-3 fixed h-full z-20" data-testid="doctor-sidebar">
        <div className="flex items-center gap-3 px-3 mb-8">
          <Stethoscope className="w-6 h-6" style={{ color: 'var(--sage-primary)' }} />
          <span className="font-display text-lg font-semibold" style={{ color: 'var(--sage-text)' }}>Doctor Panel</span>
        </div>
        <nav className="flex-1 space-y-1">
          {docTabs.map(t => (
            <button key={t.id} data-testid={`doc-tab-${t.id}`} onClick={() => setTab(t.id)}
              className={`sidebar-item w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm ${tab === t.id ? 'active' : ''}`}
              style={{ background: tab === t.id ? 'rgba(42,79,79,0.08)' : 'transparent', color: tab === t.id ? 'var(--sage-primary)' : 'var(--sage-text-secondary)' }}>
              <t.icon className="w-5 h-5" /> {t.label}
            </button>
          ))}
        </nav>
        <button data-testid="doc-logout" onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm mt-auto" style={{ color: 'var(--sage-text-secondary)' }}>
          <LogOut className="w-5 h-5" /> Logout
        </button>
      </aside>

      <main className="flex-1 ml-64 p-6 md:p-8">
        {tab === 'home' && (
          <div className="tab-content space-y-8" data-testid="doctor-home">
            <div className="rounded-2xl p-8 md:p-12" style={{ background: 'var(--sage-primary)' }}>
              <h1 className="font-display text-3xl font-light text-white mb-2">Welcome, Dr. {user?.name?.split(' ')[0]}</h1>
              <p className="text-white/70 text-sm">Manage your practice and help patients</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Patients', val: dash?.total_patients || 0, icon: Users },
                { label: 'Consultations', val: dash?.total_consultations || 0, icon: Calendar },
                { label: 'Upcoming', val: dash?.upcoming?.length || 0, icon: Clock },
                { label: 'Rating', val: user?.rating || 'New', icon: Star },
              ].map(s => (
                <div key={s.label} className="glass rounded-2xl p-5 wellness-card">
                  <s.icon className="w-5 h-5 mb-3" style={{ color: 'var(--sage-primary)' }} />
                  <p className="text-2xl font-semibold" style={{ color: 'var(--sage-text)' }}>{s.val}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--sage-text-secondary)' }}>{s.label}</p>
                </div>
              ))}
            </div>
            {dash?.upcoming?.length > 0 && (
              <div>
                <h3 className="font-display text-xl mb-4" style={{ color: 'var(--sage-text)' }}>Upcoming Appointments</h3>
                {dash.upcoming.map(c => (
                  <div key={c.consultation_id} className="glass rounded-xl p-4 mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm" style={{ color: 'var(--sage-text)' }}>{c.patient_name}</p>
                      <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>{c.date} at {c.time_slot}</p>
                    </div>
                    <Button size="sm" variant="outline" className="rounded-full gap-1" onClick={() => window.open(c.zoom_link, '_blank')}>
                      <Video className="w-3 h-3" /> Join
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'appointments' && (
          <div className="tab-content" data-testid="doctor-appointments">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>My Appointments</h2>
            {consultations.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--sage-text-secondary)' }}>No appointments yet.</p>
            ) : consultations.map(c => (
              <div key={c.consultation_id} className="glass rounded-xl p-5 mb-3 flex items-center justify-between" data-testid={`doc-consult-${c.consultation_id}`}>
                <div>
                  <p className="font-medium text-sm" style={{ color: 'var(--sage-text)' }}>{c.patient_name}</p>
                  <p className="text-xs" style={{ color: 'var(--sage-text-secondary)' }}>{c.date} at {c.time_slot}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs capitalize">{c.status}</Badge>
                  {c.status === 'booked' && (
                    <Button size="sm" variant="outline" className="rounded-full text-xs" onClick={async () => {
                      await f(`/consultations/${c.consultation_id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'completed' }) });
                      toast.success('Marked completed'); loadConsultations();
                    }}>Complete</Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'reports' && (
          <div className="tab-content max-w-xl" data-testid="doctor-reports">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>Upload Patient Report</h2>
            <div className="glass rounded-2xl p-6 space-y-4">
              <div>
                <Label className="text-xs">Select Patient Consultation</Label>
                <Select value={reportForm.consultation_id} onValueChange={v => {
                  const c = consultations.find(x => x.consultation_id === v);
                  setReportForm(p => ({ ...p, consultation_id: v, patient_id: c?.patient_id || '' }));
                }}>
                  <SelectTrigger data-testid="report-consultation"><SelectValue placeholder="Choose consultation" /></SelectTrigger>
                  <SelectContent>{consultations.map(c => <SelectItem key={c.consultation_id} value={c.consultation_id}>{c.patient_name} - {c.date}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Report Title</Label><Input data-testid="report-title" value={reportForm.title} onChange={e => setReportForm(p => ({ ...p, title: e.target.value }))} /></div>
              <div><Label className="text-xs">Content</Label><Textarea data-testid="report-content" value={reportForm.content} onChange={e => setReportForm(p => ({ ...p, content: e.target.value }))} rows={5} /></div>
              <Button data-testid="submit-report" onClick={submitReport} disabled={loading} className="rounded-full" style={{ background: 'var(--sage-primary)' }}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Upload Report'}
              </Button>
            </div>
          </div>
        )}

        {tab === 'prescriptions' && (
          <div className="tab-content max-w-xl" data-testid="doctor-prescriptions">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>Prescribe Medicine</h2>
            <div className="glass rounded-2xl p-6 space-y-4">
              <div>
                <Label className="text-xs">Select Patient Consultation</Label>
                <Select value={presForm.consultation_id} onValueChange={v => {
                  const c = consultations.find(x => x.consultation_id === v);
                  setPresForm(p => ({ ...p, consultation_id: v, patient_id: c?.patient_id || '' }));
                }}>
                  <SelectTrigger data-testid="pres-consultation"><SelectValue placeholder="Choose consultation" /></SelectTrigger>
                  <SelectContent>{consultations.map(c => <SelectItem key={c.consultation_id} value={c.consultation_id}>{c.patient_name} - {c.date}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {presForm.medicines.map((m, i) => (
                <div key={i} className="grid grid-cols-2 gap-3 p-3 rounded-lg" style={{ background: 'rgba(42,79,79,0.03)' }}>
                  <div><Label className="text-xs">Medicine Name</Label><Input data-testid={`med-name-${i}`} value={m.name} onChange={e => updateMed(i, 'name', e.target.value)} /></div>
                  <div><Label className="text-xs">Dosage</Label><Input data-testid={`med-dosage-${i}`} value={m.dosage} onChange={e => updateMed(i, 'dosage', e.target.value)} placeholder="e.g. 500mg" /></div>
                  <div><Label className="text-xs">Frequency</Label><Input value={m.frequency} onChange={e => updateMed(i, 'frequency', e.target.value)} placeholder="e.g. 2x daily" /></div>
                  <div><Label className="text-xs">Duration</Label><Input value={m.duration} onChange={e => updateMed(i, 'duration', e.target.value)} placeholder="e.g. 7 days" /></div>
                </div>
              ))}
              <Button variant="outline" onClick={addMedicine} className="rounded-full text-xs">+ Add Medicine</Button>
              <div><Label className="text-xs">Notes</Label><Textarea data-testid="pres-notes" value={presForm.notes} onChange={e => setPresForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
              <Button data-testid="submit-prescription" onClick={submitPrescription} disabled={loading} className="rounded-full" style={{ background: 'var(--sage-primary)' }}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit Prescription'}
              </Button>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="tab-content max-w-2xl" data-testid="doctor-settings">
            <h2 className="font-display text-2xl font-light mb-6" style={{ color: 'var(--sage-text)' }}>Profile Settings</h2>
            <div className="glass rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-xs">Name</Label><Input defaultValue={user?.name} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: e.target.value }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
                <div><Label className="text-xs">Email</Label><Input value={user?.email || ''} disabled className="opacity-60" /></div>
                <div><Label className="text-xs">Specialization</Label><Input defaultValue={user?.specialization} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ specialization: e.target.value }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
                <div><Label className="text-xs">Experience (yrs)</Label><Input type="number" defaultValue={user?.experience_years} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ experience_years: parseInt(e.target.value) || 0 }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
                <div><Label className="text-xs">Min Cost ($)</Label><Input type="number" defaultValue={user?.cost_min} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cost_min: parseFloat(e.target.value) || 0 }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
                <div><Label className="text-xs">Max Cost ($)</Label><Input type="number" defaultValue={user?.cost_max} onBlur={async e => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cost_max: parseFloat(e.target.value) || 0 }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }} /></div>
              </div>
              <div><Label className="text-xs">Bio</Label><Textarea defaultValue={user?.bio} rows={3} onBlur={async e => {
                const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bio: e.target.value }) });
                if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
              }} /></div>
              <div>
                <Label className="text-xs">Shift</Label>
                <Select defaultValue={user?.shift} onValueChange={async v => {
                  const r = await f('/users/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shift: v }) });
                  if (r.ok) { setUser(await r.json()); toast.success('Updated'); }
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="morning">Morning</SelectItem>
                    <SelectItem value="evening">Evening</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
