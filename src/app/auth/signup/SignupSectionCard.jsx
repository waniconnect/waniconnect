import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

const brandMaroon = '#6B1428';

export function SignupSectionCard({
  icon: Icon,
  title,
  description,
  summary,
  complete = false,
  defaultOpen = false,
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="relative overflow-visible rounded-2xl border border-[#E8DDD4] bg-white shadow-[0_4px_18px_rgba(61,15,26,0.05)]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
      >
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: complete ? '#DCFCE7' : '#F8ECEF', color: complete ? '#15803D' : brandMaroon }}
        >
          {complete ? <Check className="size-4" /> : <Icon className="size-4" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-bold text-[#1A1A1A]">{title}</span>
            {complete && (
              <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#15803D]">
                Added
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-[#6B7280]">
            {summary || description}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-[#8B735F] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="border-t border-[#F0E7DF] bg-[#FFFCFA] px-4 py-5 sm:px-5">
          {children}
        </div>
      )}
    </section>
  );
}
