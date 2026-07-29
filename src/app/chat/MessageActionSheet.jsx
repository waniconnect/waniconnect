import { Copy, Reply, SmilePlus, Trash2 } from 'lucide-react';

export function MessageActionSheet({
  open,
  onClose,
  onReact,
  onReply,
  onCopy,
  onDeleteForMe,
  onDeleteForEveryone,
  canDeleteForEveryone,
  reactions,
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[240]">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close message actions"
      />
      <div className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white dark:bg-[#171a24] px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 shadow-2xl">
        <div className="mx-auto mb-4 h-1.5 w-14 rounded-full bg-black/10 dark:bg-white/10" />
        <div className="mb-4 flex flex-wrap gap-2">
          {reactions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onReact(emoji)}
              className="min-w-[48px] h-12 rounded-full border border-[#E8DDD4] dark:border-[#3a4057] bg-[#FBF7F2] dark:bg-[#202330] text-2xl"
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <ActionButton icon={Reply} label="Reply message" onClick={onReply} />
          <ActionButton icon={Copy} label="Copy message" onClick={onCopy} />
          <ActionButton icon={SmilePlus} label="Add reaction" onClick={onClose} />
          <ActionButton icon={Trash2} label="Delete for me" onClick={onDeleteForMe} danger />
          {canDeleteForEveryone ? (
            <ActionButton icon={Trash2} label="Delete for everyone" onClick={onDeleteForEveryone} danger />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-medium ${
        danger
          ? 'bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#2a1d26] dark:text-[#FCA5A5]'
          : 'bg-[#FBF7F2] text-[#4A0D1C] dark:bg-[#202330] dark:text-[#e8e9f3]'
      }`}
    >
      <Icon className="w-5 h-5 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
