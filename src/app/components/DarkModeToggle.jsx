import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function DarkModeToggle({ bare = false }) {
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      className={
        bare
          ? 'w-10 h-10 flex items-center justify-center rounded-full text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors'
          : 'w-9 h-9 flex items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors'
      }
    >
      {darkMode ? <Sun className="w-7 h-7" strokeWidth={1.7} /> : <Moon className="w-7 h-7" strokeWidth={1.7} />}
    </button>
  );
}
