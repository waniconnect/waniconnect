import { useTheme } from '../../context/ThemeContext';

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

/** Light-mode pastels + dark-mode deeper fills so score text stays readable. */
const GUNA_COLORS = [
  { ring: '#3B82F6', bg: '#EFF6FF', bgDark: '#1E3A5F', trackDark: '#334155' },
  { ring: '#F97316', bg: '#FFF7ED', bgDark: '#7C2D12', trackDark: '#44403C' },
  { ring: '#8B5CF6', bg: '#F5F3FF', bgDark: '#4C1D95', trackDark: '#3F3F46' },
  { ring: '#EC4899', bg: '#FDF2F8', bgDark: '#9D174D', trackDark: '#3F3F46' },
  { ring: '#6366F1', bg: '#EEF2FF', bgDark: '#312E81', trackDark: '#3F3F46' },
  { ring: '#EAB308', bg: '#FEFCE8', bgDark: '#854D0E', trackDark: '#44403C' },
  { ring: '#C084FC', bg: '#F3E8FF', bgDark: '#6B21A8', trackDark: '#3F3F46' },
  { ring: '#14B8A6', bg: '#F0FDFA', bgDark: '#115E59', trackDark: '#3F3F46' },
];

function GunaRing({ obtained, maximum, color, track }) {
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
        stroke={track}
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
  const { darkMode } = useTheme();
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
        const fill = darkMode ? colors.bgDark : colors.bg;
        const track = darkMode ? colors.trackDark : '#E8DDD4';

        return (
          <div
            key={row.id || row.guna}
            className="flex flex-col items-center text-center gap-1"
            title={subtitle ? `${row.guna} — ${subtitle}` : row.guna}
          >
            <div
              className="relative flex items-center justify-center"
              style={{ background: fill, borderRadius: '9999px' }}
            >
              <GunaRing obtained={obtained} maximum={maximum} color={colors.ring} track={track} />
              <span
                className={`absolute text-[10px] font-bold tabular-nums ${
                  darkMode ? 'text-white' : 'text-[#1A1A1A]'
                }`}
              >
                {obtained}/{maximum}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#4A0D1C] dark:text-foreground leading-tight px-0.5">{shortLabel}</p>
            {subtitle ? (
              <p className="text-[9px] text-[#9CA3AF] dark:text-muted-foreground leading-tight px-0.5 line-clamp-2">{subtitle}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
