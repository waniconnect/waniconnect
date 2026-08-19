import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Eye, EyeOff, Info, Lock, Mail, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '../../context/ThemeContext';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { useDismissBootSplash } from '../utils/dismissBootSplash';
import {
  brandMaroon,
  brandMaroonLight,
  brandMuted,
  FlowFormAlert,
  flowInputCls,
  flowInputErrorCls,
} from './signup/SignupFlowShell';
import {
  readLastPortalIdentifier,
  resolvePortalEnvironment,
  writeLastPortalIdentifier,
} from './portalLogin';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';
const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

const ENV_BADGE_CLASS = {
  muted: 'bg-[#E8DDD4] text-[#6B5344] dark:bg-muted dark:text-muted-foreground',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  maroon: 'bg-[#6B142812] text-[#6B1428] dark:bg-[#E8D5A324] dark:text-[#E8D5A3]',
};

function portalInputClass(hasError) {
  return [
    flowInputCls,
    'pl-11 pr-4 dark:bg-background dark:border-border dark:text-foreground dark:placeholder:text-muted-foreground',
    'dark:focus:border-[#E8D5A3] dark:focus:ring-[#E8D5A3]/20',
    hasError ? `${flowInputErrorCls} dark:border-red-500 dark:focus:border-red-500 dark:focus:ring-red-500/20` : '',
  ].filter(Boolean).join(' ');
}

function PortalBrandLockup() {
  const { darkMode } = useTheme();
  const titleColor = darkMode ? '#E8D5A3' : brandMaroon;
  const connectColor = darkMode ? '#FFFCF8' : '#B8860B';

  return (
    <div className="inline-flex items-center gap-2.5 min-w-0" aria-label="वाणी Connect">
      <img
        src={brandLogoMark}
        alt=""
        role="presentation"
        className="h-11 w-11 object-contain shrink-0"
        width={44}
        height={44}
        decoding="async"
      />
      <span className="min-w-0">
        <span className="block whitespace-nowrap font-semibold leading-none text-[1.45rem]">
          <span style={{ fontFamily: "'Noto Serif Devanagari', serif", color: titleColor }}>वाणी</span>
          <span
            className="ml-[0.28em]"
            style={{ fontFamily: "Inter, system-ui, sans-serif", color: connectColor }}
          >
            Connect
          </span>
        </span>
        <span
          className="mt-1.5 block text-[11px] font-semibold"
          style={{ color: darkMode ? 'rgba(255,255,255,0.55)' : brandMuted }}
        >
          Where traditions meet connections
        </span>
      </span>
    </div>
  );
}

