import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({ darkMode: false, toggleDarkMode: () => {} });

/** Match app canvas + tab bar so Chrome/Android system chrome blends (Instagram-style). */
export const THEME_COLOR_LIGHT = '#FBF7F2';
export const THEME_COLOR_DARK = '#000000';

function syncThemeColorMeta(darkMode) {
  const content = darkMode ? THEME_COLOR_DARK : THEME_COLOR_LIGHT;
  // Chrome Android can stick to a previous theme-color; replace the node so it repaints.
  document.querySelectorAll('meta[name="theme-color"]').forEach((node) => node.remove());
  const meta = document.createElement('meta');
  meta.setAttribute('name', 'theme-color');
  meta.setAttribute('content', content);
  document.head.appendChild(meta);
}

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('wani-dark-mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    const bootSplashVisible = Boolean(document.getElementById('wani-boot-splash'));
    if (darkMode) {
      root.classList.add('dark');
      // Do not paint black under an active cream TWA boot splash (causes a white/black flash).
      if (!bootSplashVisible) {
        document.body.style.backgroundColor = THEME_COLOR_DARK;
        root.style.backgroundColor = THEME_COLOR_DARK;
      }
    } else {
      root.classList.remove('dark');
      document.body.style.backgroundColor = THEME_COLOR_LIGHT;
      root.style.backgroundColor = THEME_COLOR_LIGHT;
    }
    syncThemeColorMeta(darkMode);
    try {
      localStorage.setItem('wani-dark-mode', String(darkMode));
    } catch {}
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
