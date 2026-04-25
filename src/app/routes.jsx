import { createBrowserRouter } from 'react-router';
import { SplashScreen } from './dashboard/LandingPage';
import { LoginScreen } from './auth/LoginScreen';
import { SignupScreen } from './auth/signup/Signup';
import { HomeScreen } from './dashboard/Home';
import { SearchScreen } from './search/Search';
import { ProfileViewScreen } from './profile/ProfileViewScreen';
import { ChatScreen } from './chat/communication';
import { NotificationsScreen } from './notifications/Notifications';
import { SettingsScreen } from './settings/Settings';
import { ForgotPasswordScreen } from './auth/ForgotPasswordScreen';
import { TermsScreen } from './settings/TermsScreen';
import { PrivacyPolicyScreen } from './settings/PrivacyPolicyScreen';
import { EditProfileScreen } from './editProfile/EditProfile';
import { ViewProfileScreen } from './editProfile/PreviewProfile';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: SplashScreen },
  {
    path: '/login',
    Component: LoginScreen },
  {
    path: '/signup',
    Component: SignupScreen },
  {
    path: '/home',
    Component: HomeScreen },
  {
    path: '/search',
    Component: SearchScreen },
  {
    path: '/profile/:id',
    Component: ProfileViewScreen },
  {
    path: '/chat/:id',
    Component: ChatScreen },
  {
    path: '/notifications',
    Component: NotificationsScreen },
  {
    path: '/settings',
    Component: SettingsScreen },
  {
    path: '/forgot-password',
    Component: ForgotPasswordScreen },
  {
    path: '/terms',
    Component: TermsScreen },
  {
    path: '/privacy',
    Component: PrivacyPolicyScreen },
  {
    path: '/profile/me/view',
    Component: ViewProfileScreen },
  {
    path: '/profile/me/edit',
    Component: EditProfileScreen },
]);
