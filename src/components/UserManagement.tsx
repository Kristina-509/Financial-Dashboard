import { useState, useEffect } from 'react';
import { Users, Shield, UserCog, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface UserProfile {
  id: string;
  email: string;
  role: 'user' | 'poweruser' | 'admin';
  first_name?: string;
  last_name?: string;
  created_at?: string;
}

export function UserManagement() {
  const { user, isAdmin } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isAdmin) {
      loadUsers();
    }
  }, [isAdmin]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

      if (authError) throw authError;

      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, role, first_name, last_name, created_at');

      if (profileError) throw profileError;

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      const usersList: UserProfile[] = authUsers.users.map(u => {
        const profile = profileMap.get(u.id);
        return {
          id: u.id,
          email: u.email || '',
          role: (profile?.role as 'user' | 'poweruser' | 'admin') || 'user',
          first_name: profile?.first_name,
          last_name: profile?.last_name,
          created_at: profile?.created_at || u.created_at
        };
      });

      setUsers(usersList.sort((a, b) => a.email.localeCompare(b.email)));
    } catch (error: any) {
      console.error('Error loading users:', error);
      setMessage({ type: 'error', text: 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, newRole: 'user' | 'poweruser' | 'admin') => {
    if (!isAdmin || userId === user?.id) {
      setMessage({ type: 'error', text: 'Cannot change your own role' });
      return;
    }

    setSaving(userId);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          role: newRole
        });

      if (error) throw error;

      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      setMessage({ type: 'success', text: 'User role updated successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      console.error('Error updating role:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to update role' });
    } finally {
      setSaving(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-8">
        <div className="text-center">
          <Shield size={64} className="mx-auto mb-4 text-slate-300" />
          <h3 className="text-xl font-bold text-slate-900 mb-2">Admin Access Required</h3>
          <p className="text-slate-600">
            Only administrators can manage user roles and permissions.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading users...</p>
        </div>
      </div>
    );
  }

  const getRoleBadge = (role: string) => {
    const styles = {
      admin: 'bg-red-100 text-red-700 border-red-300',
      poweruser: 'bg-orange-100 text-orange-700 border-orange-300',
      user: 'bg-blue-100 text-blue-700 border-blue-300'
    };
    return styles[role as keyof typeof styles] || styles.user;
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Shield size={16} />;
      case 'poweruser': return <UserCog size={16} />;
      default: return <Users size={16} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Users className="text-blue-600" size={24} />
          <div>
            <h3 className="text-xl font-bold text-slate-900">User Management</h3>
            <p className="text-sm text-slate-600">Manage user roles and permissions</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className={`px-3 py-1 rounded-full border ${getRoleBadge('user')}`}>
                <Users size={14} className="inline mr-1" />
                User
              </div>
              <span className="text-slate-600">- Standard access</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`px-3 py-1 rounded-full border ${getRoleBadge('poweruser')}`}>
                <UserCog size={14} className="inline mr-1" />
                Power User
              </div>
              <span className="text-slate-600">- Enhanced features</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`px-3 py-1 rounded-full border ${getRoleBadge('admin')}`}>
                <Shield size={14} className="inline mr-1" />
                Admin
              </div>
              <span className="text-slate-600">- Full system access</span>
            </div>
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-lg border-2 flex items-start gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle size={20} className="flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          )}
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-2xl border-2 border-black">
        <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">All Users</h3>
              <p className="text-sm text-slate-600">{users.length} total users</p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {users.map((u) => (
            <div key={u.id} className="p-6 hover:bg-slate-50 transition-colors">
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-semibold">
                      {(u.first_name?.[0] || u.email[0]).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-slate-900">
                          {u.first_name && u.last_name
                            ? `${u.first_name} ${u.last_name}`
                            : u.email}
                        </h4>
                        {u.id === user?.id && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">You</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">{u.email}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={u.role}
                    onChange={(e) => updateUserRole(u.id, e.target.value as 'user' | 'poweruser' | 'admin')}
                    disabled={u.id === user?.id || saving === u.id}
                    className={`px-4 py-2 border-2 rounded-lg font-semibold text-sm transition-all ${
                      getRoleBadge(u.role)
                    } ${
                      u.id === user?.id
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:shadow-md cursor-pointer'
                    }`}
                  >
                    <option value="user">User</option>
                    <option value="poweruser">Power User</option>
                    <option value="admin">Admin</option>
                  </select>

                  {saving === u.id && (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  )}
                </div>
              </div>

              {u.id === user?.id && (
                <p className="text-xs text-slate-500 mt-2 ml-13">
                  You cannot change your own role for security reasons
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-amber-600 flex-shrink-0 mt-1" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold mb-2">Important Notes:</p>
            <ul className="space-y-1 ml-4 list-disc">
              <li>You cannot change your own role</li>
              <li>Admin users have full access to all system features</li>
              <li>Power users have access to enhanced analytics and features</li>
              <li>Regular users have standard access to the application</li>
              <li>Role changes take effect immediately after saving</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
