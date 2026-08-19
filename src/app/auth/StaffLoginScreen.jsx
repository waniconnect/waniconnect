import { useNavigate } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { staffLogin } from '../../services/authService';
import { PortalLoginScreen } from './PortalLoginScreen';

const STAFF_HELP = [
  'Create creator and candidate accounts in bulk (Step 1 only).',
  'View full profile details and photos when assisting a member.',
  'You cannot ban, flag, or delete accounts from this portal.',
  'The admin console is a separate login and is not available to staff.',
];

export function StaffLoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();

  return (
    <PortalLoginScreen
      role="staff"
      eyebrow="Staff Portal"
      title="Staff Sign In"
      subtitle="You are entering the staff workspace — not the public member app."
      identifierLabel="Staff Email"
      identifierPlaceholder="staff@waniconnect.com"
      submitLabel="Sign in as Staff"
      helpTitle="What can staff do?"
      helpItems={STAFF_HELP}
      fallbackError="Invalid staff credentials."
      authenticate={async ({ identifier, password }) => {
        const result = await staffLogin({ identifier, password });
        authLogin(result.accessToken, result.user, result.profileId ?? null, { persist: 'session' });
        navigate('/staff', { replace: true });
      }}
    />
  );
}
