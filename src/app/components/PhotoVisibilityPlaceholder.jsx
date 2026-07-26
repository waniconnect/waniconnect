import { Lock, Heart } from 'lucide-react';

/**
 * Placeholder for restricted photos (Settings photo visibility).
 * Premium calm styling — fields/photos are gated, not “broken”.
 */
export function PhotoVisibilityPlaceholder({ photoVisibility = 'MATCHES', isMatch = false, className = '' }) {
  const getPlaceholderContent = () => {
    if (photoVisibility === 'NONE') {
      return {
        icon: Lock,
        title: 'Photos private',
        subtitle: 'This person chose to keep photos hidden from everyone in Settings.',
        bgColor: 'bg-gradient-to-b from-[#F3F4F6] to-[#E5E7EB] dark:from-[#252a3f] dark:to-[#1c1f2e]',
        textColor: 'text-[#4B5563] dark:text-[#9CA3AF]',
      };
    }

    if (photoVisibility === 'MATCHES' && !isMatch) {
      return {
        icon: Heart,
        title: 'Photos unlock with a match',
        subtitle: 'Send interest, like, or shortlist — then photos appear when their Settings allow Matches.',
        bgColor: 'bg-gradient-to-b from-[#FDF8F3] to-[#F5EDE4] dark:from-[#252a3f] dark:to-[#1c1f2e]',
        textColor: 'text-[#6B1428] dark:text-[#E8D5A3]',
      };
    }

    return null;
  };

  const content = getPlaceholderContent();

  if (!content) {
    return null;
  }

  const Icon = content.icon;

  return (
    <div className={`w-full h-full flex flex-col items-center justify-center px-6 ${content.bgColor} ${className}`}>
      <div className={`w-14 h-14 rounded-full bg-white/70 dark:bg-black/20 flex items-center justify-center mb-3 ${content.textColor}`}>
        <Icon className="w-7 h-7" />
      </div>
      <p className={`text-base font-semibold ${content.textColor} text-center mb-1.5`}>{content.title}</p>
      <p className={`text-sm ${content.textColor} text-center leading-relaxed opacity-90 max-w-[16rem]`}>{content.subtitle}</p>
    </div>
  );
}
