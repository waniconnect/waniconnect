/**
 * Shared chip styles for Profile View (Phase 3 — one chip system).
 */
const CHIP_BASE =
  'inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium border transition-colors';

const CHIP_VARIANTS = {
  brand: 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border-[#E8D5A340] dark:border-border',
  soft: 'bg-[#FDF8F3] dark:bg-muted text-[#4A0D1C] dark:text-foreground border-[#E8D5A340] dark:border-border',
  muted: 'bg-[#F7EFE6] dark:bg-elevated text-[#4A0D1C] dark:text-foreground border-[#E8DDD4] dark:border-border',
  success: 'bg-[#22C55E] text-white border-transparent',
};

export function ProfileChip({
  children,
  icon: Icon = null,
  variant = 'brand',
  as: Comp = 'span',
  className = '',
  ...rest
}) {
  const styles = CHIP_VARIANTS[variant] || CHIP_VARIANTS.brand;
  return (
    <Comp className={`${CHIP_BASE} ${styles} ${className}`} {...rest}>
      {Icon ? <Icon className="w-4 h-4 flex-shrink-0 opacity-90" aria-hidden="true" /> : null}
      <span className="min-w-0">{children}</span>
    </Comp>
  );
}

export function ProfileChipRow({ children, className = '' }) {
  return <div className={`flex flex-wrap gap-2 ${className}`}>{children}</div>;
}
