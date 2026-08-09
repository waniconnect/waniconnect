import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Sparkles } from 'lucide-react';
import { ProfileKundaliCompactGrid } from '../profile/ProfileKundaliCompactGrid';
import { profileValueLabel } from '../profile/profileValueLabel';

const SCORE_COLOR = (obtained, maximum, t) => {
  const pct = maximum > 0 ? (obtained / maximum) * 100 : 0;
  if (pct >= 72) {
    return {
      text: 'text-[#16A34A] dark:text-emerald-300',
      bg: 'bg-[#DCFCE7] dark:bg-emerald-950/50',
      label: profileValueLabel(t, 'scoreBand', 'Excellent') || 'Excellent',
    };
  }
  if (pct >= 50) {
    return {
      text: 'text-[#CA8A04] dark:text-amber-300',
      bg: 'bg-[#FEF9C3] dark:bg-amber-950/45',
      label: profileValueLabel(t, 'scoreBand', 'Good') || 'Good',
    };
  }
  return {
    text: 'text-[#DC2626] dark:text-red-300',
    bg: 'bg-[#FEE2E2] dark:bg-red-950/45',
    label: profileValueLabel(t, 'scoreBand', 'Low') || 'Low',
  };
};

function PersonCard({ label, data }) {
  return (
    <div className='rounded-xl border border-[#E8DDD4] dark:border-border bg-[#F7EFE6] dark:bg-muted p-3.5'>
      <p className='text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-widest mb-1.5'>{label}</p>
      <p className='text-sm font-semibold text-[#1A1A1A] dark:text-foreground leading-tight'>{data?.firstName || '--'}</p>
      <p className='text-xs text-[#6B7280] dark:text-muted-foreground mt-1'>
        {data?.dateOfBirth ? new Date(data.dateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '--'}
        {data?.timeOfBirth ? ` · ${data.timeOfBirth}` : ''}
      </p>
      {data?.placeOfBirth && (
        <p className='text-xs text-[#9CA3AF] dark:text-muted-foreground mt-0.5 truncate'>{data.placeOfBirth}</p>
      )}
    </div>
  );
}

function MangalCard({ title, data }) {
  if (!data) {
    return (
      <div className='rounded-xl border border-[#E8DDD4] dark:border-border bg-[#F7EFE6] dark:bg-muted p-3.5'>
        <p className='text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-widest mb-1.5'>{title}</p>
        <p className='text-xs text-[#9CA3AF] dark:text-muted-foreground'>Data not available</p>
      </div>
    );
  }

  const doshaPresent = data.hasMangalDosha;
  const typeLabel = { NONE: 'None', ANSHIK: 'Anshik (Partial)', PURNA: 'Purna (Full)' }[data.mangalDoshaType] ?? data.mangalDoshaType;

  return (
    <div
      className={`rounded-xl border p-3.5 ${
        doshaPresent
          ? 'border-[#FECACA] dark:border-red-900/60 bg-[#FFF5F5] dark:bg-red-950/35'
          : 'border-[#E8DDD4] dark:border-border bg-[#F7EFE6] dark:bg-muted'
      }`}
    >
      <div className='flex items-center justify-between mb-2'>
        <p className='text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-widest'>{title}</p>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            doshaPresent
              ? 'bg-[#FEE2E2] text-[#DC2626] dark:bg-red-900/50 dark:text-red-200'
              : 'bg-[#DCFCE7] text-[#16A34A] dark:bg-emerald-900/45 dark:text-emerald-200'
          }`}
        >
          {doshaPresent ? 'PRESENT' : 'ABSENT'}
        </span>
      </div>
      <div className='space-y-1'>
        <div className='flex justify-between text-xs'>
          <span className='text-[#6B7280] dark:text-muted-foreground'>Type</span>
          <span className='font-medium text-[#1A1A1A] dark:text-foreground'>{typeLabel}</span>
        </div>
        {doshaPresent && (
          <div className='flex justify-between text-xs'>
            <span className='text-[#6B7280] dark:text-muted-foreground'>Exception</span>
            <span className={`font-medium ${data.hasException ? 'text-[#16A34A] dark:text-emerald-300' : 'text-[#DC2626] dark:text-red-300'}`}>
              {data.hasException ? 'Cancelled' : 'No exception'}
            </span>
          </div>
        )}
        {Array.isArray(data.housesTriggered) && data.housesTriggered.length > 0 && (
          <div className='flex justify-between text-xs'>
            <span className='text-[#6B7280] dark:text-muted-foreground'>Houses</span>
            <span className='font-medium text-[#1A1A1A] dark:text-foreground'>{data.housesTriggered.join(', ')}</span>
          </div>
        )}
        {data.description && (
          <p className='text-[10px] text-[#9CA3AF] dark:text-muted-foreground pt-1 leading-relaxed'>{data.description}</p>
        )}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className='space-y-3 animate-pulse'>
      <div className='grid grid-cols-2 gap-3'>
        <div className='h-20 rounded-xl bg-[#F7EFE6] dark:bg-muted' />
        <div className='h-20 rounded-xl bg-[#F7EFE6] dark:bg-muted' />
      </div>
      <div className='h-52 rounded-xl bg-[#F7EFE6] dark:bg-muted' />
      <div className='h-14 rounded-xl bg-[#F7EFE6] dark:bg-muted' />
      <div className='grid grid-cols-2 gap-3'>
        <div className='h-24 rounded-xl bg-[#F7EFE6] dark:bg-muted' />
        <div className='h-24 rounded-xl bg-[#F7EFE6] dark:bg-muted' />
      </div>
    </div>
  );
}

export function KundaliMilanSection({
  kundali,
  loading,
  error,
  embedded = false,
  compactTableDefault = false,
  onOpenBirthChart,
}) {
  const { t } = useTranslation();
  const scoreColor = kundali?.total ? SCORE_COLOR(kundali.total.obtained, kundali.total.maximum, t) : null;
  const [tableOpen, setTableOpen] = useState(!compactTableDefault);

  const body = (
    <>
      {loading && <LoadingSkeleton />}

      {!loading && error && (
        <div className='rounded-xl bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900/50 px-4 py-3'>
          <p className='text-xs font-medium text-[#DC2626] dark:text-red-300'>{error}</p>
        </div>
      )}

      {!loading && !error && !kundali && (
        <p className='text-xs text-[#9CA3AF] text-center py-4'>Kundali Milan data is not available yet.</p>
      )}

      {!loading && !error && kundali && (
        <div className='space-y-4'>
          {kundali.total && scoreColor ? (
            <div className={`rounded-2xl border px-4 py-4 flex flex-col items-center text-center gap-1 ${scoreColor.bg} border-transparent`}>
              <p className='text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] dark:text-muted-foreground'>Guna Milan score</p>
              <p className={`text-3xl font-bold tabular-nums ${scoreColor.text}`}>
                {kundali.total.obtained}
                <span className='text-lg font-semibold text-[#9CA3AF] dark:text-muted-foreground'> / {kundali.total.maximum}</span>
              </p>
              {kundali.metadata?.scorePercent != null ? (
                <p className={`text-xs font-medium ${scoreColor.text}`}>
                  {kundali.metadata.scorePercent.toFixed(1)}% · {scoreColor.label}
                </p>
              ) : null}
            </div>
          ) : null}

          <ProfileKundaliCompactGrid kundali={kundali} />

          {onOpenBirthChart ? (
            <button
              type="button"
              onClick={onOpenBirthChart}
              className="w-full min-h-[40px] rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-4 py-2.5 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#6B142812] transition-colors"
            >
              View birth chart details →
            </button>
          ) : null}

          {/* Person cards */}
          <div className='grid grid-cols-2 gap-3'>
            <PersonCard label='Boy' data={kundali.boy} />
            <PersonCard label='Girl' data={kundali.girl} />
          </div>

          <button
            type="button"
            onClick={() => setTableOpen((v) => !v)}
            className="w-full min-h-[40px] flex items-center justify-between gap-2 rounded-xl border border-[#E8DDD4] dark:border-border bg-[#F7EFE6] dark:bg-muted px-4 py-2.5 text-sm font-semibold text-[#374151] dark:text-muted-foreground"
            aria-expanded={tableOpen}
          >
            <span>{tableOpen ? 'Hide full guna breakdown' : 'Show full guna breakdown'}</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${tableOpen ? 'rotate-180' : ''}`} />
          </button>

          {tableOpen ? (
            <>
              <div className='overflow-x-auto rounded-xl border border-[#E8DDD4] dark:border-border'>
                <table className='w-full min-w-[600px] text-xs'>
                  <thead>
                    <tr className='bg-[#F7EFE6] dark:bg-muted border-b border-[#E8DDD4] dark:border-border'>
                      <th className='px-3 py-2.5 text-left font-semibold text-[#9CA3AF] w-8'>#</th>
                      <th className='px-3 py-2.5 text-left font-semibold text-[#9CA3AF]'>Guna</th>
                      <th className='px-3 py-2.5 text-left font-semibold text-[#9CA3AF]'>Girl</th>
                      <th className='px-3 py-2.5 text-left font-semibold text-[#9CA3AF]'>Boy</th>
                      <th className='px-3 py-2.5 text-center font-semibold text-[#9CA3AF]'>Obtained Point</th>
                      <th className='px-3 py-2.5 text-center font-semibold text-[#9CA3AF]'>Maximum Point</th>
                      <th className='px-3 py-2.5 text-left font-semibold text-[#9CA3AF]'>Area Of Life</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(kundali.gunaMilanRows || []).map((row, idx) => (
                      <tr
                        key={row.id}
                        className={`border-b border-[#E8DDD4] dark:border-border last:border-0 ${idx % 2 === 1 ? 'bg-[#F7EFE6] dark:bg-muted' : 'bg-[#FDF8F3] dark:bg-card'}`}
                      >
                        <td className='px-3 py-2.5 text-[#9CA3AF]'>{row.id}</td>
                        <td className='px-3 py-2.5 font-semibold text-foreground'>{row.guna}</td>
                        <td className='px-3 py-2.5 text-[#4B5563] dark:text-muted-foreground'>{row.girl}</td>
                        <td className='px-3 py-2.5 text-[#4B5563] dark:text-muted-foreground'>{row.boy}</td>
                        <td className='px-3 py-2.5 text-center font-semibold text-[#6B1428] dark:text-[#E8D5A3]'>{row.obtainedPoint}</td>
                        <td className='px-3 py-2.5 text-center text-[#9CA3AF]'>{row.maximumPoint}</td>
                        <td className='px-3 py-2.5 text-muted-foreground'>{row.areaOfLife}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <MangalCard title='Boy · Mangal Dosha' data={kundali.mangalDosha?.boy} />
                <MangalCard title='Girl · Mangal Dosha' data={kundali.mangalDosha?.girl} />
              </div>

              {kundali.metadata && (
                <div className='flex items-center justify-between pt-1'>
                  <p className='text-[10px] text-[#9CA3AF]'>
                    Computed on {kundali.metadata.computedAt
                      ? new Date(kundali.metadata.computedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : '--'}
                  </p>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${kundali.metadata.fromCache ? 'bg-[#EDE9FE] text-[#6C5CE7]' : 'bg-[#DCFCE7] text-[#16A34A]'}`}>
                    {kundali.metadata.fromCache ? 'Cached' : 'Fresh'}
                  </span>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div>{body}</div>;
  }

  return (
    <div className='bg-[#FDF8F3] dark:bg-card border border-[#E8DDD4] dark:border-border rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
      <div className='flex items-center justify-between mb-4'>
        <div className='flex items-center gap-2'>
          <Sparkles className='w-4 h-4 text-[#6C5CE7]' />
          <h3 className='text-sm font-semibold text-[#1A1A1A] dark:text-foreground'>Kundali Milan</h3>
        </div>
        {kundali?.total && scoreColor && (
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${scoreColor.bg} ${scoreColor.text}`}>
            {kundali.total.obtained}/{kundali.total.maximum} · {scoreColor.label}
          </span>
        )}
      </div>
      {body}
    </div>
  );
}
