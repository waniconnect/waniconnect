import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Navigate, useNavigate } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandFont = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const brandFontDevanagari = "'Noto Serif Devanagari', serif";
const brandMaroonDeep = '#3D0F1A';
const brandMaroon = '#6B1428';
const brandGold = '#C4A052';
const brandGoldLight = '#E8D5A3';

function shouldUsePwaLanding() {
  return isAllowedMobileAppDevice();
}

/** Layered wordmark: solid fill + aligned shimmer in one grid cell (no offset overlap). */
function ShimmerWordmark({
  children,
  className = '',
  fontFamily,
  baseColor,
  shimmerGradient,
  backgroundSize = '280% 100%',
  shimmerRange = ['-100% 50%', '200% 50%', '-100% 50%'],
  shimmerDuration = 2.5,
  shimmerDelay = 0.45,
  glowColor = null,
  motionProps = {},
  motionTransition = {},
}) {
  return (
    <motion.span
      {...motionProps}
      transition={motionTransition}
      className={`inline-grid overflow-visible ${className}`}
      style={{ fontFamily }}
    >
      {glowColor ? (
        <span
          aria-hidden
          className="col-start-1 row-start-1 pointer-events-none select-none"
          style={{
            color: glowColor,
            opacity: 0.45,
            filter: 'blur(10px)',
            transform: 'scale(1.08)',
          }}
        >
          {children}
        </span>
      ) : null}
      <span className="col-start-1 row-start-1" style={{ color: baseColor }}>
        {children}
      </span>
      <motion.span
        aria-hidden
        className="col-start-1 row-start-1 pointer-events-none select-none"
        style={{
          background: shimmerGradient,
          backgroundSize,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
        animate={{ backgroundPosition: shimmerRange }}
        transition={{
          duration: shimmerDuration,
          delay: shimmerDelay,
          ease: 'easeInOut',
          repeat: Infinity,
          repeatDelay: 0.25,
        }}
      >
        {children}
      </motion.span>
    </motion.span>
  );
}

function VaniWordmark({ className = '' }) {
  return (
    <ShimmerWordmark
      className={className}
      fontFamily={brandFontDevanagari}
      baseColor={brandGoldLight}
      glowColor={brandGoldLight}
      shimmerGradient={`linear-gradient(105deg, transparent 0%, transparent 30%, ${brandGoldLight} 42%, #FFF8DC 48%, #FFFFFF 50%, #FFF8DC 52%, ${brandGold} 58%, transparent 70%, transparent 100%)`}
      backgroundSize="300% 100%"
      shimmerRange={['-110% 50%', '210% 50%', '-110% 50%']}
      shimmerDuration={2.6}
      shimmerDelay={0.45}
      motionProps={{
        initial: { opacity: 0, x: -20, y: 14, scale: 0.92, filter: 'blur(8px)' },
        animate: {
          opacity: 1,
          x: 0,
          y: [0, -2, 0],
          scale: [1, 1.03, 1],
          filter: 'blur(0px)',
        },
        style: {
          filter: 'drop-shadow(0 0 10px rgba(232,213,163,0.32)) drop-shadow(0 0 20px rgba(196,160,82,0.18))',
        },
      }}
      motionTransition={{
        opacity: { duration: 0.45, delay: 0.12, ease: 'easeOut' },
        x: { duration: 0.45, delay: 0.12, ease: 'easeOut' },
        filter: { duration: 0.45, delay: 0.12, ease: 'easeOut' },
        y: { duration: 1.8, delay: 0.3, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.6 },
        scale: { duration: 1.8, delay: 0.3, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.6 },
      }}
    >
      वाणी
    </ShimmerWordmark>
  );
}

function ConnectWordmark({ className = '' }) {
  return (
    <ShimmerWordmark
      className={className}
      fontFamily={brandFont}
      baseColor="#FFFCF8"
      shimmerGradient="linear-gradient(105deg, transparent 0%, transparent 34%, rgba(255,255,255,0.95) 47%, #FFFFFF 50%, rgba(255,255,255,0.95) 53%, transparent 66%, transparent 100%)"
      backgroundSize="260% 100%"
      shimmerRange={['-90% 50%', '190% 50%', '-90% 50%']}
      shimmerDuration={2.5}
      shimmerDelay={0.85}
      motionProps={{
        initial: { opacity: 0, x: 18, y: 10, filter: 'blur(6px)' },
        animate: { opacity: 1, x: 0, y: 0, filter: 'blur(0px)' },
      }}
      motionTransition={{
        opacity: { duration: 0.5, delay: 0.42, ease: 'easeOut' },
        x: { duration: 0.5, delay: 0.42, ease: 'easeOut' },
        y: { duration: 0.5, delay: 0.42, ease: 'easeOut' },
        filter: { duration: 0.5, delay: 0.42, ease: 'easeOut' },
      }}
    >
      Connect
    </ShimmerWordmark>
  );
}

/**
 * Entry route for `/`.
 * Android phone / iPhone / installed PWA → branded splash → login or home.
 * Desktop (and other browsers) → marketing landing at `/welcome`.
 */
export function PwaLandingEntry() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthContext();
  const [usePwaFlow, setUsePwaFlow] = useState(() => shouldUsePwaLanding());

  useEffect(() => {
    const standaloneMedia = window.matchMedia('(display-mode: standalone)');
    const sync = () => setUsePwaFlow(shouldUsePwaLanding());

    sync();
    standaloneMedia.addEventListener('change', sync);
    return () => {
      standaloneMedia.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!usePwaFlow) return undefined;
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');
    const prevHtmlBg = html.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    const prevRootBg = root?.style.backgroundColor || '';

    html.style.backgroundColor = brandMaroon;
    body.style.backgroundColor = brandMaroon;
    if (root) root.style.backgroundColor = brandMaroon;

    const timer = window.setTimeout(() => {
      navigate(isAuthenticated ? '/home' : '/login', { replace: true });
    }, 2600);
    return () => {
      window.clearTimeout(timer);
      html.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
      if (root) root.style.backgroundColor = prevRootBg;
    };
  }, [isAuthenticated, navigate, usePwaFlow]);

  if (!usePwaFlow) {
    return <Navigate to="/welcome" replace />;
  }

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center px-6 overflow-x-hidden"
      style={{
        background: `linear-gradient(180deg, ${brandMaroonDeep} 0%, ${brandMaroon} 100%)`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="flex flex-col items-center text-center"
      >
        <img
          src={brandLogoMark}
          alt="Wani Connect"
          className="h-72 w-72 sm:h-80 sm:w-80 object-contain mx-auto"
          decoding="async"
        />
        <div className="mt-10 px-2 pt-4 pb-3 overflow-visible">
          <p
            className="font-semibold leading-[1.35] whitespace-nowrap flex items-baseline justify-center overflow-visible"
            style={{ fontFamily: brandFont, fontSize: '38px' }}
          >
            <VaniWordmark />
            <ConnectWordmark className="ml-[0.3em]" />
          </p>
        </div>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.78 }}
        transition={{ duration: 1.35, delay: 0.55, ease: 'easeOut' }}
        className="absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] px-6 text-center whitespace-nowrap font-bold tracking-[0.02em]"
        style={{
          fontFamily: brandFont,
          fontSize: '14px',
          color: brandGoldLight,
        }}
      >
        Where Traditions Meet True Connections
      </motion.p>
    </div>
  );
}
