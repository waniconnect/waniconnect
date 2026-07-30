import { Loader2, RefreshCw, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export const ADMIN_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function formatAdminDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminPageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A] dark:text-foreground">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminCard({ children, className = '' }) {
  return (
    <section
      className={`rounded-2xl border border-[#E5E7EB] bg-white shadow-sm dark:border-card dark:bg-background ${className}`}
    >
      {children}
    </section>
  );
}

export function AdminStat({ label, value, icon: Icon, tone = 'default', onClick }) {
  const tones = {
    default: 'bg-[#6B142812] text-[#6B1428] dark:bg-[#E8D5A320] dark:text-[#E8D5A3]',
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
    blue: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
  };
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left shadow-sm transition-colors dark:border-card dark:bg-background ${
        onClick ? 'hover:border-[#6B142850] hover:bg-[#FDF8F3] dark:hover:bg-card' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
        </div>
        {Icon ? (
          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone] || tones.default}`}>
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>
    </Comp>
  );
}

export function AdminButton({
  children,
  variant = 'primary',
  className = '',
  loading = false,
  type = 'button',
  disabled,
  ...props
}) {
  const variants = {
    primary: 'bg-[#6B1428] text-white hover:bg-[#5A1020]',
    secondary:
      'border border-[#E5E7EB] bg-white text-[#1A1A1A] hover:bg-[#F8F9FB] dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted',
    danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
    ghost: 'text-[#6B1428] hover:bg-[#6B142812] dark:text-[#E8D5A3]',
  };
  return (
    <button
      type={type}
      disabled={loading || disabled}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

export function AdminRefreshButton({ onClick, loading }) {
  return (
    <AdminButton variant="secondary" onClick={onClick} loading={loading}>
      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
      Refresh
    </AdminButton>
  );
}

export function AdminEmpty({ title, body }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D1D5DB] bg-white px-6 py-12 text-center dark:border-border dark:bg-background">
      <p className="font-semibold">{title}</p>
      {body ? <p className="mt-1 text-sm text-muted-foreground">{body}</p> : null}
    </div>
  );
}

export function AdminError({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
      {message}
    </div>
  );
}

export function AdminBadge({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-[#F3F4F6] text-[#374151] dark:bg-muted dark:text-muted-foreground',
    green: 'bg-emerald-100 text-emerald-800',
    red: 'bg-red-100 text-red-800',
    amber: 'bg-amber-100 text-amber-900',
    blue: 'bg-sky-100 text-sky-800',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function AdminInput({ label, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label ? <span className="text-xs font-semibold text-[#4B5563] dark:text-muted-foreground">{label}</span> : null}
      <input
        className={`h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm outline-none ring-[#6B1428]/30 focus:ring-2 dark:border-border dark:bg-card ${className}`}
        {...props}
      />
    </label>
  );
}

export function AdminSelect({ label, children, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label ? <span className="text-xs font-semibold text-[#4B5563] dark:text-muted-foreground">{label}</span> : null}
      <select
        className={`h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm outline-none ring-[#6B1428]/30 focus:ring-2 dark:border-border dark:bg-card ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function AdminTextarea({ label, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label ? <span className="text-xs font-semibold text-[#4B5563] dark:text-muted-foreground">{label}</span> : null}
      <textarea
        className={`w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none ring-[#6B1428]/30 focus:ring-2 dark:border-border dark:bg-card ${className}`}
        {...props}
      />
    </label>
  );
}

export function userStatusMeta(user) {
  if (user?.isBanned) return { label: 'Banned', tone: 'red' };
  if (user?.isActive) return { label: 'Active', tone: 'green' };
  return { label: 'Flagged', tone: 'amber' };
}

/** Build a compact page list with ellipsis, e.g. [1, '…', 4, 5, 6, '…', 20]. */
export function buildPageList(page, pageCount, siblingCount = 1) {
  if (pageCount <= 1) return [1];
  const pages = new Set([1, pageCount, page]);
  for (let i = 1; i <= siblingCount; i += 1) {
    pages.add(page - i);
    pages.add(page + i);
  }
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const result = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) result.push('…');
    result.push(p);
    prev = p;
  }
  return result;
}

/**
 * Client-side table pagination state (filter locally, page the result).
 * Resets to page 1 when filters or page size change.
 */
export function useAdminTablePagination(items, { initialPageSize = 25 } = {}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const total = Array.isArray(items) ? items.length : 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
  const safePage = Math.min(page, pageCount);

  useEffect(() => {
    setPage(1);
  }, [pageSize, total]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const pageItems = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    const start = (safePage - 1) * pageSize;
    return list.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    pageCount,
    total,
    pageItems,
    from: total === 0 ? 0 : (safePage - 1) * pageSize + 1,
    to: Math.min(safePage * pageSize, total),
  };
}

/**
 * Standard table footer: rows-per-page, range label, first/prev/pages/next/last.
 */
export function AdminTablePagination({
  page,
  pageCount,
  pageSize,
  total,
  from,
  to,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = ADMIN_PAGE_SIZE_OPTIONS,
  noun = 'rows',
}) {
  const pages = buildPageList(page, pageCount);

  return (
    <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-4 py-3 dark:border-card sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <label className="inline-flex items-center gap-2">
          <span className="whitespace-nowrap">Rows per page</span>
          <select
            className="h-8 rounded-lg border border-[#E5E7EB] bg-white px-2 text-sm text-[#1A1A1A] outline-none focus:ring-2 focus:ring-[#6B142830] dark:border-border dark:bg-card dark:text-foreground"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
        <span className="tabular-nums">
          {total === 0 ? `0 ${noun}` : `Showing ${from}–${to} of ${total} ${noun}`}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <PaginationIconButton
          label="First page"
          disabled={page <= 1}
          onClick={() => onPageChange(1)}
        >
          <ChevronsLeft className="h-4 w-4" />
        </PaginationIconButton>
        <PaginationIconButton
          label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </PaginationIconButton>

        {pages.map((item, index) =>
          item === '…' ? (
            <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-[#9CA3AF]">…</span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-2 text-sm font-semibold transition-colors ${
                item === page
                  ? 'bg-[#6B1428] text-white'
                  : 'border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F8F9FB] dark:border-border dark:bg-card dark:text-muted-foreground dark:hover:bg-muted'
              }`}
            >
              {item}
            </button>
          ),
        )}

        <PaginationIconButton
          label="Next page"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </PaginationIconButton>
        <PaginationIconButton
          label="Last page"
          disabled={page >= pageCount}
          onClick={() => onPageChange(pageCount)}
        >
          <ChevronsRight className="h-4 w-4" />
        </PaginationIconButton>
      </div>
    </div>
  );
}

function PaginationIconButton({ children, disabled, onClick, label }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#374151] transition-colors hover:bg-[#F8F9FB] disabled:cursor-not-allowed disabled:opacity-40 dark:border-border dark:bg-card dark:text-muted-foreground dark:hover:bg-muted"
    >
      {children}
    </button>
  );
}
