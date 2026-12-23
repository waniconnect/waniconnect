import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const SLOTS = [];
for (let hour = 6; hour <= 22; hour += 1) {
  for (const minute of [0, 30]) {
    if (hour === 22 && minute === 30) continue;
    const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 || 12;
    SLOTS.push({ value, label: `${h12}:${String(minute).padStart(2, '0')} ${suffix}` });
  }
}

export function AppTimeInput({ value = '', onChange, placeholder = 'Select time' }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger className="min-h-[54px] rounded-2xl bg-white dark:bg-card">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {SLOTS.map((slot) => (
          <SelectItem key={slot.value} value={slot.value}>{slot.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
