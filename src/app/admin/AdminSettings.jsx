import { useState } from 'react';
import toast from 'react-hot-toast';
import { changeSettingsPassword } from '../../services/settingsService';
import { useAuthContext } from '../../context/AuthContext';
import {
  AdminButton,
  AdminCard,
  AdminError,
  AdminInput,
  AdminPageHeader,
} from './adminUi';

export function AdminSettingsScreen() {
  const { user } = useAuthContext();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await changeSettingsPassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success('Password updated');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        description="Secure account controls for this admin session. Language switching is intentionally disabled in the console."
      />
      <AdminError message={error} />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard className="p-5">
          <h2 className="font-semibold">Signed-in admin</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Name</dt>
              <dd className="mt-1 font-medium">{user?.fullName || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Email</dt>
              <dd className="mt-1 font-medium">{user?.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Phone</dt>
              <dd className="mt-1 font-medium">{user?.phone || '—'}</dd>
            </div>
          </dl>
        </AdminCard>

        <AdminCard className="p-5">
          <h2 className="font-semibold">Change password</h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Requires your current password. Prefer a unique passphrase you do not reuse elsewhere.
          </p>
          <form className="mt-4 space-y-3" onSubmit={onSubmit}>
            <AdminInput
              label="Current password"
              type="password"
              required
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
            />
            <AdminInput
              label="New password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.newPassword}
              onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
            />
            <AdminInput
              label="Confirm new password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
            />
            <AdminButton type="submit" loading={saving}>
              Update password
            </AdminButton>
          </form>
        </AdminCard>
      </div>
    </div>
  );
}
