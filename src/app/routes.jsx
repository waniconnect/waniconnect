import { createBrowserRouter } from 'react-router';
import { SplashScreen } from './dashboard/LandingPage';
import { LoginScreen } from './auth/LoginScreen';
import { AdminLoginScreen } from './auth/AdminLoginScreen';
import { StaffLoginScreen } from './auth/StaffLoginScreen';
import { SignupScreen } from './auth/signup/Signup';
import { HomeScreen } from './dashboard/Home';
import { SearchScreen } from './search/Search';
import { ProfileViewScreen } from './profile/ProfileViewScreen';
import { ChatScreen } from './chat/communication';
import { NotificationsScreen } from './notifications/Notifications';
import { SettingsScreen } from './settings/Settings';
import { ForgotPasswordScreen } from './auth/ForgotPasswordScreen';
import { InviteAcceptScreen } from './auth/InviteAcceptScreen';
import { TermsScreen } from './settings/TermsScreen';
import { PrivacyPolicyScreen } from './settings/PrivacyPolicyScreen';
import { EditProfileScreen } from './editProfile/EditProfile';
import { ViewProfileScreen } from './editProfile/PreviewProfile';
import { PrivateRoute } from './auth/PrivateRoute';
import { ShareProfile } from './profile/ShareProfile';
import { AccessDeniedScreen } from './auth/AccessDeniedScreen';
import { AdminRoute } from './auth/AdminRoute';
import { StaffRoute } from './auth/StaffRoute';
import { AdminDashboardScreen } from './admin/AdminDashboard';
import { StaffDashboardScreen } from './staff/StaffDashboard';

export const router = createBrowserRouter([
  // ── Public routes ────────────────────────────────────────────────
  { path: '/',               Component: SplashScreen },
  { path: '/login',          Component: LoginScreen },
  { path: '/admin/login',    Component: AdminLoginScreen },
  { path: '/staff/login',    Component: StaffLoginScreen },
  { path: '/signup',         Component: SignupScreen },
  { path: '/forgot-password',Component: ForgotPasswordScreen },
  { path: '/invite/:slug',   Component: InviteAcceptScreen },
  { path: '/terms',          Component: TermsScreen },
  { path: '/privacy',        Component: PrivacyPolicyScreen },
  { path: '/share/profile/:slug/:code', Component: ShareProfile },

  // ── Protected routes (JWT required) ─────────────────────────────
  {
    Component: PrivateRoute,
    children: [
      { path: '/home',            Component: HomeScreen },
      { path: '/search',          Component: SearchScreen },
      { path: '/profile/view',    Component: ProfileViewScreen },
      { path: '/profile/:slug',   Component: ProfileViewScreen },
      { path: '/chat',            Component: ChatScreen },
      { path: '/chat/:id',        Component: ChatScreen },
      { path: '/notifications',   Component: NotificationsScreen },
      { path: '/settings',        Component: SettingsScreen },
      { path: '/forbidden',       Component: AccessDeniedScreen },
      { path: '/profile/me/view', Component: ViewProfileScreen },
      { path: '/profile/me/edit', Component: EditProfileScreen },
      {
        Component: AdminRoute,
        children: [
          { path: '/admin', Component: AdminDashboardScreen },
        ],
      },
      {
        Component: StaffRoute,
        children: [
          { path: '/staff', Component: StaffDashboardScreen },
        ],
      },
    ],
  },
]);
