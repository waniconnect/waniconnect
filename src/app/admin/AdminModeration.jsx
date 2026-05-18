import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, RefreshCw, Search } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import {
  getAdminFlaggedMessages,
  reviewAdminFlaggedMessage,
  hideAdminFlaggedMessage,
} from '../../services/adminService';
import { ConfirmActionModal } from './ConfirmActionModal';

const PAGE_SIZE = 10;

function formatDateTime(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminModerationScreen() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [busyMessageId, setBusyMessageId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const loadModeration = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminFlaggedMessages();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Unable to load moderation queue';
      setError(typeof msg === 'string' ? msg : 'Unable to load moderation queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModeration();
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const sender = item?.sender?.name || '';
      const reason = item?.reasonCode || '';
      const event = item?.eventType || '';
      const preview = item?.flaggedMessage?.previewText || '';
      return [sender, reason, event, preview].some((field) => String(field).toLowerCase().includes(q));
    });
  }, [items, query]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [currentPage, filteredItems]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const performModerationAction = async () => {
    if (!confirmAction?.messageId || !confirmAction?.action) return;
    try {
      setBusyMessageId(confirmAction.messageId);
      await confirmAction.action(confirmAction.messageId);
      setConfirmAction(null);
      await loadModeration();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Moderation action failed';
      setError(typeof msg === 'string' ? msg : 'Moderation action failed');
    } finally {
      setBusyMessageId('');
    }
  };

  const openModerationConfirm = (messageId, type) => {
    const config = {
      review: {
        title: 'Mark message as reviewed?',
        message: 'This clears moderation state and resolves the flagged item.',
        confirmLabel: 'Resolve',
        variant: 'default',
        action: reviewAdminFlaggedMessage,
      },
      hide: {
        title: 'Hide this message?',
        message: 'This will hide the message for participants and keep an audit trail.',
        confirmLabel: 'Hide Message',
        variant: 'danger',
        action: hideAdminFlaggedMessage,
      },
    };

    const selected = config[type];
    if (!selected) return;
    setConfirmAction({ ...selected, messageId });
  };

  return (
    <div className="h-screen bg-[#F8F9FB] dark:bg-[#0f111a] text-[#1A1A1A] dark:text-[#e8e9f3] overflow-hidden">
      <div className="hidden lg:flex h-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <main className="flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="max-w-7xl mx-auto space-y-5">
              <header className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-5 sm:p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-[#8b8fa8]">Admin Console</p>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-bold">Moderation Queue</h1>
                    <p className="mt-2 text-sm text-[#6B7280] dark:text-[#8b8fa8]">Review flagged chat messages and their surrounding context.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={loadModeration}
                      disabled={loading}
                      className="h-9 px-3 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                    <NavbarUtils />
                  </div>
                </div>
              </header>

              <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 sm:p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search sender, reason, event, or text"
                      className="w-full h-10 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#141726] pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#6C5CE7]/30"
                    />
                  </div>
                  <button onClick={() => navigate('/admin')} className="h-10 px-3 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium">Back to dashboard</button>
                </div>

                {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">{error}</div>}

                <div className="space-y-3">
                  {loading && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">Loading moderation queue...</p>}
                  {!loading && filteredItems.length === 0 && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">No flagged messages found.</p>}

                  {!loading && paginatedItems.map((item) => {
                    const expanded = expandedId === item.eventId;
                    const busy = busyMessageId === item?.flaggedMessage?.id;
                    return (
                      <div key={item.eventId} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 text-amber-500" />
                              {item?.sender?.name || 'Unknown sender'}
                            </p>
                            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8b8fa8]">{item?.eventType || 'FLAGGED'} • {item?.reasonCode || 'No reason'} • {formatDateTime(item?.createdAt)}</p>
                            <p className="mt-2 text-sm">{item?.flaggedMessage?.previewText || 'No message preview available.'}</p>
                          </div>
                          <button
                            onClick={() => setExpandedId(expanded ? '' : item.eventId)}
                            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium"
                          >
                            {expanded ? 'Hide context' : 'View context'}
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            onClick={() => openModerationConfirm(item?.flaggedMessage?.id, 'review')}
                            disabled={busy || !item?.flaggedMessage?.id}
                            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60"
                          >
                            Resolve
                          </button>
                          <button
                            onClick={() => openModerationConfirm(item?.flaggedMessage?.id, 'hide')}
                            disabled={busy || !item?.flaggedMessage?.id}
                            className="h-8 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-60"
                          >
                            Hide Message
                          </button>
                        </div>

                        {expanded && (
                          <div className="mt-3 rounded-lg bg-[#F8F9FB] dark:bg-[#141726] p-3 space-y-2">
                            {(item?.surroundingContext || []).length === 0 && (
                              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">No surrounding context available.</p>
                            )}
                            {(item?.surroundingContext || []).map((ctx) => (
                              <div key={ctx.id} className="text-xs border-b border-[#E5E7EB] dark:border-[#2d3148] pb-2 last:border-b-0 last:pb-0">
                                <p className="font-medium text-[#6B7280] dark:text-[#8b8fa8]">{formatDateTime(ctx.sentAt)} • {ctx.moderationState || 'CLEAN'}</p>
                                <p className="mt-1">{ctx.previewText || 'No text'}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!loading && filteredItems.length > PAGE_SIZE && (
                    <div className="pt-2 flex items-center justify-between gap-3">
                      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                        Showing {(currentPage - 1) * PAGE_SIZE + 1} to {Math.min(currentPage * PAGE_SIZE, filteredItems.length)} of {filteredItems.length}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <span className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Page {currentPage} / {totalPages}</span>
                        <button
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                          className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>

      <div className="lg:hidden h-full flex flex-col">
        <main className="flex-1 overflow-y-auto p-4 pb-24 space-y-4">
          <header className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-[#8b8fa8]">Admin Console</p>
                <h1 className="text-xl font-bold mt-1">Moderation Queue</h1>
              </div>
              <NavbarUtils />
            </div>
          </header>

          <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm space-y-2">
            {loading && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">Loading moderation queue...</p>}
            {!loading && paginatedItems.map((item) => (
              <div key={item.eventId} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                <p className="font-semibold text-sm">{item?.sender?.name || 'Unknown sender'}</p>
                <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mt-1">{item?.reasonCode || 'No reason'} • {formatDateTime(item?.createdAt)}</p>
              </div>
            ))}

            {!loading && filteredItems.length > PAGE_SIZE && (
              <div className="pt-1 flex items-center justify-between gap-3">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Page {currentPage} / {totalPages}</span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </section>
        </main>
        <AppNavbar />
      </div>

      <ConfirmActionModal
        open={!!confirmAction}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        variant={confirmAction?.variant || 'default'}
        loading={!!busyMessageId}
        onCancel={() => setConfirmAction(null)}
        onConfirm={performModerationAction}
      />
    </div>
  );
}
