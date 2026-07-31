import { RouterProvider } from 'react-router';
import { router } from './routes';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { PresenceProvider } from '../context/PresenceContext';
import { Toaster } from 'react-hot-toast';
import { InstallPrompt } from './components/InstallPrompt';
import { UpdateNotification } from './components/UpdateNotification';

export default function App() {
  return (
    <AuthProvider>
      <PresenceProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
          <Toaster
            position="bottom-center"
            toastOptions={{ duration: 2500 }}
            containerStyle={{
              bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))',
            }}
          />
          <InstallPrompt />
          <UpdateNotification />
        </ThemeProvider>
      </PresenceProvider>
    </AuthProvider>
  );
}
