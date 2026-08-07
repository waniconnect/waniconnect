import { createBrowserRouter, Navigate } from 'react-router';
import { SplashScreen } from './dashboard/LandingPage';
import { PwaLandingEntry } from './dashboard/PwaLandingEntry';
import { LoginScreen } from './auth/LoginScreen';
import { AdminLoginScreen } from './auth/AdminLoginScreen';
import { StaffLoginScreen } from './auth/StaffLoginScreen';
import { SignupScreen } from './auth/signup/Signup';
import { HomeScreen } from './dashboard/Home';
import { SearchScreen } from './search/Search';
import { MatchesPage } from './matches/MatchesPage';
import { ProfileViewScreen } from './profile/ProfileViewScreen';
import { ChatScreen } from './chat/communication';
import { NotificationsScreen } from './notifications/Notifications';
import { SettingsScreen } from './settings/Settings';
import { ForgotPasswordScreen } from './auth/ForgotPasswordScreen';
import { InviteAcceptScreen } from './auth/InviteAcceptScreen';
import { VerifyEmailScreen } from './auth/VerifyEmailScreen';
import { TermsScreen } from './settings/TermsScreen';
import { PrivacyPolicyScreen } from './settings/PrivacyPolicyScreen';
import { DeleteAccountScreen } from './settings/DeleteAccountScreen';
import { DeleteDataScreen } from './settings/DeleteDataScreen';
import { UsagePolicyScreen } from './settings/UsagePolicyScreen';
import { EditProfileScreen } from './editProfile/EditProfile';
import { PrivateRoute } from './auth/PrivateRoute';
import { ShareProfile } from './profile/ShareProfile';
import { AccessDeniedScreen } from './auth/AccessDeniedScreen';
import { AdminRoute } from './auth/AdminRoute';
import { StaffRoute } from './auth/StaffRoute';
import { CommunityManagerRoute } from './auth/CommunityManagerRoute';
import { ProfileVerificationRoute } from './auth/ProfileVerificationRoute';
import { ProfileVerificationScreen } from './profile/ProfileVerificationScreen';
import { AdminShell } from './admin/AdminShell';
import { AdminDashboardScreen } from './admin/AdminDashboard';
import { AdminUsersScreen } from './admin/AdminUsers';
import { AdminModerationScreen } from './admin/AdminModeration';
import { AdminVerificationsScreen } from './admin/AdminVerifications';
import { AdminStaffScreen } from './admin/AdminStaff';
import { AdminCommunityScreen } from './admin/AdminCommunity';
import { AdminAuditLogsScreen } from './admin/AdminAuditLogs';
import { AdminSettingsScreen } from './admin/AdminSettings';
import { AdminMetricsScreen } from './admin/AdminMetrics';
import { AdminInvitesScreen } from './admin/AdminInvites';
import { AdminRetentionScreen } from './admin/AdminRetention';
import { AdminBugReportsScreen } from './admin/AdminBugReports';
import { AdminFeedbackScreen } from './admin/AdminFeedback';
import { StaffDashboardScreen } from './staff/StaffDashboard';
import { CommunityLoginScreen } from './auth/CommunityLoginScreen';
import { CommunityDashboardScreen } from './community/CommunityDashboard';
import { CommunityProfileViewScreen } from './community/CommunityProfileView';
import { CommunityMatchScreen } from './community/CommunityMatch';
import { CommunityPipelineScreen } from './community/CommunityPipeline';
import { JoinForm } from './community/JoinForm';

export const router = createBrowserRouter([
  // ── Public routes ────────────────────────────────────────────────
  { path: '/',               Component: PwaLandingEntry },
  { path: '/welcome',        Component: SplashScreen },
  { path: '/login',          Component: LoginScreen },
  { path: '/admin/login',    Component: AdminLoginScreen },
  { path: '/staff/login',    Component: StaffLoginScreen },
  { path: '/community/login', Component: CommunityLoginScreen },
  { path: '/join/:slug',     Component: JoinForm },
  { path: '/signup',         Component: SignupScreen },
  { path: '/forgot-password',Component: ForgotPasswordScreen },
  { path: '/verify-email',   Component: VerifyEmailScreen },
  { path: '/invite/:slug',   Component: InviteAcceptScreen },
  { path: '/terms',          Component: TermsScreen },
  { path: '/usage',          Component: UsagePolicyScreen },
  { path: '/privacy',        Component: PrivacyPolicyScreen },
  { path: '/delete-account', Component: DeleteAccountScreen },
  { path: '/delete-data',    Component: DeleteDataScreen },
  { path: '/consumer-terms', Component: TermsScreen },
  { path: '/usage-policy',   Component: UsagePolicyScreen },
  { path: '/share/profile/:slug/:code', Component: ShareProfile },

  // ── Protected routes (JWT required) ─────────────────────────────
  {
    Component: PrivateRoute,
    children: [
      { path: '/profile/verification', Component: ProfileVerificationScreen },
      { path: '/notifications',   Component: NotificationsScreen },
      { path: '/settings',        Component: SettingsScreen },
      { path: '/forbidden',       Component: AccessDeniedScreen },
      { path: '/profile/me/view', Component: ProfileViewScreen },
      { path: '/profile/me/edit', Component: EditProfileScreen },
      {
        Component: ProfileVerificationRoute,
        children: [
          { path: '/home',          Component: HomeScreen },
          { path: '/search',        Component: SearchScreen },
          { path: '/matches',       Component: MatchesPage },
          { path: '/network',       element: <Navigate to="/matches" replace /> },
          { path: '/profile/view',  Component: ProfileViewScreen },
          { path: '/profile/:slug', Component: ProfileViewScreen },
          // One route so list→thread does not remount ChatScreen (white flash).
          { path: '/chat/:id?',     Component: ChatScreen },
        ],
      },
      {
        Component: AdminRoute,
        children: [
          {
            Component: AdminShell,
            children: [
              { path: '/admin', Component: AdminDashboardScreen },
              { path: '/admin/metrics', Component: AdminMetricsScreen },
              { path: '/admin/users', Component: AdminUsersScreen },
              { path: '/admin/moderation', Component: AdminModerationScreen },
              { path: '/admin/bug-reports', Component: AdminBugReportsScreen },
              { path: '/admin/feedback', Component: AdminFeedbackScreen },
              { path: '/admin/verifications', Component: AdminVerificationsScreen },
              { path: '/admin/retention', Component: AdminRetentionScreen },
              { path: '/admin/invites', Component: AdminInvitesScreen },
              { path: '/admin/staff', Component: AdminStaffScreen },
              { path: '/admin/community', Component: AdminCommunityScreen },
              { path: '/admin/audit', Component: AdminAuditLogsScreen },
              { path: '/admin/settings', Component: AdminSettingsScreen },
            ],
          },
        ],
      },
      {
        Component: StaffRoute,
        children: [
          { path: '/staff', Component: StaffDashboardScreen },
        ],
      },
      {
        Component: CommunityManagerRoute,
        children: [
          { path: '/community', Component: CommunityDashboardScreen },
          { path: '/community/match', Component: CommunityMatchScreen },
          { path: '/community/pipeline', Component: CommunityPipelineScreen },
          { path: '/community/profile/:id', Component: CommunityProfileViewScreen },
        ],
      },
    ],
  },
]);
