import { Lock, Heart } from 'lucide-react';

/**
 * Placeholder component for hidden/restricted photos
 * Shows different messages based on photo visibility setting and match status
 */
export function PhotoVisibilityPlaceholder({ photoVisibility = 'MATCHES', isMatch = false, className = '' }) {
  const getPlaceholderContent = () => {
    if (photoVisibility === 'NONE') {
      return {
        icon: Lock,
        title: 'Photos Hidden',
        subtitle: 'This user has hidden their photos',
        bgColor: 'bg-[#F3F4F6]',
        textColor: 'text-[#6B7280]',
      };
    }

    if (photoVisibility === 'MATCHES' && !isMatch) {
      return {
        icon: Heart,
        title: 'Photos Locked',
        subtitle: 'Photos available after you match',
        bgColor: 'bg-[#FEF3C7]',
        textColor: 'text-[#92400E]',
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
    <div className={`w-full h-full flex flex-col items-center justify-center ${content.bgColor} ${className}`}>
      <Icon className={`w-12 h-12 ${content.textColor} mb-2`} />
      <p className={`text-sm font-semibold ${content.textColor} text-center mb-1`}>{content.title}</p>
      <p className={`text-xs ${content.textColor} text-center px-4`}>{content.subtitle}</p>
    </div>
  );
}
