import { useState } from 'react';
import { Check, MoreVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { weddingCard, weddingField, weddingHeading, weddingMuted } from './weddingChrome';
import { checklistCounts, groupChecklistItems } from './weddingItems';

export function WeddingProgress({ done = 0, total = 0, label }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        {label ? <p className={`text-sm ${weddingMuted}`}>{label}</p> : <span />}
        <p className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] tabular-nums">{done}/{total}</p>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8D5A3]/55">
        <div className="h-full rounded-full bg-[#6B1428] transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function TickBox({ checked, onToggle, label }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      aria-label={label}
      className={`w-7 h-7 rounded-md border-2 flex items-center justify-center shrink-0 ${
        checked ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'border-[#6B1428]/35 bg-white'
      }`}
    >
      {checked ? <Check className="w-4 h-4" strokeWidth={3} /> : null}
    </button>
  );
}

export function WeddingChecklistCard({
  title,
  subtitle,
  items,
  titleOf,
  mr = false,
  onToggle,
  onEdit,
  onDelete,
  addPlaceholder,
  qtyPlaceholder,
  addLabel,
  onAdd,
  editLabel,
  deleteLabel,
  qtyLabel,
  doneLabel,
}) {
  const [draft, setDraft] = useState('');
  const [qty, setQty] = useState('');
  const { done, total } = checklistCounts(items);
  const groups = groupChecklistItems(items, mr);

  return (
    <section className={`${weddingCard} p-4`}>
      {title ? <h2 className={`font-semibold ${weddingHeading}`}>{title}</h2> : null}
      {subtitle ? <p className={`text-xs mt-0.5 ${weddingMuted}`}>{subtitle}</p> : null}
      <div className="mt-3">
        <WeddingProgress done={done} total={total} label={doneLabel} />
      </div>
      {onAdd ? (
        <div className="mt-3 space-y-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={addPlaceholder}
            className={weddingField}
          />
          <div className="flex gap-2">
            <input
              value={qty}
              onChange={(event) => setQty(event.target.value)}
              placeholder={qtyPlaceholder || qtyLabel}
              className={weddingField}
              aria-label={qtyLabel}
            />
            <button
              type="button"
              className="min-h-[48px] px-4 rounded-2xl text-sm font-semibold text-white bg-[#6B1428] shrink-0"
              onClick={async () => {
                if (!draft.trim()) return;
                await onAdd(draft.trim(), qty.trim());
                setDraft('');
                setQty('');
              }}
            >
              {addLabel}
            </button>
          </div>
        </div>
      ) : null}
      <div className="mt-3 space-y-4">
        {groups.map((group) => (
          <div key={group.key}>
            {group.title ? (
              <p className={`text-xs font-semibold uppercase tracking-wide mb-1 ${weddingMuted}`}>{group.title}</p>
            ) : null}
            <ul className="divide-y divide-[#E8DDD4]/80 dark:divide-border">
              {group.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <TickBox
                    checked={Boolean(item.done)}
                    onToggle={() => onToggle(item)}
                    label={titleOf(item)}
                  />
                  <button type="button" onClick={() => onToggle(item)} className="flex-1 min-w-0 text-left">
                    <span className={`block text-sm ${item.done ? 'line-through text-[#9A8470]' : weddingHeading}`}>
                      {titleOf(item)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="min-h-[36px] min-w-[64px] px-2 rounded-xl border border-[#E8DDD4] text-xs font-semibold text-[#6B1428] bg-[#FDF8F3]"
                  >
                    {item.quantity || qtyLabel}
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#7A5C20]"
                        aria-label={editLabel}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(item)}>{editLabel}</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => onEdit(item)}>{deleteLabel}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
