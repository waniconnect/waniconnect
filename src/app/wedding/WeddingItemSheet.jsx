import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { weddingBtn, weddingField, weddingGoldBtn, weddingHeading } from './weddingChrome';

export function WeddingItemSheet({
  open,
  title,
  nameLabel,
  qtyLabel,
  saveLabel,
  cancelLabel,
  deleteLabel,
  initialName = '',
  initialQty = '',
  showDelete = false,
  onClose,
  onSave,
  onDelete,
}) {
  const titleId = useId();
  const [name, setName] = useState(initialName);
  const [qty, setQty] = useState(initialQty);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setName(initialName);
    setQty(initialQty || '');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, initialName, initialQty, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const save = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await onSave?.({ title: name.trim(), quantity: qty.trim() });
      onClose?.();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[280] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl bg-[#FDF8F3] dark:bg-card shadow-[0_-16px_48px_rgba(74,13,28,0.18)] pb-[max(1rem,env(safe-area-inset-bottom))]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pt-3 px-5">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D6C8BC] sm:hidden" aria-hidden />
          <div className="flex items-start justify-between gap-3 pb-2">
            <h3 id={titleId} className={`text-[1.25rem] font-bold leading-tight ${weddingHeading}`}>{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#6B7280]"
              aria-label={cancelLabel}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="px-5 pb-5 space-y-3">
          <label className={`block text-sm font-medium ${weddingHeading}`}>
            {nameLabel}
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={`${weddingField} mt-1`}
            />
          </label>
          <label className={`block text-sm font-medium ${weddingHeading}`}>
            {qtyLabel}
            <input
              value={qty}
              onChange={(event) => setQty(event.target.value)}
              className={`${weddingField} mt-1`}
              placeholder={qtyLabel}
            />
          </label>
          <button type="button" className={`${weddingBtn} w-full`} disabled={!name.trim() || busy} onClick={save}>
            {saveLabel}
          </button>
          <button type="button" className={`${weddingGoldBtn} w-full`} onClick={onClose}>
            {cancelLabel}
          </button>
          {showDelete ? (
            <button
              type="button"
              className="w-full min-h-[44px] rounded-full text-sm font-semibold text-[#6B1428]"
              onClick={async () => {
                if (busy) return;
                setBusy(true);
                try {
                  await onDelete?.();
                  onClose?.();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {deleteLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
