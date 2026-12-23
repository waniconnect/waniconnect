import { useId } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  SECTION_CHIP_BASE_CLASS,
  SECTION_CHIP_ICON_CLASS,
  SECTION_CHIP_LABEL_STYLE,
  SECTION_CHIP_ROW_CLASS,
  SECTION_CHIP_ROW_WRAP_CLASS,
} from './sectionChipChrome';
import { APP_MODE_WEDDING, writeStoredAppMode, APP_MODE_MATRIMONY } from './appMode';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const primaryBtnGradient = 'linear-gradient(135deg, #6B1428, #8B2540)';
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';

function DiamondRingMark({ size = 24 }) {
  const reactId = useId().replace(/:/g, '');
  const goldId = `waniRingGold-${reactId}`;
  const diamondId = `waniDiamond-${reactId}`;
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className="overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={goldId} x1="4" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3E0A8" />
          <stop offset="100%" stopColor="#8A6A14" />
        </linearGradient>
        <linearGradient id={diamondId} x1="12" y1="2" x2="20" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#9EC5E8" />
        </linearGradient>
      </defs>
      <path
        d="M8.2 18.2c0 4.7 3.5 8.3 7.8 8.3s7.8-3.6 7.8-8.3c0-2.1-.7-4-1.9-5.5"
        fill="none"
        stroke={`url(#${goldId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M12.2 8.2 16 3.6l3.8 4.6L16 12.4 12.2 8.2Z" fill={`url(#${diamondId})`} />
    </svg>
  );
}

export function AppModeSwitcher({ mode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const wedding = mode === APP_MODE_WEDDING;

  const goMatrimony = () => {
    writeStoredAppMode(APP_MODE_MATRIMONY);
    navigate('/home');
  };
  const goWedding = () => {
    writeStoredAppMode(APP_MODE_WEDDING);
    navigate('/wedding');
  };

  return (
    <div className={SECTION_CHIP_ROW_WRAP_CLASS}>
      <div className={SECTION_CHIP_ROW_CLASS} role="tablist" aria-label={t('home.modeSwitcher.label')}>
        <button
          type="button"
          role="tab"
          aria-selected={!wedding}
          onClick={goMatrimony}
          className={`${SECTION_CHIP_BASE_CLASS} ${
            wedding
              ? `${shellBorder} ${innerWell} text-[#6B1428] dark:text-[#E8D5A3]`
              : 'text-white border-transparent shadow-[0_2px_8px_rgba(107,20,40,0.22)]'
          }`}
          style={!wedding ? { background: primaryBtnGradient } : undefined}
        >
          <img
            src={brandLogoMark}
            alt=""
            className={`${SECTION_CHIP_ICON_CLASS} object-contain`}
            width={24}
            height={24}
            decoding="async"
          />
          <span
            className={`w-full text-center font-bold whitespace-nowrap tracking-tight leading-none ${wedding ? '' : 'text-white'}`}
            style={SECTION_CHIP_LABEL_STYLE}
          >
            {t('home.modeSwitcher.matrimony')}
          </span>
        </button>
        <motion.button
          type="button"
          role="tab"
          aria-selected={wedding}
          onClick={goWedding}
          className={`${SECTION_CHIP_BASE_CLASS} overflow-hidden ${
            wedding
              ? 'text-white border-transparent shadow-[0_2px_8px_rgba(107,20,40,0.22)]'
              : `${shellBorder} ${innerWell} text-[#8A6A14] dark:text-[#F3E0A8]`
          }`}
          style={wedding ? { background: primaryBtnGradient } : undefined}
          whileTap={{ scale: 0.98 }}
        >
          {!wedding ? (
            <motion.span
              className="absolute inset-0 rounded-xl bg-[#C4A052]/20"
              animate={{ opacity: [0.2, 0.45, 0.2] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden
            />
          ) : null}
          <span className={`relative z-[1] inline-flex ${SECTION_CHIP_ICON_CLASS} items-center justify-center overflow-hidden`}>
            <DiamondRingMark size={24} />
          </span>
          <span
            className={`relative z-[1] w-full text-center font-bold whitespace-nowrap tracking-tight leading-none ${wedding ? 'text-white' : ''}`}
            style={SECTION_CHIP_LABEL_STYLE}
          >
            {t('home.modeSwitcher.wedding')}
          </span>
        </motion.button>
      </div>
    </div>
  );
}
