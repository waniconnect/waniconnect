import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { SearchableSelect } from '../components/LocationSelect';
import { getIndiaCityNames } from '../utils/locationResolve';
import {
  formatListSummary,
  formatRangeSummary,
  isFiltersEmpty,
  summarizeFilters,
} from './filterHelpers';

const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
const textHeading = 'text-[#1A1A1A] dark:text-[#e8e9f3]';
const textMuted = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const SELECTED_ROW = 'bg-[#F8ECEF] dark:bg-[#3a2430]';
const LIST_PREVIEW_LIMIT = 48;

/** Backdrop: keep sheet clear of notch; sit flush on the bottom edge (no PWA home-indicator gap). */
const sheetOverlayClass =
  'fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 ' +
  'pt-[max(0.35rem,env(safe-area-inset-top,0px))] ' +
  'px-0 sm:px-4 overscroll-none';

const sheetOverlayNestedClass =
  'fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/45 ' +
  'pt-[max(0.35rem,env(safe-area-inset-top,0px))] ' +
  'px-0 sm:px-4 overscroll-none';

/**
 * Height tracks the *small* visual viewport via `.wani-sheet-panel` in index.css
 * so Safari’s URL bar doesn’t clip the title on short phones.
 * Bottom safe-area is painted by the sheet itself (cream), not left as a white body gap.
 */
const sheetPanelClass =
  'wani-sheet-panel w-full max-w-lg flex flex-col min-h-0 overflow-hidden ' +
  'rounded-t-[28px] sm:rounded-[28px] ' +
  'pb-[env(safe-area-inset-bottom,0px)]';

const DISMISS_DRAG_PX = 112;

/** Nested sheets share one document scroll lock (filters + income picker, etc.). */
let bodyScrollLockCount = 0;
let bodyScrollLockSnapshot = null;

/** Stop document pull-to-refresh / rubber-band while a sheet is open (Chrome/Safari PWA). */
function useBodyScrollLock() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    if (bodyScrollLockCount === 0) {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      bodyScrollLockSnapshot = {
        scrollY,
        htmlOverflow: html.style.overflow,
        htmlOverscroll: html.style.overscrollBehavior,
        bodyOverflow: body.style.overflow,
        bodyOverscroll: body.style.overscrollBehavior,
        bodyPosition: body.style.position,
        bodyTop: body.style.top,
        bodyLeft: body.style.left,
        bodyRight: body.style.right,
        bodyWidth: body.style.width,
      };
      html.style.overflow = 'hidden';
      html.style.overscrollBehavior = 'none';
      body.style.overflow = 'hidden';
      body.style.overscrollBehavior = 'none';
      body.style.position = 'fixed';
      body.style.top = `-${scrollY}px`;
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
    }
    bodyScrollLockCount += 1;

    return () => {
      bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1);
      if (bodyScrollLockCount > 0 || !bodyScrollLockSnapshot) return;
      const prev = bodyScrollLockSnapshot;
      bodyScrollLockSnapshot = null;
      html.style.overflow = prev.htmlOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overflow = prev.bodyOverflow;
      body.style.overscrollBehavior = prev.bodyOverscroll;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.width = prev.bodyWidth;
      window.scrollTo(0, prev.scrollY);
    };
  }, []);
}

/**
 * Swipe down on the handle/header to dismiss.
 * Uses non-passive touchmove so the browser doesn’t steal the gesture for refresh.
 */
function useSwipeDownToClose(onClose) {
  const panelRef = useRef(null);
  const startYRef = useRef(0);
  const dragYRef = useRef(0);
  const activeRef = useRef(false);
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof onClose !== 'function') return undefined;
    const handle = panel.querySelector('[data-sheet-handle]');
    if (!handle) return undefined;

    const onStart = (event) => {
      if (event.touches.length !== 1) return;
      if (event.target?.closest?.('[data-sheet-no-drag]')) {
        activeRef.current = false;
        return;
      }
      activeRef.current = true;
      startYRef.current = event.touches[0].clientY;
      dragYRef.current = 0;
      setDragY(0);
    };

    const onMove = (event) => {
      if (!activeRef.current || event.touches.length !== 1) return;
      const dy = event.touches[0].clientY - startYRef.current;
      if (dy <= 0) {
        if (dragYRef.current !== 0) {
          dragYRef.current = 0;
          setDragY(0);
        }
        return;
      }
      // Claim the gesture so Chrome doesn’t pull-to-refresh the page.
      event.preventDefault();
      dragYRef.current = dy;
      setDragY(dy);
    };

    const onEnd = () => {
      if (!activeRef.current) return;
      activeRef.current = false;
      const finalY = dragYRef.current;
      dragYRef.current = 0;
      if (finalY >= DISMISS_DRAG_PX) {
        setDragY(0);
        onClose();
        return;
      }
      setDragY(0);
    };

    handle.addEventListener('touchstart', onStart, { passive: true });
    handle.addEventListener('touchmove', onMove, { passive: false });
    handle.addEventListener('touchend', onEnd);
    handle.addEventListener('touchcancel', onEnd);
    return () => {
      handle.removeEventListener('touchstart', onStart);
      handle.removeEventListener('touchmove', onMove);
      handle.removeEventListener('touchend', onEnd);
      handle.removeEventListener('touchcancel', onEnd);
    };
  }, [onClose]);

  const panelStyle = {
    transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
    transition: dragY > 0 ? 'none' : 'transform 0.2s ease-out',
    touchAction: 'pan-y',
  };

  return { panelRef, panelStyle, dragY };
}

