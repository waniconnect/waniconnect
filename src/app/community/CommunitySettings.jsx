import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  Building2,
  Users,
  Link2,
  Copy,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { useCommunityLayout } from './communityLayoutContext';
import {
  getCommunityDashboard,
  getReferralLink,
  getCommunityTeam,
} from '../../services/communityService';
import { referralJoinUrl } from './communityPartnerUi';
import { COMMUNITY_PARTNER_ROLE_LABEL } from './communityPartnerNav';

const SETTINGS_NAV = [
  { path: '/community/settings', label: 'Overview', exact: true },
  { path: '/community/settings/community', label: 'Community profile' },
  { path: '/community/settings/team', label: 'Team' },
  { path: '/community/settings/invite', label: 'Invite link' },
];

function SettingsNav({ currentPath }) {
  const navigate = useNavigate();
  return (
    <nav className="flex flex-wrap gap-2 mb-5">
      {SETTINGS_NAV.map(({ path, label, exact }) => {
        const active = exact ? currentPath === path : currentPath.startsWith(path) && path !== '/community/settings';
        const isOverview = path === '/community/settings' && currentPath === '/community/settings';
        return (
          <button
            key={path}
            type="button"
            onClick={() => navigate(path)}
            className={`h-9 px-3 rounded-xl text-xs font-semibold ${
              (exact && isOverview) || (!exact && active)
                ? 'bg-primary text-primary-foreground'
                : 'border border-border text-muted-foreground'
            }`}
          >
            {label}
          </button>
        );
      })}
    </nav>
  );
}

export function CommunitySettingsScreen() {
  const location = useLocation();
  const { groupName } = useCommunityLayout();
  const [stats, setStats] = useState(null);
  const [team, setTeam] = useState(null);
  const [slug, setSlug] = useState('');
  const path = location.pathname;

  useEffect(() => {
    getCommunityDashboard().then(setStats).catch(() => {});
    getReferralLink().then((d) => setSlug(d.slug || '')).catch(() => {});
    getCommunityTeam().then(setTeam).catch(() => {});
  }, []);

  const joinUrl = referralJoinUrl(slug);
  const communityName = groupName || stats?.groupName || 'Your community';
  const buckets = stats?.profileBuckets;
  const impact = stats?.communityImpact;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast.success('Invite link copied');
    } catch {
      toast.error('Copy failed');
    }
  };

  return (
    <div className="w-full max-w-3xl space-y-4 text-foreground">
      <header>
        <h1 className="text-xl font-bold inline-flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your community presence on Wani Connect.</p>
      </header>

      <SettingsNav currentPath={path} />

      {path === '/community/settings' && (
        <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
          <h2 className="font-semibold">{communityName}</h2>
          <p className="text-sm text-muted-foreground">
            {stats?.description || 'Your community partner workspace for matrimonial profiles.'}
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">Profiles</p>
              <p className="text-xl font-bold tabular-nums">{impact?.profilesContributed ?? 0}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">Active</p>
              <p className="text-xl font-bold tabular-nums">{buckets?.active ?? 0}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <a href="/community/settings/community" className="text-sm font-semibold text-primary inline-flex items-center gap-1">
              Community profile <ChevronRight className="w-4 h-4" />
            </a>
            <a href="/community/settings/team" className="text-sm font-semibold text-primary inline-flex items-center gap-1">
              Team <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </section>
      )}

      {path === '/community/settings/community' && (
        <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-xl bg-primary/10 text-primary inline-flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Community Partner</p>
              <h2 className="text-lg font-bold">{communityName}</h2>
            </div>
          </div>
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">Community name</dt>
              <dd className="font-medium">{communityName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Description</dt>
              <dd>{stats?.description || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">{COMMUNITY_PARTNER_ROLE_LABEL}</dt>
              <dd>{stats?.managerName || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Members represented</dt>
              <dd className="font-semibold tabular-nums">{impact?.profilesContributed ?? stats?.totalReferrals ?? 0}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Successful matches</dt>
              <dd className="font-semibold tabular-nums">{impact?.successfulMatches ?? 0}</dd>
            </div>
          </dl>
        </section>
      )}

      {path === '/community/settings/team' && (
        <section className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-3 inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            Team
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            Org role: {team?.orgRole || '—'} · Staff share this CRM workspace
          </p>
          <ul className="space-y-2 text-sm">
            {team?.owner && (
              <li className="flex justify-between gap-2 rounded-lg border p-3">
                <span>{team.owner.fullName || 'Owner'} <span className="text-[10px] text-primary">ADMIN</span></span>
                <span className="text-xs text-muted-foreground truncate">{team.owner.email}</span>
              </li>
            )}
            {(team?.members || []).filter((m) => m.isActive !== false).map((m) => (
              <li key={m.id} className="flex justify-between gap-2 rounded-lg border p-3">
                <span>{m.fullName} <span className="text-[10px] text-muted-foreground">{m.role}</span></span>
                <span className="text-xs text-muted-foreground truncate">{m.email}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {path === '/community/settings/invite' && (
        <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Link2 className="w-4 h-4 text-primary" />
            Invite link
          </h2>
          <p className="text-xs text-muted-foreground">
            Profiles created through this link stay attributed to {communityName}.
          </p>
          <div className="rounded-xl border bg-muted/40 px-3 py-2.5 text-sm break-all">{joinUrl || 'Loading…'}</div>
          <div className="flex gap-2">
            <button type="button" onClick={copyLink} className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2">
              <Copy className="w-4 h-4" /> Copy
            </button>
            <a href="/community/whatsapp?tool=invite" className="h-10 px-4 rounded-xl border text-sm font-semibold inline-flex items-center">
              WhatsApp tools
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
