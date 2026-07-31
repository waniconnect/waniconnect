import { motion } from 'motion/react';
import {
  Briefcase,
  Building2,
  Handshake,
  Sparkles,
  Users,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router';
import { AppNavbar } from '../common/navbar';
import { AppSidebar } from '../common/sidebar';
import { navigateAppTab } from '../common/navigateAppTab';
import { useIsCompact } from '../components/ui/use-mobile';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';

const previewCards = [
  {
    icon: Building2,
    title: 'Profession & company',
    text: 'See careers, businesses, and work cities at a glance — beyond the biodata basics.',
  },
  {
    icon: Handshake,
    title: 'Warm introductions',
    text: 'Community managers and families can suggest trusted connections within the network.',
  },
  {
    icon: Users,
    title: 'Community circles',
    text: 'Explore people through shared community, gotra context, and professional overlap.',
  },
];

export function NetworkComingSoonScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const isCompact = useIsCompact();

  return (
    <div className="flex min-h-[100dvh] h-[100dvh] bg-background overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div
        className="flex-1 flex flex-col min-w-0 overflow-hidden"
        style={
          isCompact
            ? { paddingBottom: `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom, 0px))` }
            : undefined
        }
      >
      >
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-8 sm:py-12">
          <div className="mx-auto max-w-lg text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="relative mx-auto w-[5.5rem] h-[5.5rem] mb-6"
            >
              <span
                className="absolute inset-0 rounded-[1.65rem] rotate-6 opacity-30"
                style={{ background: PRIMARY_BTN }}
                aria-hidden="true"
              />
              <span
                className="relative flex w-full h-full items-center justify-center rounded-[1.65rem] text-white shadow-[0_12px_32px_rgba(107,20,40,0.28)]"
                style={{ background: PRIMARY_BTN }}
              >
                <Briefcase className="w-9 h-9" strokeWidth={1.85} />
              </span>
              <span className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[#C4A052] text-[#1A1A1A] inline-flex items-center justify-center shadow-md">
                <Sparkles className="w-4 h-4" />
              </span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.08 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DDD4] dark:border-border bg-card/80 px-3 py-1 text-xs font-semibold text-[#7A5C20] dark:text-[#E8D5A3] mb-4"
            >
              <span className="w-2 h-2 rounded-full bg-[#C4A052] animate-pulse" />
              Coming soon
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="text-[1.75rem] sm:text-[2rem] font-bold text-foreground leading-tight"
            >
              Professional Network
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="mt-3 text-[15px] sm:text-base text-[#4B5563] dark:text-muted-foreground leading-relaxed max-w-md mx-auto"
            >
              A dedicated space for careers, businesses, and community introductions — built for
              families who care about both values and professional fit.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
              className="mt-8 space-y-3 text-left"
            >
              {previewCards.map(({ icon: Icon, title, text }, i) => (
                <div
                  key={title}
                  className="flex gap-3.5 rounded-2xl border border-[#E8DDD4] dark:border-border bg-white/90 dark:bg-card/90 px-4 py-3.5 shadow-[0_4px_18px_rgba(74,13,28,0.05)]"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <span className="w-10 h-10 rounded-xl bg-[#6B142812] dark:bg-[#E8D5A318] text-[#6B1428] dark:text-[#E8D5A3] inline-flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{title}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 leading-snug">{text}</p>
                  </div>
                </div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.32 }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => navigateAppTab(navigate, '/search', { pathname: location.pathname })}
                className="w-full sm:w-auto min-h-[48px] px-7 rounded-full text-sm font-semibold text-white shadow-[0_8px_22px_rgba(107,20,40,0.22)]"
                style={{ background: PRIMARY_BTN }}
              >
                Browse Discover
              </button>
              <button
                type="button"
                onClick={() => navigateAppTab(navigate, '/home', { pathname: location.pathname })}
                className="w-full sm:w-auto min-h-[48px] px-7 rounded-full text-sm font-semibold border border-[#E8DDD4] dark:border-border text-foreground bg-card"
              >
                Back to dashboard
              </button>
            </motion.div>

            <p className="mt-6 text-[11px] text-[#9CA3AF] dark:text-muted-foreground">
              We&apos;re shaping this with community managers and families first.
            </p>
          </div>
        </main>
      </div>

      <AppNavbar />
    </div>
  );
}
