import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

export function UpdateNotification() {
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      setWaitingWorker(e.detail);
      setShow(true);
    };
    window.addEventListener('swUpdate', handler);
    return () => window.removeEventListener('swUpdate', handler);
  }, []);

  const handleUpdate = () => {
    if (waitingWorker?.waiting) {
      waitingWorker.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed top-4 left-4 right-4 z-[9999] mx-auto max-w-md animate-in slide-in-from-top-4 fade-in duration-300">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_8px_32px_rgba(0,0,0,0.15)] p-4">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-[#F0F5FF] flex items-center justify-center">
            <RefreshCw className="w-5 h-5 text-[#6C5CE7]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#1A1A1A]">Update Available</p>
            <p className="text-xs text-[#6B7280] mt-0.5">A newer version of WaniConnect is ready.</p>
          </div>
          <button
            onClick={handleUpdate}
            className="flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] transition-colors active:scale-95"
          >
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
