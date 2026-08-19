import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  GitCompare,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  listReadyToMatch,
  compareProfiles,
  createIntro,
} from '../../services/communityService';
import { formatMoney } from '../../config/constants';
import { CommunityMatchGridSkeleton } from './CommunitySkeletons';
import { CommunityEmptyState } from './CommunityEmptyState';
import { CommunityMobileStickyBar } from './CommunityMobileStickyBar';
import { useCommunityLayout } from './communityLayoutContext';

function FieldRow({ label, a, b }) {
  const same = a != null && b != null && String(a) === String(b);
  return (
    <div className="grid grid-cols-3 gap-2 py-2 border-b border-border text-sm">
      <p className="text-xs text-muted-foreground self-center">{label}</p>
      <p className={`font-medium ${same ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>{a ?? '—'}</p>
      <p className={`font-medium ${same ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>{b ?? '—'}</p>
    </div>
  );
}

export function CommunityMatchScreen() {
  const { online } = useCommunityLayout();
  const [ready, setReady] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState([]);
  const [compare, setCompare] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [note, setNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [orgRole, setOrgRole] = useState('STAFF');
  const [genderFilter, setGenderFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    listReadyToMatch({ limit: 60 })
      .then((data) => {
        setReady(data.items || []);
        setOrgRole(data.orgRole || 'STAFF');
      })
      .catch(() => {
        setLoadError(true);
        toast.error('Failed to load ready profiles');
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (genderFilter === 'all') return ready;
    return ready.filter((p) => p.gender === genderFilter);
  }, [ready, genderFilter]);

  const toggleSelect = (profileId) => {
    setSelected((prev) => {
      if (prev.includes(profileId)) return prev.filter((id) => id !== profileId);
      if (prev.length >= 2) return [prev[1], profileId];
      return [...prev, profileId];
    });
    setCompare(null);
  };

  const runCompare = async () => {
    if (selected.length !== 2) {
      toast.error('Select exactly two profiles');
      return;
    }
    setComparing(true);
    try {
      const data = await compareProfiles(selected[0], selected[1]);
      setCompare(data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Compare failed');
    } finally {
      setComparing(false);
    }
  };

  const suggestIntro = async () => {
    if (!compare?.canCreateIntro) {
      toast.error('Only community admins can create intros');
      return;
    }
    setCreating(true);
    try {
      await createIntro({
        profileAId: compare.a.profileId,
        profileBId: compare.b.profileId,
        note: note.trim() || undefined,
      });
      toast.success('Intro proposed — candidates will approve in Settings');
      setNote('');
      setSelected([]);
      setCompare(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create intro');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="w-full space-y-4 text-foreground">
        <div className="flex flex-wrap gap-2 items-center">
          {['all', 'Male', 'Female'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                genderFilter === g ? 'bg-primary text-primary-foreground' : 'border border-border'
              }`}
            >
              {g === 'all' ? 'All' : g}
            </button>
          ))}
          <span className="text-xs text-muted-foreground ml-auto">{selected.length}/2 selected</span>
          <button
            type="button"
            disabled={selected.length !== 2 || comparing}
            onClick={runCompare}
            className="hidden lg:inline-flex h-9 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold items-center gap-1.5 disabled:opacity-50"
          >
            {comparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
            Compare
          </button>
        </div>

        {loading ? (
          <CommunityMatchGridSkeleton count={6} />
        ) : loadError ? (
          <CommunityEmptyState
            title="Could not load profiles"
            description={online ? 'Tap retry to reload ready-to-match referrals.' : 'You appear to be offline.'}
            actionLabel="Retry"
            onAction={() => {
              setLoading(true);
              setLoadError(false);
              listReadyToMatch({ limit: 60 })
                .then((data) => {
                  setReady(data.items || []);
                  setOrgRole(data.orgRole || 'STAFF');
                })
                .catch(() => {
                  setLoadError(true);
                  toast.error('Failed to load ready profiles');
                })
                .finally(() => setLoading(false));
            }}
            offline={!online}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((p) => {
              const active = selected.includes(p.profileId);
              return (
                <button
                  key={p.profileId}
                  type="button"
                  onClick={() => toggleSelect(p.profileId)}
                  className={`text-left rounded-2xl border p-4 min-h-[112px] transition-colors ${
                    active
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{p.fullName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {p.age ? `${p.age} yrs` : '—'} · {p.gender || '—'} · {p.currentCity || '—'}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-primary">
                      {Math.round(p.completion || 0)}%
                    </span>
                  </div>
                  <p className="text-[11px] mt-2 text-muted-foreground">
                    {p.originManager?.groupName || '—'} · {p.crmStatus || '—'}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1 truncate">
                    {p.occupation || '—'} · {p.community || '—'}
                  </p>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="col-span-full text-center text-muted-foreground py-10">
                No suggested matches yet. Add more complete profiles or expand preferences to discover matches across the Wani Connect network.
              </p>
            )}
          </div>
        )}

        {compare && (
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-primary" />
              <h2 className="font-semibold">Side-by-side compare</h2>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground mb-1">
              <span>Field</span>
              <span>{compare.a.fullName}</span>
              <span>{compare.b.fullName}</span>
            </div>
            <FieldRow label="Age" a={compare.a.age} b={compare.b.age} />
            <FieldRow label="Gender" a={compare.a.gender} b={compare.b.gender} />
            <FieldRow label="Community" a={compare.a.community} b={compare.b.community} />
            <FieldRow label="City" a={compare.a.currentCity} b={compare.b.currentCity} />
            <FieldRow label="Manglik" a={compare.a.manglik} b={compare.b.manglik} />
            <FieldRow label="Gotra" a={compare.a.gotra} b={compare.b.gotra} />
            <FieldRow label="Occupation" a={compare.a.occupation} b={compare.b.occupation} />
            <FieldRow label="Income" a={formatMoney(compare.a.annualIncome, compare.a.annualIncomeCurrency)} b={formatMoney(compare.b.annualIncome, compare.b.annualIncomeCurrency)} />
            <FieldRow label="Completion" a={`${compare.a.completion}%`} b={`${compare.b.completion}%`} />
            <FieldRow label="Brought by" a={compare.a.originManager?.groupName} b={compare.b.originManager?.groupName} />

            <div className="flex flex-wrap gap-2 mt-3 text-xs">
              {compare.signals?.oppositeGender && (
                <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">Opposite gender</span>
              )}
              {compare.signals?.sameCommunity && (
                <span className="px-2 py-1 rounded-lg bg-brand/10 text-brand dark:bg-brand-muted/20 dark:text-brand-muted">Same community</span>
              )}
              {compare.signals?.bothReady && (
                <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">Both ready</span>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Optional note for candidates"
                className="w-full rounded-xl border border-border bg-transparent px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={creating || orgRole !== 'ADMIN'}
                onClick={suggestIntro}
                className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50"
              >
                {creating ? 'Proposing…' : orgRole === 'ADMIN' ? 'Suggest intro' : 'Admin only: suggest intro'}
              </button>
            </div>
          </section>
        )}

      <CommunityMobileStickyBar>
        <span className="text-xs font-medium text-muted-foreground px-2 shrink-0">
          {selected.length}/2
        </span>
        <button
          type="button"
          disabled={selected.length !== 2 || comparing}
          onClick={runCompare}
          className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {comparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
          Compare selected
        </button>
      </CommunityMobileStickyBar>
    </div>
  );
}
