import { CheckCircle2, Mars, Venus } from 'lucide-react';

export const BRAND = 'var(--brand)';

export function StatCard({ icon: Icon, label, value, color, sub, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm text-left w-full ${
        onClick ? 'hover:border-primary/40 hover:bg-primary/5 transition-colors cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}18`, color }}
        >
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground font-medium truncate">{label}</p>
          <p className="text-2xl font-bold mt-0.5 text-foreground tabular-nums">{value ?? '—'}</p>
          {sub ? <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p> : null}
        </div>
      </div>
    </Tag>
  );
}

export function CompletionBar({ percent }) {
  const p = Math.min(100, Math.max(0, percent ?? 0));
  const color = p < 40 ? 'hsl(var(--destructive))' : p < 80 ? 'hsl(var(--chart-4))' : 'hsl(var(--chart-2))';
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${p}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-medium tabular-nums w-9 text-right" style={{ color }}>
        {Math.round(p)}%
      </span>
    </div>
  );
}

export function GenderBadge({ gender }) {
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

export function CommunityTag({ community }) {
  if (!community) return null;
  return (
    <span className="inline-block px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium border border-primary/20 truncate max-w-[140px]">
      {community}
    </span>
  );
}

export function ProfileCompleteIcon({ completion }) {
  if ((completion ?? 0) < 80) return null;
  return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" title="Complete profile" />;
}

export function formatPartnerDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function referralJoinUrl(slug) {
  if (!slug) return '';
  return `${window.location.origin}/join/${slug}`;
}

export function whatsappShareUrl(text, phone) {
  const encoded = encodeURIComponent(text);
  if (phone) {
    const digits = String(phone).replace(/\D/g, '');
    const withCc = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${withCc}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function downloadCsv(filename, rows) {
  const escape = (v) => {
    const s = v == null ? '' : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const PROFILE_BUCKET_PARAMS = {
  pending: { completionFilter: 'incomplete' },
  incomplete: { completionFilter: 'incomplete' },
  active: { crmStatus: 'READY_TO_MATCH' },
  matched: { crmStatus: 'CLOSED' },
};

export const PROFILE_BUCKET_LABELS = {
  pending: 'Pending action',
  incomplete: 'Incomplete',
  active: 'Active',
  matched: 'Matched',
};

export { Mars, Venus };
