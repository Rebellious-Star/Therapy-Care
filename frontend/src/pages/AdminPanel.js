import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Shield, Users, Search, Ban, UserCheck, LogOut, ArrowLeft, MessageSquare } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const f = (url, opts = {}) => fetch(`${API}${url}`, { credentials: 'include', ...opts });

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const loadUsers = useCallback(async () => {
    let url = '/admin/users';
    if (roleFilter) url += `?role=${roleFilter}`;
    try { const r = await f(url); if (r.ok) setUsers(await r.json()); } catch {}
  }, [roleFilter]);

  const loadComplaints = useCallback(async () => {
    try { const r = await f('/complaints'); if (r.ok) setComplaints(await r.json()); } catch {}
  }, []);

  useEffect(() => { loadUsers(); loadComplaints(); }, [loadUsers, loadComplaints]);

  const banUser = async (uid) => {
    const r = await f(`/admin/users/${uid}/ban`, { method: 'PUT' });
    if (r.ok) { toast.success('User banned'); loadUsers(); }
  };

  const softbanUser = async (uid) => {
    const r = await f(`/admin/users/${uid}/softban`, { method: 'PUT' });
    if (r.ok) { toast.success('User soft-banned'); loadUsers(); }
  };

  const unbanUser = async (uid) => {
    const r = await f(`/admin/users/${uid}/unban`, { method: 'PUT' });
    if (r.ok) { toast.success('User unbanned'); loadUsers(); }
  };

  const handleLogout = async () => { await logout(); navigate('/'); };

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
      <header className="glass border-b px-6 py-4 flex items-center justify-between sticky top-0 z-20" data-testid="admin-header">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6" style={{ color: '#0F172A' }} />
          <span className="font-display text-lg font-semibold" style={{ color: '#0F172A' }}>Admin Panel</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm" style={{ color: '#64748B' }}>{user?.email}</span>
          <Button data-testid="admin-logout" variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6 md:p-8">
        <div className="flex gap-3 mb-6">
          <Button data-testid="admin-tab-users" onClick={() => setTab('users')} variant={tab === 'users' ? 'default' : 'outline'}
            className="rounded-full gap-2" style={tab === 'users' ? { background: '#0F172A' } : {}}>
            <Users className="w-4 h-4" /> Users
          </Button>
          <Button data-testid="admin-tab-complaints" onClick={() => setTab('complaints')} variant={tab === 'complaints' ? 'default' : 'outline'}
            className="rounded-full gap-2" style={tab === 'complaints' ? { background: '#0F172A' } : {}}>
            <MessageSquare className="w-4 h-4" /> Complaints
          </Button>
        </div>

        {tab === 'users' && (
          <div data-testid="admin-users">
            <div className="flex flex-wrap gap-3 mb-6">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#94A3B8' }} />
                <Input data-testid="admin-search" placeholder="Search users..." className="pl-9 rounded-full"
                  value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <div className="flex gap-2">
                {['', 'patient', 'doctor', 'admin'].map(r => (
                  <Button key={r} data-testid={`filter-role-${r || 'all'}`} size="sm" variant={roleFilter === r ? 'default' : 'outline'}
                    className="rounded-full text-xs capitalize" style={roleFilter === r ? { background: '#0F172A' } : {}}
                    onClick={() => setRoleFilter(r)}>
                    {r || 'All'}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filtered.map(u => (
                <div key={u.user_id} className="bg-white rounded-xl p-4 flex items-center justify-between shadow-sm" data-testid={`admin-user-${u.user_id}`}>
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={u.picture} />
                      <AvatarFallback style={{ background: 'rgba(15,23,42,0.06)' }}>{u.name?.[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm" style={{ color: '#0F172A' }}>{u.name}</p>
                      <p className="text-xs" style={{ color: '#94A3B8' }}>{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="capitalize text-xs">{u.role}</Badge>
                    {u.is_banned && <Badge variant="destructive" className="text-xs">Banned</Badge>}
                    {u.is_soft_banned && !u.is_banned && <Badge className="text-xs" style={{ background: '#FEF3C7', color: '#92400E' }}>Soft-banned</Badge>}
                    {u.role !== 'admin' && (
                      <div className="flex gap-1">
                        {!u.is_banned && (
                          <>
                            <Button data-testid={`ban-${u.user_id}`} size="sm" variant="outline" className="text-xs rounded-full h-7 px-3"
                              style={{ borderColor: '#EF4444', color: '#EF4444' }} onClick={() => banUser(u.user_id)}>
                              <Ban className="w-3 h-3 mr-1" /> Ban
                            </Button>
                            {!u.is_soft_banned && (
                              <Button data-testid={`softban-${u.user_id}`} size="sm" variant="outline" className="text-xs rounded-full h-7 px-3"
                                style={{ borderColor: '#F59E0B', color: '#F59E0B' }} onClick={() => softbanUser(u.user_id)}>
                                Soft Ban
                              </Button>
                            )}
                          </>
                        )}
                        {(u.is_banned || u.is_soft_banned) && (
                          <Button data-testid={`unban-${u.user_id}`} size="sm" variant="outline" className="text-xs rounded-full h-7 px-3"
                            style={{ borderColor: '#22C55E', color: '#22C55E' }} onClick={() => unbanUser(u.user_id)}>
                            <UserCheck className="w-3 h-3 mr-1" /> Unban
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {filtered.length === 0 && (
              <p className="text-center py-12 text-sm" style={{ color: '#94A3B8' }}>No users found.</p>
            )}
          </div>
        )}

        {tab === 'complaints' && (
          <div data-testid="admin-complaints">
            <h3 className="font-display text-xl mb-4" style={{ color: '#0F172A' }}>All Complaints</h3>
            {complaints.length === 0 ? (
              <p className="text-center py-12 text-sm" style={{ color: '#94A3B8' }}>No complaints filed.</p>
            ) : complaints.map(c => (
              <div key={c.complaint_id} className="bg-white rounded-xl p-5 mb-3 shadow-sm" data-testid={`complaint-${c.complaint_id}`}>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-semibold text-sm" style={{ color: '#0F172A' }}>{c.subject}</p>
                    <p className="text-xs" style={{ color: '#94A3B8' }}>By {c.patient_name} | {new Date(c.created_at).toLocaleDateString()}</p>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize">{c.status}</Badge>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: '#64748B' }}>{c.description}</p>
                <p className="text-xs mt-2" style={{ color: '#94A3B8' }}>Doctor ID: {c.doctor_id}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
