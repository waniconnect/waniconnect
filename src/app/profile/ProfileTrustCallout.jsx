import { Info, HeartHandshake, Droplets, Shield } from 'lucide-react';

const VARIANTS = {
  info: {
    wrap: 'border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7EFE6] dark:bg-[#252a3f]',
    icon: 'text-[#6B7280] dark:text-[#9CA3AF]',
    text: 'text-[#4B5563] dark:text-[#9CA3AF]',
    Icon: Info,
  },
  cultural: {
    wrap: 'border-[#E8D5A360] dark:border-[#3d4460] bg-[#FDF8F3] dark:bg-[#252a3f]',
    icon: 'text-[#6B1428] dark:text-[#E8D5A3]',
    text: 'text-[#7A5C20] dark:text-[#9CA3AF]',
    Icon: HeartHandshake,
  },
  medical: {
    wrap: 'border-[#BFDBFE] dark:border-[#1e3a5f] bg-[#EFF6FF] dark:bg-[#172554]',
    icon: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    text: 'text-[#1E40AF] dark:text-[#BFDBFE]',
    Icon: Droplets,
  },
  privacy: {
    wrap: 'border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#1c1f2e]',
    icon: 'text-[#6B1428] dark:text-[#E8D5A3]',
    text: 'text-[#4B5563] dark:text-[#9CA3AF]',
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
}) {
  const styles = VARIANTS[variant] || VARIANTS.info;
  const Icon = styles.Icon;
  return (
    <div className={`rounded-xl border px-3.5 py-3 flex gap-3 ${styles.wrap} ${className}`}>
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
