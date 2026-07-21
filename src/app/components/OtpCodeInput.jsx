import { useRef } from 'react';

const accentClasses = {
  green: 'focus:border-[#128C7E] focus:ring-[#128C7E]/15',
  maroon: 'focus:border-[#6B1428] focus:ring-[#6B1428]/15',
};

export function OtpCodeInput({
  value,
  onChange,
  onComplete,
  accent = 'maroon',
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] || '');

  const setDigit = (index, nextValue) => {
    const digit = nextValue.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    const joined = next.join('');
    onChange(joined);
    if (digit && index < 5) inputsRef.current[index + 1]?.focus();
    if (joined.length === 6) onComplete?.(joined);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
    if (event.key === 'Enter' && value.length === 6) onComplete?.(value);
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    inputsRef.current[Math.min(pasted.length, 6) - 1]?.focus();
    if (pasted.length === 6) onComplete?.(pasted);
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-3" onPaste={handlePaste}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => { inputsRef.current[index] = node; }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={digit}
          onChange={(event) => setDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          autoFocus={index === 0}
          aria-label={`OTP digit ${index + 1}`}
          className={`h-12 w-full min-w-0 rounded-xl border border-[#D9CCC1] bg-[#FFFCF8] text-center text-xl font-bold text-[#2D1810] outline-none transition-all focus:ring-2 sm:h-14 ${accentClasses[accent] || accentClasses.maroon}`}
        />
      ))}
    </div>
  );
}
