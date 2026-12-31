import { useId } from 'react';

/** Instagram-style multi-stop gradient (shared by sparkles + tab label). */
export const DISCOVER_IG_GRADIENT_SVG = {
  x1: '4',
  y1: '28',
  x2: '28',
  y2: '4',
  stops: [
    { offset: '0%', color: '#FCAF45' },
    { offset: '18%', color: '#F56040' },
    { offset: '38%', color: '#E1306C' },
    { offset: '58%', color: '#C13584' },
    { offset: '78%', color: '#833AB4' },
    { offset: '100%', color: '#405DE6' },
  ],
};

export const DISCOVER_IG_LABEL_CLASS =
  'bg-[linear-gradient(90deg,#FCAF45_0%,#F56040_18%,#E1306C_38%,#C13584_58%,#833AB4_78%,#405DE6_100%)] bg-clip-text text-transparent';

const SIZES = {
  tab: 'w-8 h-8',
  sidebar: 'w-5 h-5',
};

/** Four-point sparkle with pinched concave sides. */
function Sparkle({ cx, cy, size, gradientId = null, fill = null }) {
  const h = size;
  const w = size * 0.88;
  const d = [
    `M ${cx} ${cy - h}`,
    `C ${cx + w * 0.12} ${cy - h * 0.28}, ${cx + w * 0.38} ${cy - h * 0.12}, ${cx + w} ${cy}`,
    `C ${cx + w * 0.38} ${cy + h * 0.12}, ${cx + w * 0.12} ${cy + h * 0.28}, ${cx} ${cy + h}`,
    `C ${cx - w * 0.12} ${cy + h * 0.28}, ${cx - w * 0.38} ${cy + h * 0.12}, ${cx - w} ${cy}`,
    `C ${cx - w * 0.38} ${cy - h * 0.12}, ${cx - w * 0.12} ${cy - h * 0.28}, ${cx} ${cy - h}`,
    'Z',
  ].join(' ');

  return <path d={d} fill={gradientId ? `url(#${gradientId})` : fill} />;
}

/** Borderless triple-sparkle Discover mark — gradient when active, muted outline when idle. */
export function DiscoverTabIcon({
  active = false,
  variant = 'tab',
  className = '',
  ...props
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `discover-ig-${uid}`;
  const dim = SIZES[variant] || SIZES.tab;
  const { x1, y1, x2, y2, stops } = DISCOVER_IG_GRADIENT_SVG;
  const idleFill = 'currentColor';

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dim} shrink-0 transition-colors duration-200 ${
        active ? 'text-transparent' : 'text-[#8E8E93] dark:text-[#8E8E93]'
      } ${className}`}
      aria-hidden="true"
      {...props}
    >
      {active ? (
        <defs>
          <linearGradient id={gradId} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">
            {stops.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
        </defs>
      ) : null}
      <Sparkle cx={21} cy={9.5} size={9.6} gradientId={active ? gradId : null} fill={active ? undefined : idleFill} />
      <Sparkle cx={10.5} cy={23} size={7} gradientId={active ? gradId : null} fill={active ? undefined : idleFill} />
      <Sparkle cx={6} cy={13.5} size={4.6} gradientId={active ? gradId : null} fill={active ? undefined : idleFill} />
    </svg>
  );
}