function SheetHandle({ children = null, label = 'Drag down to close' }) {
  return (
    <div
      data-sheet-handle
      className="shrink-0 select-none"
      style={{ touchAction: 'none' }}
      aria-label={label}
    >
      <div className="flex justify-center pt-3 pb-1 sm:hidden">
        <span className="w-12 h-1.5 rounded-full bg-[#C4B5A5] dark:bg-[#4b5168]" />
      </div>
      {children}
    </div>
  );
}

/** Shared shell: locks page scroll + swipe-down dismiss (blocks pull-to-refresh). */
function BottomSheetFrame({
  onClose,
  overlayClassName = sheetOverlayClass,
  panelClassName = '',
  children,
  closeOnBackdrop = true,
}) {
  useBodyScrollLock();
  const { panelRef, panelStyle, dragY } = useSwipeDownToClose(onClose);
  const overlayRef = useRef(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return undefined;

    // Any touchmove on the dimmed backdrop (not the sheet) must not refresh the page.
    const onTouchMove = (event) => {
      const panel = panelRef.current;
      if (panel && panel.contains(event.target)) return;
      event.preventDefault();
    };
    overlay.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => overlay.removeEventListener('touchmove', onTouchMove);
  }, [panelRef]);

  return (
    <div
      ref={overlayRef}
      className={overlayClassName}
      style={{ opacity: dragY > 0 ? Math.max(0.35, 1 - dragY / 420) : undefined }}
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${sheetPanelClass} ${panelClassName}`}
        data-wani-sheet-enter
      >
        {children}
      </div>
    </div>
  );
}

const rangeThumb =
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-[#6B1428] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:relative [&::-webkit-slider-thumb]:z-20 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-[#6B1428]';

function nearestInList(list, raw) {
  if (!list.length) return raw;
  let best = list[0];
  let bestDist = Math.abs(list[0] - raw);
  for (let i = 1; i < list.length; i += 1) {
    const dist = Math.abs(list[i] - raw);
    if (dist < bestDist) {
      best = list[i];
      bestDist = dist;
    }
  }
  return best;
}

function DualRangeCard({
  title,
  valueLabel,
  boundMin,
  boundMax,
  step = 1,
  snapValues = null,
  valueMin,
  valueMax,
  onChangeMin,
  onChangeMax,
  tickMinLabel,
  tickMaxLabel,
}) {
  const lo = Number(valueMin ?? boundMin);
  const hi = Number(valueMax ?? boundMax);
  const span = Math.max(boundMax - boundMin, 1);
  const leftPct = ((lo - boundMin) / span) * 100;
  const rightPct = ((hi - boundMin) / span) * 100;

  const commit = (nextLo, nextHi) => {
    let a = Math.min(nextLo, nextHi);
    let b = Math.max(nextLo, nextHi);
    if (snapValues?.length) {
      a = nearestInList(snapValues, a);
      b = nearestInList(snapValues, b);
      if (a > b) [a, b] = [b, a];
    }
    onChangeMin(String(a));
    onChangeMax(String(b));
  };

  return (
    <div className={`rounded-[22px] bg-white dark:bg-[#1c1f2e] border ${shellBorder} px-4 pt-4 pb-3`}>
      <div className="flex items-start justify-between gap-3 mb-1">
        <p className={`text-[13px] font-semibold ${textMuted}`}>{title}</p>
        <p className={`text-[17px] font-bold ${textHeading} tabular-nums`}>{valueLabel}</p>
      </div>

      <div className="relative h-10 mt-3 mb-1">
        <div className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#EFE6DC] dark:bg-[#2d3148]" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#6B1428]"
          style={{ left: `${leftPct}%`, width: `${Math.max(rightPct - leftPct, 0)}%` }}
        />
        <input
          type="range"
          min={boundMin}
          max={boundMax}
          step={step}
          value={lo}
          aria-label={`${title} minimum`}
          onChange={(e) => commit(Number(e.target.value), hi)}
          className={`absolute inset-0 w-full appearance-none bg-transparent pointer-events-none ${rangeThumb}`}
          style={{ zIndex: lo > hi - step * 2 ? 30 : 20 }}
        />
        <input
          type="range"
          min={boundMin}
          max={boundMax}
          step={step}
          value={hi}
          aria-label={`${title} maximum`}
          onChange={(e) => commit(lo, Number(e.target.value))}
          className={`absolute inset-0 w-full appearance-none bg-transparent pointer-events-none ${rangeThumb}`}
          style={{ zIndex: 25 }}
        />
      </div>

      <div className={`flex justify-between text-[11px] font-medium ${textMuted}`}>
        <span>{tickMinLabel}</span>
        <span>{tickMaxLabel}</span>
      </div>
    </div>
  );
}

