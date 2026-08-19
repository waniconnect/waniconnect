import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  Heart,
  Loader2,
  Sparkles,
  Eye,
  GitCompare,
  MessageCircle,
  Building2,
} from 'lucide-react';
import {
  listSuggestedMatches,
  compareProfiles,
  createIntro,
  getProfileShareLink,
} from '../../services/communityService';
import { CommunityMatchGridSkeleton } from './CommunitySkeletons';
import { CommunityEmptyState } from './CommunityEmptyState';
import { useCommunityLayout } from './communityLayoutContext';
import { GenderBadge } from './communityPartnerUi';
import { buildWhatsAppShareText } from './communityPartnerLifecycle';
import { whatsappShareUrl } from './communityPartnerUi';

function CompatibilityChecks({ checks = [] }) {
  if (!checks.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5 mt-2">
      {checks.map((c) => (
        <li
          key={c.key}
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
            c.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-muted text-muted-foreground'
          }`}
        >
          {c.label}{c.ok ? ' ✓' : ''}
        </li>
      ))}
    </ul>
  );
}

export function CommunityMatchScreen() {
  const navigate = useNavigate();
  const { online, groupName } = useCommunityLayout();
  const [suggestions, setSuggestions] = useState([]);
  const [meta, setMeta] = useState({ total: 0, networkMatchCount: 0, ownCandidateCount: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedPair, setSelectedPair] = useState(null);
  const [compare, setCompare] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [orgRole, setOrgRole] = useState('STAFF');

  const load = () => {
    setLoading(true);
    setLoadError(false);
    listSuggestedMatches({ limit: 30 })
      .then((data) => {
        setSuggestions(data.items || []);
        setMeta({
          total: data.total ?? 0,
          networkMatchCount: data.networkMatchCount ?? 0,
          ownCandidateCount: data.ownCandidateCount ?? 0,
        });
        setOrgRole(data.orgRole || 'STAFF');
      })
      .catch(() => {
        setLoadError(true);
        toast.error('Failed to load suggested matches');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCompare = async (item) => {
    setSelectedPair(item);
    setComparing(true);
    try {
      const data = await compareProfiles(item.candidate.profileId, item.match.profileId);
      setCompare(data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load match details');
      setCompare(null);
    } finally {
      setComparing(false);
    }
  };

  const requestIntroduction = async () => {
    if (!selectedPair) return;
    if (orgRole !== 'ADMIN') {
      toast.error('Only community admins can request introductions');
      return;
    }
    setCreating(true);
    try {
      await createIntro({
        profileAId: selectedPair.candidate.profileId,
        profileBId: selectedPair.match.profileId,
      });
      toast.success('Introduction requested — families approve in Wani Connect');
      setSelectedPair(null);
      setCompare(null);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to request introduction');
    } finally {
      setCreating(false);
    }
  };

  const shareMatchOnWhatsApp = async (item) => {
    try {
      const linkData = await getProfileShareLink(item.match.profileId);
      const path = `${window.location.origin}${linkData.path || `/community/profile/${item.match.profileId}`}`;
      const text = buildWhatsAppShareText({
        type: 'match',
        communityName: groupName,
        candidateName: item.candidate.fullName,
        matchName: item.match.fullName,
        score: item.compatibility?.score,
        link: path,
      });
      window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Could not share match');
    }
  };

  return (
    <div className="w-full space-y-4 text-foreground pb-8">
      <header>
        <h1 className="text-xl font-bold inline-flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          Suggested matches
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Potential matches from the Wani Connect network for your community&apos;s profiles.
          {meta.networkMatchCount > 0 && (
            <> We found {meta.total} suggestion{meta.total === 1 ? '' : 's'} across the network.</>
          )}
        </p>
      </header>

      {loading ? (
        <CommunityMatchGridSkeleton count={6} />
      ) : loadError ? (
        <CommunityEmptyState
          icon={Heart}
          title="Could not load matches"
          description={online ? 'Tap retry to reload.' : 'You appear to be offline.'}
          actionLabel="Retry"
          onAction={load}
          offline={!online}
        />
      ) : suggestions.length === 0 ? (
        <CommunityEmptyState
          icon={Heart}
          title="No suggested matches yet"
          description="Add more complete profiles or expand preferences to discover matches across the Wani Connect network."
          actionLabel="View profiles"
          onAction={() => navigate('/community/profiles?bucket=active')}
        />
      ) : (
        <div className="grid gap-3">
          {suggestions.map((item) => (
            <article
              key={`${item.candidate.profileId}-${item.match.profileId}`}
              className="rounded-2xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-primary tabular-nums">
                  {item.compatibility?.score ?? 0}% compatibility
                </span>
                {item.crossCommunity && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary inline-flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    Cross-community
                  </span>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border p-3">
                  <p className="text-[10px] uppercase text-muted-foreground mb-1">Your candidate</p>
                  <p className="font-semibold flex items-center gap-2">
                    {item.candidate.fullName || '—'}
                    <GenderBadge gender={item.candidate.gender} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[item.candidate.age && `${item.candidate.age} yrs`, item.candidate.currentCity, item.candidate.occupation].filter(Boolean).join(' · ')}
                  </p>
                  {item.candidate.originManager?.groupName && (
                    <p className="text-[10px] text-primary mt-1">Profile by {item.candidate.originManager.groupName}</p>
                  )}
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-[10px] uppercase text-muted-foreground mb-1">Potential match</p>
                  <p className="font-semibold flex items-center gap-2">
                    {item.match.fullName || '—'}
                    <GenderBadge gender={item.match.gender} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[item.match.age && `${item.match.age} yrs`, item.match.currentCity, item.match.occupation].filter(Boolean).join(' · ')}
                  </p>
                  {item.match.originManager?.groupName && (
                    <p className="text-[10px] text-primary mt-1">Profile by {item.match.originManager.groupName}</p>
                  )}
                </div>
              </div>
              <CompatibilityChecks checks={item.compatibility?.checks} />
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => openCompare(item)}
                  className="h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  View match
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/community/profile/${item.match.profileId}`)}
                  className="h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => shareMatchOnWhatsApp(item)}
                  className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedPair && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40" role="presentation">
          <div className="bg-card rounded-2xl border w-full max-w-lg max-h-[85vh] overflow-y-auto p-5 shadow-xl" role="dialog">
            <h2 className="text-base font-bold mb-1">Suggested introduction</h2>
            <p className="text-xs text-muted-foreground mb-4">
              Contact stays private until both sides approve on Wani Connect.
            </p>
            {comparing ? (
              <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : compare ? (
              <>
                <p className="text-2xl font-bold text-primary tabular-nums mb-2">
                  {compare.compatibility?.score ?? selectedPair.compatibility?.score ?? 0}%
                </p>
                <CompatibilityChecks checks={compare.compatibility?.checks || selectedPair.compatibility?.checks} />
                {compare.signals?.crossCommunity && (
                  <p className="text-xs text-muted-foreground mt-3">
                    Match spans communities — attribution remains with each partner.
                  </p>
                )}
                <div className="flex gap-2 mt-4">
                  <button
                    type="button"
                    disabled={creating || orgRole !== 'ADMIN'}
                    onClick={requestIntroduction}
                    className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50"
                  >
                    {creating ? 'Requesting…' : 'Request introduction'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelectedPair(null); setCompare(null); }}
                    className="h-10 px-4 rounded-xl border text-sm font-semibold"
                  >
                    Close
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
