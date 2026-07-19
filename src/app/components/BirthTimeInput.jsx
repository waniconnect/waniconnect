import { useMemo } from 'react';
import { Clock } from 'lucide-react';

const selectCls = 'py-3 px-3 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function parseBirthTime(value) {
  const text = String(value || '').trim();
  const twelveHour = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(text);
  if (twelveHour) {
    return {
      hour: String(Number(twelveHour[1])),
      minute: twelveHour[2],
      meridian: twelveHour[3].toUpperCase(),
    };
  }

  const twentyFourHour = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (twentyFourHour) {
    const hour24 = Number(twentyFourHour[1]);
    return {
      hour: String(hour24 % 12 || 12),
      minute: twentyFourHour[2],
      meridian: hour24 >= 12 ? 'PM' : 'AM',
    };
  }

  return { hour: '', minute: '', meridian: 'AM' };
}

export function BirthTimeInput({ value = '', onChange }) {
  const parsed = useMemo(() => parseBirthTime(value), [value]);

  const update = (part, next) => {
    const updated = { ...parsed, [part]: next };
    if (!next && (part === 'hour' || part === 'minute')) {
      onChange('');
      return;
    }
    if (!updated.hour) updated.hour = '12';
    if (updated.minute === '') updated.minute = '00';
    onChange(`${updated.hour.padStart(2, '0')}:${updated.minute} ${updated.meridian}`);
  };

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
        <select
          value={parsed.hour}
          onChange={(event) => update('hour', event.target.value)}
          className={`${selectCls} w-full pl-9`}
          aria-label="Birth hour"
        >
          <option value="">Hour</option>
          {Array.from({ length: 12 }, (_, index) => String(index + 1)).map((hour) => (
            <option key={hour} value={hour}>{hour}</option>
          ))}
        </select>
      </div>
      <span className="font-semibold text-[#6B7280]">:</span>
      <select
        value={parsed.minute}
        onChange={(event) => update('minute', event.target.value)}
        className={`${selectCls} flex-1`}
        aria-label="Birth minute"
      >
        <option value="">Minute</option>
        {Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0')).map((minute) => (
          <option key={minute} value={minute}>{minute}</option>
        ))}
      </select>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
        {['AM', 'PM'].map((meridian) => (
          <button
            key={meridian}
            type="button"
            onClick={() => update('meridian', meridian)}
            className={`px-3 py-3 text-sm font-semibold transition-colors ${
              parsed.meridian === meridian
                ? 'bg-[#6C5CE7] text-white'
                : 'text-[#6B7280] hover:bg-[#F5F3FF]'
            }`}
          >
            {meridian}
          </button>
        ))}
      </div>
    </div>
  );
}
