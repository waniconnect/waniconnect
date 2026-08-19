import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { getStaffAccount } from '../../services/staffService';
import { changeSettingsPassword } from '../../services/settingsService';
import { useAuthContext } from '../../context/AuthContext';
import {
  AdminButton,
  AdminCard,
  AdminError,
  AdminInput,
  AdminPageHeader,
  formatAdminDate,
} from '../admin/adminUi';

function Field({ label, value }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value || '—'}</p>
    </div>
  );
}

export function StaffAccountScreen() {
  const navigate = useNavigate();
  const { logout } = useAuthContext();
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getStaffAccount();
        if (!cancelled) setAccount(data);
      } catch (err) {
        if (!cancelled) setError(err?.response?.data?.message || 'Unable to load account');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const onChangePassword = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!currentPassword) {
      setFormError('Enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setFormError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      await changeSettingsPassword({ currentPassword, newPassword });
      logout();
      navigate('/staff/login', { replace: true });
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Unable to change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="My Account"
        description="Your staff profile. Changing password signs you out of this workspace."
      />

      <AdminError message={error} />

      <AdminCard className="p-5">
        <h2 className="text-lg font-semibold">Account</h2>
        {loading ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={account?.fullName} />
            <Field label="Email" value={account?.email} />
            <Field label="Phone" value={account?.phone} />
            <Field label="Joined" value={formatAdminDate(account?.createdAt)} />
            <Field label="Last login / seen" value={formatAdminDate(account?.lastSeenAt)} />
          </div>
        )}
      </AdminCard>

      <AdminCard className="p-5">
        <h2 className="text-lg font-semibold">Change password</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          After a successful change you will be asked to sign in again.
        </p>
        <form className="mt-4 max-w-md space-y-3" onSubmit={onChangePassword}>
          <AdminError message={formError} />
          <AdminInput
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <AdminInput
            label="New password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <AdminInput
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          <AdminButton type="submit" loading={saving}>
            Update password
          </AdminButton>
        </form>
      </AdminCard>
    </div>
  );
}
