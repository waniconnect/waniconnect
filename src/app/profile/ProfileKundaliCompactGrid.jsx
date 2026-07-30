const GUNA_SHORT_LABELS = {
  'Varna Koot': 'Varna',
  'Vasya Koot': 'Vasya',
  'Tara Koot': 'Tara',
  'Yoni Koot': 'Yoni',
  'Graha Maitri': 'Maitri',
  'Gana Koot': 'Gana',
  'Bhakoot Koot': 'Bhakoot',
  'Nadi Koot': 'Nadi',
};

const GUNA_COLORS = [
  { ring: '#3B82F6', bg: '#EFF6FF' },
  { ring: '#F97316', bg: '#FFF7ED' },
  { ring: '#8B5CF6', bg: '#F5F3FF' },
  { ring: '#EC4899', bg: '#FDF2F8' },
  { ring: '#6366F1', bg: '#EEF2FF' },
  { ring: '#EAB308', bg: '#FEFCE8' },
  { ring: '#A855F7', bg: '#FAF5FF' },
  { ring: '#14B8A6', bg: '#F0FDFA' },
];

function GunaRing({ obtained, maximum, color }) {
  const pct = maximum > 0 ? Math.min(100, (obtained / maximum) * 100) : 0;
  const size = 56;
  const stroke = 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <svg width={size} height={size} className="flex-shrink-0" aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#E8DDD4"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

/**
 * Compact Ashtakoot grid — summary at a glance before the full table.
 */
export function ProfileKundaliCompactGrid({ kundali }) {
  const rows = Array.isArray(kundali?.gunaMilanRows) ? kundali.gunaMilanRows : [];
  if (!rows.length) return null;

  return (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-4">
      {rows.map((row, idx) => {
        const colors = GUNA_COLORS[idx % GUNA_COLORS.length];
        const shortLabel = GUNA_SHORT_LABELS[row.guna] || String(row.guna || '').replace(/\s*Koot$/i, '') || row.guna;
        const subtitle = row.areaOfLife || null;
        const obtained = Number(row.obtainedPoint ?? 0);
        const maximum = Number(row.maximumPoint ?? 0);

        return (
          <div
            key={row.id || row.guna}
            className="flex flex-col items-center text-center gap-1"
            title={subtitle ? `${row.guna} — ${subtitle}` : row.guna}
          >
            <div className="relative flex items-center justify-center" style={{ background: colors.bg, borderRadius: '9999px' }}>
              <GunaRing obtained={obtained} maximum={maximum} color={colors.ring} />
              <span className="absolute text-[10px] font-bold text-[#1A1A1A] tabular-nums">
                {obtained}/{maximum}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#4A0D1C] dark:text-foreground leading-tight px-0.5">{shortLabel}</p>
            {subtitle ? (
              <p className="text-[9px] text-[#9CA3AF] leading-tight px-0.5 line-clamp-2">{subtitle}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
