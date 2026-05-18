import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { RefreshCw, Shield, Ban, Flag, Trash2, Search } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { ConfirmActionModal } from './ConfirmActionModal';
import {
  listAdminUsers,
  banAdminUser,
  flagAdminUser,
  deleteAdminUser,
} from '../../services/adminService';

function formatDate(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function AdminUsersScreen() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyUserId, setBusyUserId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await listAdminUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Unable to load admin users';
      setError(typeof msg === 'string' ? msg : 'Unable to load admin users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((item) => {
      const name = item?.fullName || '';
      const email = item?.email || '';
      const phone = item?.phone || '';
      const role = item?.role || '';
      return [name, email, phone, role].some((field) => String(field).toLowerCase().includes(q));
    });
  }, [users, query]);

  const withAction = async (userId, action) => {
    try {
      setBusyUserId(userId);
      await action(userId);
      await loadUsers();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Action failed';
      setError(typeof msg === 'string' ? msg : 'Action failed');
    } finally {
      setBusyUserId('');
    }
  };

  const openActionConfirm = (userId, type) => {
    const config = {
      ban: {
        title: 'Ban user?',
        message: 'This will disable the user account and block access.',
        confirmLabel: 'Ban User',
        variant: 'danger',
        action: banAdminUser,
      },
      flag: {
        title: 'Flag user?',
        message: 'This will mark the user for admin review and deactivate account status.',
        confirmLabel: 'Flag User',
        variant: 'default',
        action: flagAdminUser,
      },
      delete: {
        title: 'Delete user permanently?',
        message: 'This action is irreversible and will permanently remove the user account.',
        confirmLabel: 'Delete User',
        variant: 'danger',
        action: deleteAdminUser,
      },
    };

    const selected = config[type];
    if (!selected) return;

    setConfirmAction({
      ...selected,
      userId,
    });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    await withAction(confirmAction.userId, confirmAction.action);
    setConfirmAction(null);
  };

  return (
    <div className="h-screen bg-[#F8F9FB] dark:bg-[#0f111a] text-[#1A1A1A] dark:text-[#e8e9f3] overflow-hidden">
      <div className="hidden lg:flex h-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <main className="flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="max-w-7xl mx-auto space-y-5">
              <header className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-5 sm:p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-[#8b8fa8]">Admin Console</p>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-bold">User Management</h1>
                    <p className="mt-2 text-sm text-[#6B7280] dark:text-[#8b8fa8]">Manage account status for creator and candidate users.</p>
                  </div>
                  <NavbarUtils />
                </div>
              </header>

              <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 sm:p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between mb-4">
                  <div className="relative w-full sm:max-w-md">
                    <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search by name, email, phone, or role"
                      className="w-full h-10 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#141726] pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#6C5CE7]/30"
                    />
                  </div>
                  <button
                    onClick={loadUsers}
                    disabled={loading}
                    className="h-10 px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60 flex items-center gap-2"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                {error && (
                  <div className="mb-4 rounded-xl border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">
                    {error}
                  </div>
                )}

                <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]">
                  <table className="w-full min-w-[980px] text-sm">
                    <thead>
                      <tr className="bg-[#F8F9FB] dark:bg-[#141726] text-left text-[#6B7280] dark:text-[#8b8fa8]">
                        <th className="px-4 py-3 font-semibold">Name</th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">Contact</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Joined</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-[#6B7280] dark:text-[#8b8fa8]">Loading users...</td>
                        </tr>
                      )}

                      {!loading && filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-[#6B7280] dark:text-[#8b8fa8]">No users found.</td>
                        </tr>
                      )}

                      {!loading && filteredUsers.map((item) => {
                        const busy = busyUserId === item.id;
                        const statusText = item.isBanned ? 'Banned' : item.isActive ? 'Active' : 'Flagged';
                        const statusClass = item.isBanned
                          ? 'bg-red-100 text-red-700'
                          : item.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700';

                        return (
                          <motion.tr
                            key={item.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className="border-t border-[#E5E7EB] dark:border-[#2d3148]"
                          >
                            <td className="px-4 py-3">
                              <p className="font-semibold">{item.fullName || 'Unnamed User'}</p>
                              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{item.id}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#6C5CE715] text-[#6C5CE7] px-2.5 py-1 text-xs font-semibold">
                                <Shield className="w-3.5 h-3.5" />
                                {item.role || 'UNKNOWN'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <p>{item.email || '—'}</p>
                              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{item.phone || 'No phone'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>
                                {statusText}
                              </span>
                            </td>
                            <td className="px-4 py-3">{formatDate(item.createdAt)}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={() => openActionConfirm(item.id, 'ban')}
                                  disabled={busy}
                                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60 inline-flex items-center gap-1"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  Ban
                                </button>
                                <button
                                  onClick={() => openActionConfirm(item.id, 'flag')}
                                  disabled={busy}
                                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60 inline-flex items-center gap-1"
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                  Flag
                                </button>
                                <button
                                  onClick={() => openActionConfirm(item.id, 'delete')}
                                  disabled={busy}
                                  className="h-8 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-60 inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>

      <div className="lg:hidden h-full flex flex-col">
        <main className="flex-1 overflow-y-auto p-4 pb-24">
          <header className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm mb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-[#8b8fa8]">Admin Console</p>
                <h1 className="text-xl font-bold mt-1">User Management</h1>
              </div>
              <NavbarUtils />
            </div>
          </header>

          <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm space-y-3">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={loadUsers}
              disabled={loading}
              className="w-full h-10 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60"
            >
              {loading ? 'Refreshing...' : 'Refresh users'}
            </button>

            <div className="space-y-2">
              {!loading && filteredUsers.map((item) => {
                const busy = busyUserId === item.id;
                return (
                  <div key={item.id} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                    <p className="font-semibold text-sm">{item.fullName || 'Unnamed User'}</p>
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{item.role || 'UNKNOWN'} • {item.email || 'No email'}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => openActionConfirm(item.id, 'ban')}
                        disabled={busy}
                        className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60"
                      >
                        Ban
                      </button>
                      <button
                        onClick={() => openActionConfirm(item.id, 'flag')}
                        disabled={busy}
                        className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60"
                      >
                        Flag
                      </button>
                    </div>
                  </div>
                );
              })}

              {loading && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">Loading users...</p>}
              {!loading && filteredUsers.length === 0 && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">No users found.</p>}
            </div>
          </section>
        </main>
        <AppNavbar />
      </div>

      <ConfirmActionModal
        open={!!confirmAction}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        variant={confirmAction?.variant || 'default'}
        loading={!!busyUserId}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
