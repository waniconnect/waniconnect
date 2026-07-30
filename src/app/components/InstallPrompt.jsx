import { useState, useEffect, useCallback } from 'react';
import { X, Download, Share } from 'lucide-react';

const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
}

function isInStandaloneMode() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}

function isMobileOrTablet() {
  return window.matchMedia('(max-width: 1024px)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 1;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);

  useEffect(() => {
    if (isInStandaloneMode() || !isMobileOrTablet()) return;

    const dismissed = localStorage.getItem('pwa-install-dismissed');
    if (dismissed) {
      const dismissedAt = parseInt(dismissed, 10);
      if (Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) return;
    }

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    if (isIos()) {
      const timer = setTimeout(() => setShowIosTip(true), 3000);
      return () => { clearTimeout(timer); window.removeEventListener('beforeinstallprompt', handler); };
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const handleDismiss = useCallback(() => {
    setShowBanner(false);
    setShowIosTip(false);
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
  }, []);

  if (!showBanner && !showIosTip) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-4 left-4 right-4 z-[9999] mx-auto max-w-md animate-in slide-in-from-bottom-4 fade-in duration-300"
      role="alert"
    >
      <div
        className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_8px_32px_rgba(0,0,0,0.15)] p-4"
      >
        <div className="flex items-start gap-3">
          <div
            className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})` }}
          >
            <Download className="w-5 h-5 text-white" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#1A1A1A]">
              Install Wani Connect
            </p>
            <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
              {showIosTip
                ? <>Tap <Share className="inline w-3.5 h-3.5 -mt-0.5" /> then "Add to Home Screen"</>
                : 'Add to your home screen for the best experience — fast, full-screen, and always accessible.'
              }
            </p>

            {showBanner && !showIosTip && (
              <button
                onClick={handleInstall}
                className="mt-2.5 px-4 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-90 active:scale-95"
                style={{
                  background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
                  boxShadow: '0 2px 12px rgba(107,20,40,0.3)',
                }}
              >
                Install App
              </button>
            )}
          </div>

          <button
            onClick={handleDismiss}
            className="flex-shrink-0 p-1 rounded-lg text-[#9CA3AF] hover:text-[#6B7280] hover:bg-[#F3F4F6] transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
