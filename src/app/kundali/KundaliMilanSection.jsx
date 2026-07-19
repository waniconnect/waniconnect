import { Sparkles } from 'lucide-react';

const SCORE_COLOR = (obtained, maximum) => {
  const pct = maximum > 0 ? (obtained / maximum) * 100 : 0;
  if (pct >= 72) return { text: 'text-[#16A34A]', bg: 'bg-[#DCFCE7]', label: 'Excellent' };
  if (pct >= 50) return { text: 'text-[#CA8A04]', bg: 'bg-[#FEF9C3]', label: 'Good' };
  return { text: 'text-[#DC2626]', bg: 'bg-[#FEE2E2]', label: 'Low' };
};

function PersonCard({ label, data }) {
  return (
    <div className='rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5'>
      <p className='text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-widest mb-1.5'>{label}</p>
      <p className='text-sm font-semibold text-[#1A1A1A] leading-tight'>{data?.firstName || '--'}</p>
      <p className='text-xs text-[#6B7280] mt-1'>
        {data?.dateOfBirth ? new Date(data.dateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '--'}
        {data?.timeOfBirth ? ` · ${data.timeOfBirth}` : ''}
      </p>
      {data?.placeOfBirth && (
        <p className='text-xs text-[#9CA3AF] mt-0.5 truncate'>{data.placeOfBirth}</p>
      )}
    </div>
  );
}

function MangalCard({ title, data }) {
  if (!data) {
    return (
      <div className='rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5'>
        <p className='text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-widest mb-1.5'>{title}</p>
        <p className='text-xs text-[#9CA3AF]'>Data not available</p>
      </div>
    );
  }

  const doshaPresent = data.hasMangalDosha;
  const typeLabel = { NONE: 'None', ANSHIK: 'Anshik (Partial)', PURNA: 'Purna (Full)' }[data.mangalDoshaType] ?? data.mangalDoshaType;

  return (
    <div className={`rounded-xl border p-3.5 ${doshaPresent ? 'border-[#FECACA] bg-[#FFF5F5]' : 'border-[#E5E7EB] bg-[#F8F9FB]'}`}>
      <div className='flex items-center justify-between mb-2'>
        <p className='text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-widest'>{title}</p>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${doshaPresent ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#DCFCE7] text-[#16A34A]'}`}>
          {doshaPresent ? 'PRESENT' : 'ABSENT'}
        </span>
      </div>
      <div className='space-y-1'>
        <div className='flex justify-between text-xs'>
          <span className='text-[#6B7280]'>Type</span>
          <span className='font-medium text-[#1A1A1A]'>{typeLabel}</span>
        </div>
        {doshaPresent && (
          <div className='flex justify-between text-xs'>
            <span className='text-[#6B7280]'>Exception</span>
            <span className={`font-medium ${data.hasException ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
              {data.hasException ? 'Cancelled' : 'No exception'}
            </span>
          </div>
        )}
        {Array.isArray(data.housesTriggered) && data.housesTriggered.length > 0 && (
          <div className='flex justify-between text-xs'>
            <span className='text-[#6B7280]'>Houses</span>
            <span className='font-medium text-[#1A1A1A]'>{data.housesTriggered.join(', ')}</span>
          </div>
        )}
        {data.description && (
          <p className='text-[10px] text-[#9CA3AF] pt-1 leading-relaxed'>{data.description}</p>
        )}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className='space-y-3 animate-pulse'>
      <div className='grid grid-cols-2 gap-3'>
        <div className='h-20 rounded-xl bg-[#F3F4F6]' />
        <div className='h-20 rounded-xl bg-[#F3F4F6]' />
      </div>
      <div className='h-52 rounded-xl bg-[#F3F4F6]' />
      <div className='h-14 rounded-xl bg-[#F3F4F6]' />
      <div className='grid grid-cols-2 gap-3'>
        <div className='h-24 rounded-xl bg-[#F3F4F6]' />
        <div className='h-24 rounded-xl bg-[#F3F4F6]' />
      </div>
    </div>
  );
}

export function KundaliMilanSection({ kundali, loading, error, embedded = false }) {
  const scoreColor = kundali?.total ? SCORE_COLOR(kundali.total.obtained, kundali.total.maximum) : null;

  const body = (
    <>
      {loading && <LoadingSkeleton />}

      {!loading && error && (
        <div className='rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3'>
          <p className='text-xs font-medium text-[#DC2626]'>{error}</p>
        </div>
      )}

      {!loading && !error && !kundali && (
        <p className='text-xs text-[#9CA3AF] text-center py-4'>Kundali Milan data is not available yet.</p>
      )}

      {!loading && !error && kundali && (
        <div className='space-y-4'>
          {/* Person cards */}
          <div className='grid grid-cols-2 gap-3'>
            <PersonCard label='Boy' data={kundali.boy} />
            <PersonCard label='Girl' data={kundali.girl} />
          </div>

          {/* Guna Milan Table */}
          <div className='overflow-x-auto rounded-xl border border-[#E5E7EB]'>
            <table className='w-full min-w-[600px] text-xs'>
              <thead>
                <tr className='bg-[#F8F9FB] border-b border-[#E5E7EB]'>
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
                    className={`border-b border-[#E5E7EB] last:border-0 ${idx % 2 === 1 ? 'bg-[#F8F9FB]' : 'bg-white'}`}
                  >
                    <td className='px-3 py-2.5 text-[#9CA3AF]'>{row.id}</td>
                    <td className='px-3 py-2.5 font-semibold text-[#1A1A1A]'>{row.guna}</td>
                    <td className='px-3 py-2.5 text-[#4B5563]'>{row.girl}</td>
                    <td className='px-3 py-2.5 text-[#4B5563]'>{row.boy}</td>
                    <td className='px-3 py-2.5 text-center font-semibold text-[#6C5CE7]'>{row.obtainedPoint}</td>
                    <td className='px-3 py-2.5 text-center text-[#9CA3AF]'>{row.maximumPoint}</td>
                    <td className='px-3 py-2.5 text-[#6B7280]'>{row.areaOfLife}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total Score */}
          {kundali.total && scoreColor && (
            <div className={`rounded-xl border px-4 py-3 flex items-center justify-between ${scoreColor.bg} border-transparent`}>
              <div>
                <p className='text-xs font-semibold text-[#1A1A1A]'>Total Guna Milan Score</p>
                {kundali.metadata?.scorePercent != null && (
                  <p className={`text-[10px] font-medium mt-0.5 ${scoreColor.text}`}>{kundali.metadata.scorePercent.toFixed(1)}% compatibility</p>
                )}
              </div>
              <p className={`text-2xl font-bold tabular-nums ${scoreColor.text}`}>
                {kundali.total.obtained}
                <span className='text-base font-semibold text-[#9CA3AF]'> / {kundali.total.maximum}</span>
              </p>
            </div>
          )}

          {/* Mangal Dosha */}
          <div className='grid grid-cols-2 gap-3'>
            <MangalCard title='Boy · Mangal Dosha' data={kundali.mangalDosha?.boy} />
            <MangalCard title='Girl · Mangal Dosha' data={kundali.mangalDosha?.girl} />
          </div>

          {/* Metadata */}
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
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div>{body}</div>;
  }

  return (
    <div className='bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
      <div className='flex items-center justify-between mb-4'>
        <div className='flex items-center gap-2'>
          <Sparkles className='w-4 h-4 text-[#6C5CE7]' />
          <h3 className='text-sm font-semibold text-[#1A1A1A]'>Kundali Milan</h3>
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