function PortalRoleHelp({ title, items }) {
  if (!items?.length) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6B1428] hover:underline underline-offset-4 dark:text-[#E8D5A3]"
        >
          <Info className="h-3.5 w-3.5" strokeWidth={2.4} />
          {title}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" side="bottom" sideOffset={8} className="w-80 dark:border-border dark:bg-card dark:text-foreground">
        <p className="text-[13px] font-semibold text-[#1A1A1A] dark:text-foreground">{title}</p>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-[#6B5344] dark:text-muted-foreground">
          {items.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export function PortalLoginScreen({
  role,
  eyebrow,
  title,
  subtitle,
  identifierLabel,
  identifierPlaceholder,
  submitLabel,
  helpTitle,
  helpItems,
  authenticate,
  fallbackError,
}) {
  useDismissBootSplash();
  const [identifier, setIdentifier] = useState(() => readLastPortalIdentifier(role));
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const environment = useMemo(
    () => resolvePortalEnvironment(
      typeof window !== 'undefined' ? window.location.hostname : '',
    ),
    [],
  );

  useEffect(() => {
    const forcedMessage = sessionStorage.getItem(FORCED_LOGOUT_MESSAGE_KEY);
    if (!forcedMessage) return;
    sessionStorage.removeItem(FORCED_LOGOUT_MESSAGE_KEY);
    setFormError(forcedMessage);
    toast.error(forcedMessage, { position: 'top-center' });
  }, []);

  const RoleIcon = role === 'admin' ? ShieldCheck : BriefcaseBusiness;

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextIdentifier = identifier.trim();
    const errors = {};
    if (!nextIdentifier) errors.identifier = `Enter ${identifierLabel.toLowerCase()}.`;
    if (!password) errors.password = 'Enter your password.';
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      setFormError('');
      return;
    }

    setFieldErrors({});
    setFormError('');
    setLoading(true);
    try {
      writeLastPortalIdentifier(role, nextIdentifier);
      await authenticate({ identifier: nextIdentifier, password });
    } catch (err) {
      const message = !err?.response
        ? 'Unable to reach server. Please ensure backend is running.'
        : (err?.response?.data?.message || fallbackError);
      setFormError(Array.isArray(message) ? message[0] : message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EDE6] text-[#1A1A1A] dark:bg-background dark:text-foreground">
      <header className="flex items-center justify-end gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <DarkModeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center p-4 pb-10">
        <div className="w-full max-w-md rounded-[28px] border border-[#E8DDD4] bg-[#FDF8F3] shadow-md px-6 py-7 sm:px-8 sm:py-8 dark:border-border dark:bg-card dark:shadow-none">
          <div className="mb-6 flex items-start justify-between gap-3">
            <PortalBrandLockup />
            <span
              className={`mt-1 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${ENV_BADGE_CLASS[environment.tone] || ENV_BADGE_CLASS.muted}`}
            >
              {environment.label}
            </span>
          </div>

          <div className="mb-5 flex items-start gap-3">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#6B142814] text-[#6B1428] dark:bg-[#E8D5A324] dark:text-[#E8D5A3]">
              <RoleIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B1428] dark:text-[#E8D5A3]">
                {eyebrow}
              </p>
              <h1 className="mt-0.5 text-2xl font-bold tracking-[-0.02em] text-[#1A1A1A] dark:text-foreground">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-1 text-[13px] leading-snug text-[#6B5344] dark:text-muted-foreground">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {formError ? <FlowFormAlert message={formError} /> : null}

            <div data-flow-field="identifier">
              <label
                htmlFor={`portal-${role}-identifier`}
                className="mb-2 block text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B] dark:text-muted-foreground"
              >
                {identifierLabel}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69384]" />
                <input
                  id={`portal-${role}-identifier`}
                  type="text"
                  inputMode="email"
                  autoComplete="username"
                  value={identifier}
                  onChange={(event) => {
                    setIdentifier(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                    setFormError('');
                  }}
                  placeholder={identifierPlaceholder}
                  aria-invalid={fieldErrors.identifier ? 'true' : undefined}
                  className={portalInputClass(Boolean(fieldErrors.identifier))}
                />
              </div>
              {fieldErrors.identifier ? (
                <p className="mt-1.5 text-[13px] text-[#DC2626]" role="alert">{fieldErrors.identifier}</p>
              ) : null}
            </div>

            <div data-flow-field="password">
              <label
                htmlFor={`portal-${role}-password`}
                className="mb-2 block text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B] dark:text-muted-foreground"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69384]" />
                <input
                  id={`portal-${role}-password`}
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    setFormError('');
                  }}
                  placeholder="Enter password"
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  className={`${portalInputClass(Boolean(fieldErrors.password))} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((visible) => !visible)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A69384] hover:text-[#6B1428] dark:hover:text-[#E8D5A3]"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="mt-1.5 text-[13px] text-[#DC2626]" role="alert">{fieldErrors.password}</p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-bold text-white transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-40"
              style={{
                background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
                boxShadow: '0 3px 12px rgba(107,20,40,0.16)',
              }}
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
                  Signing in...
                </>
              ) : (
                submitLabel
              )}
            </button>
          </form>

          <div className="mt-5">
            <PortalRoleHelp title={helpTitle} items={helpItems} />
          </div>
        </div>
      </main>
    </div>
  );
}
