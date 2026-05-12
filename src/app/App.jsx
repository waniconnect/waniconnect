import { RouterProvider } from 'react-router';
import { router } from './routes';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { PresenceProvider } from '../context/PresenceContext';
import { Toaster } from 'react-hot-toast';

export default function App() {
  return (
    <AuthProvider>
      <PresenceProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
          <Toaster position="bottom-center" toastOptions={{ duration: 2500 }} />
        </ThemeProvider>
      </PresenceProvider>
    </AuthProvider>
  );
}
