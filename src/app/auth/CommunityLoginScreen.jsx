import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { Users, Lock, Mail } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { communityManagerLogin } from '../../services/communityService';
import { useTurnstileCaptcha } from './TurnstileWidget';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';

export function CommunityLoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();
  const captcha = useTurnstileCaptcha();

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
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      setError(captchaCheck.message);
      showAuthError(captchaCheck.message);
      return;
    }

    setError('');
    setLoading(true);
    try {
      const result = await communityManagerLogin({
        identifier: identifier.trim(),
        password,
        ...(captchaCheck.token ? { captchaToken: captchaCheck.token } : {}),
      });
      captcha.reset();
      authLogin(result.accessToken, result.user, null, { persist: 'session' });
      navigate('/community', { replace: true });
    } catch (err) {
      captcha.reset();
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
    <div className="min-h-screen bg-[#F0FDF4] text-[#1A1A1A] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#D1FAE5] shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <span className="w-10 h-10 rounded-xl bg-[#05966915] text-[#059669] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280]">Community Portal</p>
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
                className="w-full h-11 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#059669]/30"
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
                className="w-full h-11 rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
            </div>
          </div>

          {captcha.widget}

          <button
            type="submit"
            disabled={loading || captcha.loading || (captcha.enabled && !captcha.token)}
            className="w-full h-11 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-medium disabled:opacity-60 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign in as Community Manager'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full h-10 rounded-xl border border-[#D1FAE5] text-sm font-medium hover:bg-[#F0FDF4] transition-colors"
          >
            Go to user login
          </button>
        </form>
      </div>
    </div>
  );
}
