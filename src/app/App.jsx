import { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { router } from './routes';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { PresenceProvider } from '../context/PresenceContext';
import { Toaster } from 'react-hot-toast';
import { InstallPrompt } from './components/InstallPrompt';
import { UpdateNotification } from './components/UpdateNotification';
import { dismissBootSplash } from './utils/dismissBootSplash';
import { SeoProvider } from './components/GlobalSeo';

export default function App() {
  // Failsafe: never leave the TWA HTML boot splash covering deep links
  // (e.g. /invite/:slug) if a screen forgets to dismiss it.
  useEffect(() => {
    const id = window.setTimeout(() => dismissBootSplash(), 2500);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <SeoProvider>
    <AuthProvider>
      <PresenceProvider>
        <ThemeProvider>
          <RouterProvider
            router={router}
            fallbackElement={(
              <div className="min-h-[100dvh] flex items-center justify-center bg-[#FBF7F2] dark:bg-background text-muted-foreground text-sm">
                Loading…
              </div>
            )}
          />
          <Toaster
            position="bottom-center"
            toastOptions={{ duration: 2500 }}
            containerStyle={{
              top: 'calc(env(safe-area-inset-top, 0px) + 4.25rem)',
              bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))',
            }}
          />
          <InstallPrompt />
          <UpdateNotification />
        </ThemeProvider>
      </PresenceProvider>
    </AuthProvider>
    </SeoProvider>
  );
}
