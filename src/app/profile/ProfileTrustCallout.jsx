import { Info, HeartHandshake, Droplets, Shield } from 'lucide-react';

const VARIANTS = {
  info: {
    wrap: 'border-[#E8DDD4] dark:border-border bg-[#F7EFE6] dark:bg-muted',
    icon: 'text-muted-foreground',
    text: 'text-[#4B5563] dark:text-muted-foreground',
    Icon: Info,
  },
  cultural: {
    wrap: 'border-[#E8D5A360] dark:border-border bg-[#FDF8F3] dark:bg-muted',
    icon: 'text-[#6B1428] dark:text-[#E8D5A3]',
    text: 'text-[#7A5C20] dark:text-muted-foreground',
    Icon: HeartHandshake,
  },
  medical: {
    wrap: 'border-[#BFDBFE] dark:border-[#1e3a5f] bg-[#EFF6FF] dark:bg-[#172554]',
    icon: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    text: 'text-[#1E40AF] dark:text-[#BFDBFE]',
    Icon: Droplets,
  },
  privacy: {
    wrap: 'border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-card',
    icon: 'text-[#6B1428] dark:text-[#E8D5A3]',
    text: 'text-[#4B5563] dark:text-muted-foreground',
    Icon: Shield,
  },
};

/**
 * Plain-language trust callout — never replaces field values.
 */
export function ProfileTrustCallout({
  children,
  variant = 'info',
  title = null,
  className = '',
  flush = false,
}) {
  const styles = VARIANTS[variant] || VARIANTS.info;
  const Icon = styles.Icon;
  return (
    <div
      className={
        flush
          ? `py-3 flex gap-3 ${className}`
          : `rounded-xl border px-3.5 py-3 flex gap-3 ${styles.wrap} ${className}`
      }
    >
      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${styles.icon}`} aria-hidden="true" />
      <div className="min-w-0">
        {title ? (
          <p className={`text-sm font-semibold mb-0.5 ${styles.text}`}>{title}</p>
        ) : null}
        <p className={`text-sm leading-relaxed ${styles.text}`}>{children}</p>
      </div>
    </div>
  );
}
