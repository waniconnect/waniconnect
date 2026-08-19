import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { Users, Lock, Mail } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { communityManagerLogin } from '../../services/communityService';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';

export function CommunityLoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [, setError] = useState('');

  const showAuthError = (message) => {
    toast.error(message, { position: 'top-center' });
  };

  useEffect(() => {
    const forcedMessage = sessionStorage.getItem(FORCED_LOGOUT_MESSAGE_KEY);
    if (!forcedMessage) return;
    sessionStorage.removeItem(FORCED_LOGOUT_MESSAGE_KEY);
    toast.error(forcedMessage, { position: 'top-center' });
  }, []);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      const message = 'Please enter your email and password.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await communityManagerLogin({
        identifier: identifier.trim(),
        password,
      });
      authLogin(result.accessToken, result.user, null, { persist: 'session' });
      navigate('/community', { replace: true });
    } catch (err) {
      if (!err?.response) {
        const message = 'Unable to reach server. Please ensure backend is running.';
        setError(message);
        showAuthError(message);
      } else {
        const message = err?.response?.data?.message || 'Invalid credentials.';
        setError(message);
        showAuthError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F3EE] text-[#1A1A1A] dark:bg-background dark:text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-card rounded-2xl border border-[#E5E7EB] dark:border-border shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <span className="w-10 h-10 rounded-xl bg-[#6B142812] text-[#6B1428] dark:bg-[#E8D5A324] dark:text-[#E8D5A3] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-muted-foreground">Community CRM</p>
            <h1 className="text-2xl font-bold">Community Manager Sign In</h1>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Email</label>
            <div className="mt-1 relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 rounded-xl border border-[#E5E7EB] dark:border-border bg-white dark:bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#6B1428]/30 dark:focus:ring-[#E8D5A3]/20"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Password</label>
            <div className="mt-1 relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-11 rounded-xl border border-[#E5E7EB] dark:border-border bg-white dark:bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#6B1428]/30 dark:focus:ring-[#E8D5A3]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#6B1428] hover:bg-[#5A1020] text-white font-semibold disabled:opacity-60 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign in as Community Manager'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full h-10 rounded-xl border border-[#E5E7EB] dark:border-border text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-muted transition-colors"
          >
            Go to user login
          </button>
        </form>
      </div>
    </div>
  );
}
