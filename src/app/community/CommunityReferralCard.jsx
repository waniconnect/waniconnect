import { Building2, CheckCircle2, Eye, MessageCircle } from 'lucide-react';

function GenderBadge({ gender }) {
  if (!gender) return null;
  const isMale = gender === 'Male';
  return (
    <span
      className={`inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold leading-none ${
        isMale
          ? 'bg-brand/10 text-brand dark:bg-brand-muted/20 dark:text-brand-muted'
          : 'bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300'
      }`}
    >
      {isMale ? 'M' : 'F'}
    </span>
  );
}

function CommunityTag({ community }) {
  if (!community) return null;
  return (
    <span className="inline-block px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium border border-primary/20 truncate max-w-[140px]">
      {community}
    </span>
  );
}

function CompletionBar({ percent }) {
  const p = Math.min(100, Math.max(0, percent ?? 0));
  const color = p < 40 ? 'hsl(var(--destructive))' : p < 80 ? 'hsl(var(--chart-4))' : 'hsl(var(--chart-2))';
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${p}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-medium tabular-nums w-9 text-right shrink-0" style={{ color }}>
        {Math.round(p)}%
      </span>
    </div>
  );
}

/**
 * Card-first referral row for mobile CRM lists.
 */
export function CommunityReferralCard({
  referral,
  groupName,
  onView,
  onNudge,
  formatDate,
}) {
  const completion = referral.profileCompletion ?? referral.completion ?? 0;
  const name = referral.fullName || referral.name || '—';

  return (
    <article className="p-4 space-y-3 active:bg-muted/30 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-semibold truncate">{name}</h3>
            <GenderBadge gender={referral.gender} />
            {completion >= 80 && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" title="Complete profile" />
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {referral.contactHidden
              ? 'Contact hidden (network)'
              : `${referral.phone || '—'} · ${referral.email || '—'}`}
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {referral.isOwnReferral ? (
            <button
              type="button"
              onClick={() => onNudge?.(referral)}
              className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 inline-flex items-center justify-center"
              aria-label={`Nudge ${name}`}
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          ) : (
            <span className="h-10 px-2.5 rounded-xl bg-muted/60 text-[10px] text-muted-foreground inline-flex items-center justify-center">
              Hidden
            </span>
          )}
          <button
            type="button"
            onClick={() => onView?.(referral)}
            className="h-10 px-3 rounded-xl bg-primary/10 text-primary text-xs font-semibold inline-flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" />
            View
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 text-primary font-medium">
          <Building2 className="w-3 h-3" />
          {referral.originManager?.groupName || (referral.isOwnReferral ? groupName : '—')}
        </span>
        {referral.maritalStatus ? <span>· {referral.maritalStatus}</span> : null}
        {referral.currentCity ? <span>· {referral.currentCity}</span> : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <CommunityTag community={referral.community} />
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
          {(referral.crmStatus || 'NEW').replace(/_/g, ' ')}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <CompletionBar percent={completion} />
        <span className="text-[11px] text-muted-foreground shrink-0">
          {formatDate?.(referral.createdAt || referral.signupDate) || '—'}
        </span>
      </div>
    </article>
  );
}
