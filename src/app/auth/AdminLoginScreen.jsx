import { useNavigate } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { adminLogin } from '../../services/authService';
import { PortalLoginScreen } from './PortalLoginScreen';

const ADMIN_HELP = [
  'Manage users, staff access, moderation, and verification queues.',
  'Review metrics, invites, audit logs, and community CRM.',
  'Sensitive actions are recorded in the audit log.',
  'This is the admin console — not the public member app.',
];

export function AdminLoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();

  return (
    <PortalLoginScreen
      role="admin"
      eyebrow="Admin Portal"
      title="Admin Sign In"
      subtitle="You are entering the admin console — not the public member app."
      identifierLabel="Admin Email"
      identifierPlaceholder="admin@waniconnect.com"
      submitLabel="Sign in as Admin"
      helpTitle="What can admins do?"
      helpItems={ADMIN_HELP}
      fallbackError="Invalid admin credentials."
      authenticate={async ({ identifier, password }) => {
        const result = await adminLogin({ identifier, password });
        authLogin(result.accessToken, result.user, result.profileId ?? null, { persist: 'session' });
        navigate('/admin', { replace: true });
      }}
    />
  );
}
