import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { listAdminUsers, createStaffUser } from '../../services/adminService';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminError,
  AdminInput,
  AdminPageHeader,
  AdminRefreshButton,
  formatAdminDate,
  userStatusMeta,
} from './adminUi';

export function AdminStaffScreen() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminUsers({ role: 'STAFF', page: 1, pageSize: 100 });
      setUsers(Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load staff directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const staffUsers = users;

  const onCreate = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.password.trim()) {
      setError('Full name and password are required.');
      return;
    }
    if (!form.email.trim() && !form.phone.trim()) {
      setError('Provide an email or phone for the staff account.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createStaffUser({
        fullName: form.fullName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      toast.success('Staff account created');
      setForm({ fullName: '', email: '', phone: '', password: '' });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not create staff account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Staff & access"
        description="Provision platform STAFF accounts. Community managers and their org staff are managed under Community CRM."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <AdminCard className="p-5">
          <h2 className="font-semibold">Create staff user</h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Staff can use bulk signup tools. Share credentials securely out-of-band.
          </p>
          <form className="mt-4 space-y-3" onSubmit={onCreate}>
            <AdminInput
              label="Full name"
              required
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
            />
            <AdminInput
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
            <AdminInput
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
            <AdminInput
              label="Temporary password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            />
            <AdminButton type="submit" loading={saving} className="w-full">
              Create staff account
            </AdminButton>
          </form>
        </AdminCard>

        <AdminCard className="overflow-hidden">
          <div className="border-b border-[#E5E7EB] px-5 py-4 dark:border-[#1f2335]">
            <h2 className="font-semibold">Staff directory ({staffUsers.length})</h2>
          </div>
          <ul className="divide-y divide-[#F3F4F6] dark:divide-[#1f2335]">
            {staffUsers.map((user) => {
              const status = userStatusMeta(user);
              return (
                <li key={user.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="font-semibold">{user.fullName}</p>
                    <p className="text-xs text-[#6B7280]">{user.email || user.phone || '—'}</p>
                    <p className="mt-1 text-xs text-[#6B7280]">Joined {formatAdminDate(user.createdAt)}</p>
                  </div>
                  <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                </li>
              );
            })}
            {!loading && staffUsers.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-[#6B7280]">No staff accounts yet.</li>
            ) : null}
          </ul>
        </AdminCard>
      </div>
    </div>
  );
}