function ChipMulti({ options, selected = [], onToggle, equalRow = false, columns = 3, labels = null }) {
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const colClass =
    columns === 5
      ? 'grid-cols-5'
      : columns === 4
        ? 'grid-cols-4'
        : 'grid-cols-3';
    return (
    <div className={equalRow ? `grid ${colClass} gap-1.5` : 'flex flex-wrap gap-2'}>
      {options.map((opt) => {
        const active = selectedSet.has(opt);
        const label = labels?.[opt] || opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            aria-pressed={active}
            title={opt}
            className={`${equalRow ? 'w-full min-h-[40px] px-1 text-[11px] leading-tight truncate' : 'min-h-[42px] px-3.5 text-sm'} rounded-full font-semibold border transition-colors ${
              active
                ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
                : `bg-[#F7F1EA] dark:bg-[#252a3f] ${shellBorder} ${textHeading}`
            }`}
          >
            {label}
          </button>
        );
      })}
      </div>
    );
  }

function ChipSingle({ options, value = '', onChange, includeAny = true }) {
  const items = includeAny ? ['', ...options] : options;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((opt) => {
        const active = value === opt;
        const label = opt || 'Any';
        return (
          <button
            key={label}
            type="button"
            onClick={() => onChange(opt)}
            aria-pressed={active}
            className={`min-h-[40px] px-3.5 rounded-full text-sm font-semibold border transition-colors ${
              active
                ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
                : `bg-[#F7F1EA] dark:bg-[#252a3f] ${shellBorder} ${textHeading}`
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function PrefField({ label, value, onClick, hint, active, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2 ${compact ? 'min-h-[64px] px-3' : 'min-h-[58px] px-4 gap-3'} rounded-[18px] text-left transition-colors border ${
        active
          ? 'border-[#6B1428] bg-[#6B142810] dark:bg-[#E8D5A318]'
          : `bg-[#F7F1EA] dark:bg-[#252a3f] ${shellBorder}`
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className={`text-[11px] font-semibold ${textMuted}`}>{label}</p>
        <p className={`${compact ? 'text-[13px]' : 'text-[15px]'} font-semibold ${textHeading} truncate mt-0.5`}>{value}</p>
        {hint && !compact ? <p className="text-[11px] text-[#9CA3AF] mt-0.5">{hint}</p> : null}
    </div>
      <ChevronRight className={`w-4 h-4 flex-shrink-0 ${textMuted}`} />
    </button>
  );
}

const INCOME_DIAL_LABELS = {
  '': 'Any',
  'Below Rs5L': '₹ <5 L',
  'Rs5L-Rs10L': '₹ 5–10 L',
  'Rs10L-Rs20L': '₹ 10–20 L',
  'Rs20L-Rs50L': '₹ 20–50 L',
  'Rs50L+': '₹ 50 L+',
  'No preference': 'Any',
};

function incomeDisplay(value) {
  if (!value) return 'Any';
  return INCOME_DIAL_LABELS[value] || value;
}

function IncomeDialPicker({ options = [], value, onChange, onDone }) {
  const steps = useMemo(
    () => ['', ...options.filter((o) => o && o !== 'No preference'), 'No preference'],
    [options],
  );
  const safeIndex = Math.max(0, steps.indexOf(value || ''));
  const resolvedIndex = value && steps.includes(value) ? steps.indexOf(value) : safeIndex;

  const startAngle = -135;
  const sweep = 270;
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const r = 88;
  const track = 16;
  const svgRef = useRef(null);
  const dragging = useRef(false);

  const angleForIndex = (i) => {
    if (steps.length <= 1) return startAngle;
    return startAngle + (sweep * i) / (steps.length - 1);
  };

  const polar = (angleDeg) => {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const describeArc = (fromIdx, toIdx) => {
    if (toIdx <= fromIdx) return '';
    const a0 = angleForIndex(fromIdx);
    const a1 = angleForIndex(toIdx);
    const p0 = polar(a0);
    const p1 = polar(a1);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
  };

  const knob = polar(angleForIndex(resolvedIndex));

  const pickFromPointer = (clientX, clientY) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / size;
    const x = (clientX - rect.left) / scale - cx;
    const y = (clientY - rect.top) / scale - cy;
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    let rel = deg - startAngle;
    while (rel < 0) rel += 360;
    while (rel >= 360) rel -= 360;
    if (rel > sweep) {
      rel = rel > sweep + (360 - sweep) / 2 ? 0 : sweep;
    }
    const t = Math.min(1, Math.max(0, rel / sweep));
    const next = Math.round(t * (steps.length - 1));
    const nextVal = steps[next];
    onChange(nextVal === 'No preference' ? 'No preference' : nextVal);
  };

  return (
    <SheetChrome
      title="Select income"
      subtitle="Drag the dial to set a band"
      onClose={onDone}
      footer={<DoneFooter onDone={onDone} label="Confirm income" />}
    >
      <div className="flex flex-col items-center py-2">
        <svg
          ref={svgRef}
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="touch-none select-none cursor-pointer"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pickFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            pickFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => { dragging.current = false; }}
          onPointerCancel={() => { dragging.current = false; }}
        >
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EFE6DC" strokeWidth={track} />
          {resolvedIndex > 0 ? (
            <path d={describeArc(0, resolvedIndex)} fill="none" stroke="#6B1428" strokeWidth={track} strokeLinecap="round" />
            ) : null}
          <circle cx={knob.x} cy={knob.y} r={14} fill="#fff" stroke="#6B1428" strokeWidth={4} />
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            fill="#1A1A1A"
            style={{ fontSize: 26, fontWeight: 700 }}
          >
            {incomeDisplay(steps[resolvedIndex] || '')}
          </text>
          <text
            x={cx}
            y={cy + 22}
            textAnchor="middle"
            fill="#7A5C20"
            style={{ fontSize: 12, fontWeight: 600 }}
          >
            Annual income
          </text>
        </svg>

        <div className="flex flex-wrap justify-center gap-2 mt-2 max-w-sm">
          {steps.map((step) => {
            const active = (steps[resolvedIndex] || '') === step;
            return (
              <button
                key={`inc-${step || 'any'}`}
                type="button"
                onClick={() => onChange(step === 'No preference' ? 'No preference' : step)}
                className={`min-h-[34px] px-3 rounded-full text-xs font-semibold border ${
                  active ? 'bg-[#6B1428] border-[#6B1428] text-white' : `bg-[#F7F1EA] ${shellBorder} ${textHeading}`
                }`}
              >
                {incomeDisplay(step)}
              </button>
            );
          })}
              </div>
          </div>
    </SheetChrome>
  );
}

function SectionLabel({ children, aside }) {
  return (
    <div className="flex items-end justify-between gap-2 px-0.5 mb-2">
      <h3 className={`text-[13px] font-bold tracking-wide uppercase ${textMuted}`}>{children}</h3>
      {aside || null}
          </div>
  );
}

function SheetChrome({ title, subtitle, onClose, children, footer }) {
  return (
    <BottomSheetFrame
      onClose={onClose}
      overlayClassName={sheetOverlayNestedClass}
      panelClassName="bg-white dark:bg-[#141726] shadow-[0_-12px_40px_rgba(0,0,0,0.18)]"
    >
      <SheetHandle>
        <div className={`flex items-start justify-between gap-3 px-5 pt-2 sm:pt-5 pb-3 border-b ${shellBorder}`}>
          <div className="min-w-0">
            <h3 className={`text-lg sm:text-xl font-bold ${textHeading}`}>{title}</h3>
            {subtitle ? <p className={`text-sm ${textMuted} mt-0.5`}>{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#F7F1EA] dark:bg-[#1c1f2e] flex items-center justify-center flex-shrink-0"
            aria-label="Close"
            data-sheet-no-drag
          >
            <X className="w-5 h-5" />
          </button>
          </div>
      </SheetHandle>
      <div
        data-sheet-scroll
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4"
        style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
      >
        {children}
          </div>
      {footer ? (
        <div className={`shrink-0 px-5 py-3 sm:py-4 border-t ${shellBorder} bg-white dark:bg-[#1c1f2e]`}>
          {footer}
        </div>
      ) : null}
    </BottomSheetFrame>
  );
}

function DoneFooter({ onDone, label = 'Save' }) {
  return (
    <button
      type="button"
      onClick={onDone}
      className="w-full min-h-[54px] rounded-full text-white text-base font-semibold"
      style={{ background: PRIMARY_BTN }}
    >
      {label}
    </button>
  );
}

function MultiPicker({
  title,
  options = [],
  selected = [],
  onToggle,
  onDone,
  searchable = false,
  searchPlaceholder = 'Search',
  allowSearchAdd = null,
  allowCustomText = false,
}) {
  const [q, setQ] = useState('');
  const [customText, setCustomText] = useState('');
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const { visible, truncated } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const matched = !needle
      ? options
      : options.filter((o) => String(o).toLowerCase().includes(needle));
    if (matched.length <= LIST_PREVIEW_LIMIT) {
      return { visible: matched, truncated: false };
    }
    return { visible: matched.slice(0, LIST_PREVIEW_LIMIT), truncated: true };
  }, [options, q]);

  const addCustom = () => {
    const next = customText.trim();
    if (!next || selectedSet.has(next)) return;
    onToggle(next);
    setCustomText('');
  };

  return (
    <SheetChrome
      title={title}
      subtitle={selected.length ? `${selected.length} selected` : 'Tap to select one or more'}
      onClose={onDone}
      footer={<DoneFooter onDone={onDone} />}
    >
      {searchable ? (
        <div className="relative mb-3">
          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${textMuted}`} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className={`w-full min-h-[48px] pl-10 pr-3 rounded-2xl bg-[#F7F1EA] dark:bg-[#1c1f2e] border ${shellBorder} text-sm ${textHeading}`}
          />
          </div>
      ) : null}

      {allowSearchAdd ? (
        <div className="mb-3 space-y-2">
          <SearchableSelect
            value=""
            onValueChange={(c) => {
              if (c && !selectedSet.has(c)) onToggle(c);
            }}
            options={allowSearchAdd}
            placeholder="Search and add"
          />
          {allowCustomText ? (
            <div className="flex gap-2">
              <input
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustom();
                  }
                }}
                placeholder="Or type a city name"
                className={`flex-1 min-h-[44px] px-3 rounded-2xl bg-[#F7F1EA] dark:bg-[#1c1f2e] border ${shellBorder} text-sm ${textHeading}`}
              />
              <button
                type="button"
                onClick={addCustom}
                disabled={!customText.trim()}
                className="px-3 rounded-2xl text-sm font-semibold text-white disabled:opacity-40"
                style={{ background: PRIMARY_BTN }}
              >
                <Plus className="w-4 h-4" />
            </button>
          </div>
          ) : null}
        </div>
      ) : null}

      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {selected.map((item) => (
                <button
              key={`sel-${item}`}
                  type="button"
              onClick={() => onToggle(item)}
              className="inline-flex items-center gap-1 rounded-full bg-[#6B1428] text-white text-xs font-semibold px-2.5 py-1.5"
            >
              {item} ×
                </button>
              ))}
            </div>
      ) : null}

      <div className={`rounded-[22px] border ${shellBorder} overflow-hidden divide-y divide-[#F0E7DE] dark:divide-[#2d3148]`}>
        {visible.map((opt) => {
          const active = selectedSet.has(opt);
          return (
                  <button
              key={opt}
                    type="button"
              onClick={() => onToggle(opt)}
              className={`w-full min-h-[56px] px-4 flex items-center justify-between gap-3 text-left transition-colors ${
                active ? SELECTED_ROW : 'bg-white dark:bg-[#1c1f2e]'
              }`}
            >
              <span className={`text-[15px] font-semibold ${textHeading}`}>{opt}</span>
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  active
                    ? 'bg-[#6B1428] border-[#6B1428] text-white'
                    : 'border-[#C9B8A8] dark:border-[#3d4460]'
                }`}
              >
                {active ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : null}
              </span>
                  </button>
          );
        })}
        {!visible.length ? (
          <p className={`px-4 py-6 text-sm ${textMuted}`}>No matches</p>
            ) : null}
        {truncated ? (
          <p className={`px-4 py-3 text-xs ${textMuted}`}>
            Showing top {LIST_PREVIEW_LIMIT}. Type to narrow the list.
          </p>
        ) : null}
          </div>
    </SheetChrome>
  );
}

function countBasic(filters) {
  return (
    (filters.ageMin || filters.ageMax ? 1 : 0) +
    (filters.heightMin || filters.heightMax ? 1 : 0) +
    (filters.income ? 1 : 0) +
    (filters.education?.length || 0) +
    (filters.empStatus?.length || 0) +
    (filters.locations?.length || 0) +
    (filters.invitationCities?.length || 0) +
    (filters.countries?.length || 0) +
    (filters.marital?.length || 0) +
    (filters.workType?.length || 0)
  );
}

function countAdvanced(filters) {
  return (
    (filters.gotra?.length || 0) +
    (filters.kuldevi?.length || 0) +
    (filters.complexion?.length || 0) +
    (filters.bloodGroup?.length || 0) +
    (filters.diet?.length || 0) +
    (filters.smoking ? 1 : 0) +
    (filters.drinking ? 1 : 0) +
    (filters.exercise ? 1 : 0) +
    (filters.hobbies?.length || 0) +
    (filters.familyType?.length || 0)
  );
}

export function FilterModal({
  filters,
  onToggleChip,
  onSingleSelect,
  onRangeChange,
  onClear,
  onClose,
  onShowMatches,
  totalCount,
  options,
  rememberDefault = false,
}) {
  const {
    ageOptions = [],
    heightOptions = [],
    indianCities = [],
    indiaCityNames = [],
    allCountries = [],
    maritalOptions = [],
    educationLevels = [],
    employmentStatusOptions = [],
    workTypeOptions = [],
    incomeRanges = [],
    gotraOptions = [],
    kuldeviOptions = [],
    complexionOptions = [],
    bloodGroupOptions = [],
    dietOptions = [],
    smokingOptions = [],
    drinkingOptions = [],
    exerciseOptions = [],
    hobbiesOptions = [],
    familyTypeOptions = [],
  } = options || {};

  const [tab, setTab] = useState('basic');
  const [remember, setRemember] = useState(rememberDefault);
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(null);
  // Lazy city catalog — avoid building ~4k India names until a city picker opens (low-RAM phones).
  const [lazyIndiaCities, setLazyIndiaCities] = useState([]);

  useEffect(() => {
    setRemember(rememberDefault);
  }, [rememberDefault]);

  useEffect(() => {
    if (picker !== 'locations' && picker !== 'invitationCities') return undefined;
    if (lazyIndiaCities.length || indiaCityNames.length) return undefined;
    let cancelled = false;
    const load = () => {
      if (cancelled) return;
      try {
        setLazyIndiaCities(getIndiaCityNames());
      } catch {
        setLazyIndiaCities(indianCities);
      }
    };
    const ric = typeof window !== 'undefined' && window.requestIdleCallback;
    const id = ric ? window.requestIdleCallback(load, { timeout: 400 }) : window.setTimeout(load, 0);
    return () => {
      cancelled = true;
      if (ric) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, [picker, lazyIndiaCities.length, indiaCityNames.length, indianCities]);

  const citySearchAdd = indiaCityNames.length
    ? indiaCityNames
    : (lazyIndiaCities.length ? lazyIndiaCities : indianCities);

  const basicCount = countBasic(filters);
  const advancedCount = countAdvanced(filters);

  const ageNums = useMemo(
    () => (ageOptions.length ? ageOptions.map(Number) : Array.from({ length: 30 }, (_, i) => 21 + i)),
    [ageOptions],
  );
  const ageBoundMin = ageNums[0];
  const ageBoundMax = ageNums[ageNums.length - 1];

  const heightNums = useMemo(
    () => heightOptions.map((o) => Number(typeof o === 'object' ? o.value : o)).filter((n) => !Number.isNaN(n)),
    [heightOptions],
  );
  const heightBoundMin = heightNums[0] ?? 147;
  const heightBoundMax = heightNums[heightNums.length - 1] ?? 191;
  const heightLabel = (cm) => {
    const hit = heightOptions.find((o) => String(typeof o === 'object' ? o.value : o) === String(cm));
    return hit && typeof hit === 'object' ? hit.label : `${cm} cm`;
  };

  const handleShow = async () => {
    setBusy(true);
    try {
      await onShowMatches(Boolean(remember));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <BottomSheetFrame
      onClose={onClose}
        panelClassName="bg-[#FBF7F2] dark:bg-[#141726] shadow-[0_-16px_48px_rgba(74,13,28,0.16)]"
      >
        <SheetHandle>
          <div className="px-5 pt-2 sm:pt-5 pb-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className={`text-[1.35rem] sm:text-[1.55rem] font-bold leading-tight ${textHeading}`}>
                  Filter for what matters
                </h2>
                <p className={`text-sm mt-1 ${
                  typeof totalCount === 'number' && totalCount === 0
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : typeof totalCount === 'number' && totalCount <= 3
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : textMuted
                }`}>
                  {typeof totalCount !== 'number'
                    ? 'Narrow your search'
                    : totalCount === 0
                      ? 'No profiles match right now — loosen something'
                      : totalCount <= 3
                        ? `Only ${totalCount} profile${totalCount === 1 ? '' : 's'} match — try loosening a filter`
                        : `${totalCount} profiles match right now`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] flex items-center justify-center flex-shrink-0"
                aria-label="Close filters"
                data-sheet-no-drag
                style={{ touchAction: 'manipulation' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </SheetHandle>

        <div className={`shrink-0 px-5 pb-3 border-b ${shellBorder}`}>
          <div className="flex p-1 rounded-full bg-[#EFE6DC] dark:bg-[#252a3f]">
            {[
              { id: 'basic', label: 'Basic filters' },
              { id: 'advanced', label: 'Advanced' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 min-h-[40px] sm:min-h-[42px] px-3 rounded-full text-sm font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-[#1A1A1A] text-white dark:bg-[#e8e9f3] dark:text-[#141726] shadow-sm'
                    : textMuted
                }`}
              >
                {t.label}
                {t.id === 'basic' && basicCount > 0 ? (
                  <span className="ml-1.5 inline-flex min-w-[1.25rem] h-5 px-1 items-center justify-center rounded-full bg-[#6B1428] text-white text-[11px]">
                    {basicCount}
                  </span>
                ) : null}
                {t.id === 'advanced' && advancedCount > 0 ? (
                  <span className="ml-1.5 inline-flex min-w-[1.25rem] h-5 px-1 items-center justify-center rounded-full bg-[#6B1428] text-white text-[11px]">
                    {advancedCount}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div
          data-sheet-scroll
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-3 sm:py-4 space-y-4 sm:space-y-5"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
            {tab === 'basic' ? (
              <>
                <div>
                  <SectionLabel>Age & height</SectionLabel>
                  <div className="space-y-3">
                    <DualRangeCard
                      title="How old are they?"
                      valueLabel={formatRangeSummary(filters.ageMin, filters.ageMax, ageOptions)}
                      boundMin={ageBoundMin}
                      boundMax={ageBoundMax}
                      step={1}
                      snapValues={ageNums}
                      valueMin={filters.ageMin || ageBoundMin}
                      valueMax={filters.ageMax || ageBoundMax}
                      onChangeMin={(v) => onRangeChange?.('ageMin', v)}
                      onChangeMax={(v) => onRangeChange?.('ageMax', v)}
                      tickMinLabel={`${ageBoundMin} yrs`}
                      tickMaxLabel={`${ageBoundMax} yrs`}
                    />
                    <DualRangeCard
                      title="How tall are they?"
                      valueLabel={formatRangeSummary(filters.heightMin, filters.heightMax, heightOptions)}
                      boundMin={heightBoundMin}
                      boundMax={heightBoundMax}
                      step={1}
                      snapValues={heightNums}
                      valueMin={filters.heightMin || heightBoundMin}
                      valueMax={filters.heightMax || heightBoundMax}
                      onChangeMin={(v) => onRangeChange?.('heightMin', v)}
                      onChangeMax={(v) => onRangeChange?.('heightMax', v)}
                      tickMinLabel={heightLabel(heightBoundMin)}
                      tickMaxLabel={heightLabel(heightBoundMax)}
                    />
                  </div>
                </div>

                <div>
                  <SectionLabel>Career</SectionLabel>
                  <div className="space-y-2">
                    <PrefField
                      label="Income"
                      value={incomeDisplay(filters.income || '')}
                      active={Boolean(filters.income)}
                      onClick={() => setPicker('income')}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <PrefField
                        label="Education"
                        value={formatListSummary(filters.education)}
                        active={filters.education?.length}
                        compact
                        onClick={() => setPicker('education')}
                      />
                      <PrefField
                        label="Employment"
                        value={formatListSummary(filters.empStatus)}
                        active={filters.empStatus?.length}
                        compact
                        onClick={() => setPicker('empStatus')}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <SectionLabel>Where they are</SectionLabel>
                  <div className="grid grid-cols-2 gap-2">
                    <PrefField
                      label="Lives / works"
                      value={formatListSummary(filters.locations)}
                      active={filters.locations?.length}
                      compact
                      onClick={() => setPicker('locations')}
                    />
                    <PrefField
                      label="Invitation"
                      value={formatListSummary(filters.invitationCities)}
                      active={filters.invitationCities?.length}
                      compact
                      onClick={() => setPicker('invitationCities')}
                    />
                  </div>
                  <div className="mt-2">
                    <PrefField
                      label="Country"
                      value={formatListSummary(filters.countries)}
                      active={filters.countries?.length}
                      onClick={() => setPicker('countries')}
                    />
                  </div>
                </div>

                <div>
                  <SectionLabel>Marital status</SectionLabel>
                  <ChipMulti
                    options={maritalOptions}
                    selected={filters.marital || []}
                    onToggle={(c) => onToggleChip?.('marital', c)}
                  />
                </div>

                <div>
                  <SectionLabel>Work from</SectionLabel>
                  <ChipMulti
                    options={workTypeOptions}
                    selected={filters.workType || []}
                    onToggle={(c) => onToggleChip?.('workType', c)}
                    equalRow
                    labels={{
                      'Work from Office': 'Office',
                      Hybrid: 'Hybrid',
                      'Work from Home / Remote': 'WFH',
                    }}
                  />
                </div>

                {advancedCount === 0 ? (
                  <button
                    type="button"
                    onClick={() => setTab('advanced')}
                    className={`w-full min-h-[52px] rounded-[18px] border border-dashed ${shellBorder} flex items-center justify-center gap-2 text-sm font-semibold ${textBrand} bg-white/60 dark:bg-[#1c1f2e]/60`}
                  >
                    <Plus className="w-4 h-4" />
                    Add advanced filters
                  </button>
                ) : null}
              </>
            ) : (
              <div className="space-y-5">
                <div>
                  <SectionLabel>Family</SectionLabel>
                  <div className="space-y-3">
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Family type</p>
                      <ChipMulti
                        options={familyTypeOptions}
                        selected={filters.familyType || []}
                        onToggle={(c) => onToggleChip?.('familyType', c)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <PrefField
                        label="Gotra"
                        value={formatListSummary(filters.gotra)}
                        active={filters.gotra?.length}
                        compact
                        onClick={() => setPicker('gotra')}
                      />
                      <PrefField
                        label="Kuldevi"
                        value={formatListSummary(filters.kuldevi)}
                        active={filters.kuldevi?.length}
                        compact
                        onClick={() => setPicker('kuldevi')}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <SectionLabel>Looks & health</SectionLabel>
                  <div className="space-y-3">
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Complexion</p>
                      <ChipMulti
                        options={complexionOptions}
                        selected={filters.complexion || []}
                        onToggle={(c) => onToggleChip?.('complexion', c)}
                      />
                    </div>
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Blood group</p>
                      <ChipMulti
                        options={bloodGroupOptions}
                        selected={filters.bloodGroup || []}
                        onToggle={(c) => onToggleChip?.('bloodGroup', c)}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <SectionLabel>Lifestyle</SectionLabel>
                  <div className="space-y-3">
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Diet</p>
                      <ChipMulti
                        options={dietOptions}
                        selected={filters.diet || []}
                        onToggle={(c) => onToggleChip?.('diet', c)}
                      />
                    </div>
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Smoking</p>
                      <ChipSingle
                        options={smokingOptions}
                        value={filters.smoking || ''}
                        onChange={(v) => onSingleSelect?.('smoking', v)}
                      />
                    </div>
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Drinking</p>
                      <ChipSingle
                        options={drinkingOptions}
                        value={filters.drinking || ''}
                        onChange={(v) => onSingleSelect?.('drinking', v)}
                      />
                    </div>
                    <div>
                      <p className={`text-xs font-semibold mb-2 ${textMuted}`}>Exercise</p>
                      <ChipSingle
                        options={exerciseOptions}
                        value={filters.exercise || ''}
                        onChange={(v) => onSingleSelect?.('exercise', v)}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <SectionLabel>Interests</SectionLabel>
                  <PrefField
                    label="Hobbies"
                    value={formatListSummary(filters.hobbies)}
                    active={filters.hobbies?.length}
                    onClick={() => setPicker('hobbies')}
                  />
                </div>
              </div>
            )}
          </div>

          <div className={`shrink-0 px-5 py-3 sm:py-4 border-t ${shellBorder} bg-[#FBF7F2] dark:bg-[#1c1f2e] space-y-3`}>
          {typeof totalCount === 'number' && totalCount <= 3 && !isFiltersEmpty(filters) ? (
            <div className="rounded-2xl border border-[#E8C9A0] bg-[#FFF8EE] dark:bg-[#2a2418] dark:border-[#5a4a30] px-3.5 py-2.5">
              <p className={`text-xs leading-snug ${textHeading}`}>
                {totalCount === 0
                  ? 'Very tight filters — clear a few fields so people can show up.'
                  : 'Few matches left in this pool. Loosen age, city, or gotra if the list feels empty.'}
              </p>
            </div>
          ) : null}
          <label
              className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3 sm:py-3.5 transition-colors ${
              isFiltersEmpty(filters)
                ? `opacity-50 ${shellBorder}`
                : remember
                    ? 'border-[#6B1428] bg-[#6B142812]'
                    : 'border-[#E8DDD4] dark:border-[#3d4460]'
            }`}
          >
            <input
              type="checkbox"
                className="mt-1 w-5 h-5 accent-[#6B1428]"
              checked={remember && !isFiltersEmpty(filters)}
              disabled={isFiltersEmpty(filters) || busy}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>
                <span className={`block text-sm font-semibold ${textHeading}`}>Remember these filters</span>
                <span className={`block text-xs mt-0.5 ${textMuted}`}>Save for next time under My filters</span>
            </span>
          </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClear}
                className="min-h-[48px] sm:min-h-[54px] px-4 text-sm font-semibold text-[#EF4444]"
              >
              Clear
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleShow}
                className="flex-1 min-h-[48px] sm:min-h-[54px] rounded-full text-white text-base font-semibold disabled:opacity-60"
                style={{ background: PRIMARY_BTN }}
              >
                {busy
                  ? 'Updating…'
                  : typeof totalCount === 'number'
                    ? totalCount === 0
                      ? 'Show anyway'
                      : `Show ${totalCount} matches`
                    : 'Show matches'}
              </button>
            </div>
          </div>
      </BottomSheetFrame>

      {picker === 'locations' ? (
        <MultiPicker
          title="Lives / works in"
          options={[...new Set([...(filters.locations || []), ...indianCities])]}
          selected={filters.locations || []}
          onToggle={(c) => onToggleChip?.('locations', c)}
          onDone={() => setPicker(null)}
          allowSearchAdd={citySearchAdd}
          allowCustomText
        />
      ) : null}
      {picker === 'invitationCities' ? (
        <MultiPicker
          title="Invitation address"
          options={[...new Set([...(filters.invitationCities || []), ...indianCities])]}
          selected={filters.invitationCities || []}
          onToggle={(c) => onToggleChip?.('invitationCities', c)}
          onDone={() => setPicker(null)}
          allowSearchAdd={citySearchAdd}
          allowCustomText
        />
      ) : null}
      {picker === 'countries' ? (
        <MultiPicker
          title="Country"
          options={filters.countries || []}
          selected={filters.countries || []}
          onToggle={(c) => onToggleChip?.('countries', c)}
          onDone={() => setPicker(null)}
          allowSearchAdd={allCountries}
        />
      ) : null}
      {picker === 'education' ? (
        <MultiPicker
          title="Education"
          options={educationLevels}
          selected={filters.education || []}
          onToggle={(c) => onToggleChip?.('education', c)}
          onDone={() => setPicker(null)}
          searchable
        />
      ) : null}
      {picker === 'empStatus' ? (
        <MultiPicker
          title="Employment status"
          options={employmentStatusOptions}
          selected={filters.empStatus || []}
          onToggle={(c) => onToggleChip?.('empStatus', c)}
          onDone={() => setPicker(null)}
        />
      ) : null}
      {picker === 'income' ? (
        <IncomeDialPicker
          options={incomeRanges}
          value={filters.income || ''}
          onChange={(v) => onSingleSelect?.('income', v === 'No preference' ? 'No preference' : v)}
          onDone={() => setPicker(null)}
        />
      ) : null}
      {picker === 'gotra' ? (
        <MultiPicker title="Gotra" options={gotraOptions} selected={filters.gotra || []} onToggle={(c) => onToggleChip?.('gotra', c)} onDone={() => setPicker(null)} searchable />
      ) : null}
      {picker === 'kuldevi' ? (
        <MultiPicker title="Kuldevi" options={kuldeviOptions} selected={filters.kuldevi || []} onToggle={(c) => onToggleChip?.('kuldevi', c)} onDone={() => setPicker(null)} searchable />
      ) : null}
      {picker === 'hobbies' ? (
        <MultiPicker title="Hobbies" options={hobbiesOptions} selected={filters.hobbies || []} onToggle={(c) => onToggleChip?.('hobbies', c)} onDone={() => setPicker(null)} searchable />
      ) : null}
    </>
  );
}

export function MyFiltersPanel({
  filters,
  onClose,
  onChangeFilters,
  onShowMatches,
  onShowAll,
  onForget,
}) {
  const empty = isFiltersEmpty(filters);
  const summary = summarizeFilters(filters);

  return (
    <BottomSheetFrame
      onClose={onClose}
      panelClassName="bg-[#FBF7F2] dark:bg-[#141726] p-5 shadow-xl"
    >
      <SheetHandle>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className={`w-5 h-5 flex-shrink-0 ${textBrand}`} />
              <h3 className={`text-xl font-bold ${textHeading}`}>Saved filters</h3>
            </div>
            <p className={`text-sm ${textMuted} mt-1`}>
              {empty ? 'Nothing remembered yet' : summary}
            </p>
          </div>
          <button type="button" onClick={onClose} className="w-10 h-10 rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] flex items-center justify-center flex-shrink-0" data-sheet-no-drag>
            <X className="w-5 h-5" />
          </button>
        </div>
      </SheetHandle>

      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2" data-sheet-scroll style={{ touchAction: 'pan-y' }}>
        <button
          type="button"
          disabled={empty}
          onClick={onShowMatches}
          className="w-full min-h-[52px] rounded-full text-white text-base font-semibold disabled:opacity-40"
          style={{ background: PRIMARY_BTN }}
        >
          Apply saved filters
        </button>
              <button
                type="button"
          onClick={onChangeFilters}
          className={`w-full min-h-[48px] rounded-full border ${shellBorder} text-sm font-semibold ${textHeading} bg-white dark:bg-[#1c1f2e]`}
              >
          Edit filters
              </button>
              <button
                type="button"
                onClick={onShowAll}
          className={`w-full min-h-[48px] rounded-full text-sm font-semibold ${textMuted}`}
              >
                Show all profiles
              </button>
        {!empty ? (
                <button
                  type="button"
            onClick={onForget}
            className="w-full min-h-[44px] text-sm font-semibold text-[#EF4444]"
                >
            Forget saved filters
                </button>
        ) : null}
            </div>
    </BottomSheetFrame>
  );
}
