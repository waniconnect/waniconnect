import { useState } from 'react';
import { Check, MoreVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { weddingCard, weddingField, weddingHeading, weddingMuted } from './weddingChrome';

export function WeddingProgress({ done = 0, total = 0, label }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      {label ? (
        <div className="flex items-center justify-between gap-3 mb-2">
          <p className={`text-sm ${weddingMuted}`}>{label}</p>
          <p className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] tabular-nums">{done}/{total}</p>
        </div>
      ) : null}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8D5A3]/55">
        <div className="h-full rounded-full bg-[#6B1428] transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function TickBox({ checked, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
        checked ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'border-[#E8DDD4] bg-white'
      }`}
    >
      {checked ? <Check className="w-4 h-4" /> : null}
    </button>
  );
}

export function WeddingChecklistCard({
  title,
  subtitle,
  items,
  titleOf,
  onToggle,
  onEdit,
  onHide,
  addPlaceholder,
  addLabel,
  onAdd,
  editLabel,
  hideLabel,
  qtyLabel,
}) {
  const [draft, setDraft] = useState('');
  const done = items.filter((item) => item.done).length;
  return (
    <section className={`${weddingCard} p-4`}>
      <h2 className={`font-semibold ${weddingHeading}`}>{title}</h2>
      {subtitle ? <p className={`text-xs mt-0.5 ${weddingMuted}`}>{subtitle}</p> : null}
      <div className="mt-3">
        <WeddingProgress done={done} total={items.length} label={`${done}/${items.length}`} />
      </div>
      {onAdd ? (
        <div className="mt-3 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={addPlaceholder}
            className={weddingField}
          />
          <button
            type="button"
            className="min-h-[48px] px-4 rounded-2xl text-sm font-semibold text-white bg-[#6B1428]"
            onClick={async () => {
              if (!draft.trim()) return;
              await onAdd(draft.trim());
              setDraft('');
            }}
          >
            {addLabel}
          </button>
        </div>
      ) : null}
      <ul className="mt-3 divide-y divide-[#E8DDD4]/80 dark:divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <TickBox checked={Boolean(item.done)} onToggle={() => onToggle(item)} />
            <button type="button" onClick={() => onToggle(item)} className="flex-1 min-w-0 text-left">
              <span className={`block text-sm ${item.done ? 'line-through text-[#9A8470]' : weddingHeading}`}>
                {titleOf(item)}
              </span>
              {item.quantity ? <span className={`text-xs ${weddingMuted}`}>{qtyLabel}: {item.quantity}</span> : null}
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#7A5C20]" aria-label={editLabel}>
                  <MoreVertical className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(item)}>{editLabel}</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onHide(item)}>{hideLabel}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
    </section>
  );
}
