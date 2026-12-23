import { createBrowserRouter, Navigate } from 'react-router';
import { PrivateRoute } from './auth/PrivateRoute';
import { AdminRoute } from './auth/AdminRoute';
import { StaffRoute } from './auth/StaffRoute';
import { CommunityManagerRoute } from './auth/CommunityManagerRoute';
import { ProfileVerificationRoute } from './auth/ProfileVerificationRoute';

/** Route-level code splitting — keep first paint free of admin/chat/signup/etc. */
function lazyScreen(importer, exportName) {
  return async () => {
    const mod = await importer();
    return { Component: mod[exportName] };
  };
}

export const router = createBrowserRouter([
  // ── Public routes ────────────────────────────────────────────────
  { path: '/', lazy: lazyScreen(() => import('./dashboard/PwaLandingEntry'), 'PwaLandingEntry') },
  { path: '/welcome', lazy: lazyScreen(() => import('./dashboard/LandingPage'), 'SplashScreen') },
  { path: '/wani-matrimony', lazy: lazyScreen(() => import('./seo/KeywordLandingPage'), 'WaniMatrimonyPage') },
  { path: '/ladshakhiya-wani-matrimony', lazy: lazyScreen(() => import('./seo/KeywordLandingPage'), 'LadshakhiyaWaniMatrimonyPage') },
  { path: '/sanskruti-parampara', lazy: lazyScreen(() => import('./seo/KeywordLandingPage'), 'SanskrutiParamparaPage') },
  { path: '/ladshakhiya-wani-vivah', lazy: lazyScreen(() => import('./seo/KeywordLandingPage'), 'LadshakhiyaWaniVivahPage') },
  { path: '/wani-vivah', element: <Navigate to="/wani-matrimony" replace /> },
  { path: '/wani-marriage', element: <Navigate to="/wani-matrimony" replace /> },
  { path: '/wani-community', element: <Navigate to="/ladshakhiya-wani-matrimony" replace /> },
  { path: '/wani-matrimony-biodata', element: <Navigate to="/guides/create-biodata" replace /> },
  { path: '/about', element: <Navigate to="/welcome" replace /> },
  { path: '/contact', element: <Navigate to="/welcome" replace /> },
  { path: '/guides/kundali-matching', lazy: lazyScreen(() => import('./seo/GuidePage'), 'KundaliGuidePage') },
  { path: '/guides/create-biodata', lazy: lazyScreen(() => import('./seo/GuidePage'), 'BiodataGuidePage') },
  { path: '/guides/wani-marriage-traditions', lazy: lazyScreen(() => import('./seo/GuidePage'), 'TraditionsGuidePage') },
  { path: '/guides/matrimonial-profile-tips', lazy: lazyScreen(() => import('./seo/GuidePage'), 'ProfileTipsGuidePage') },
  { path: '/guides/privacy-and-verification', lazy: lazyScreen(() => import('./seo/GuidePage'), 'PrivacyGuidePage') },
  { path: '/plans', lazy: lazyScreen(() => import('./plans/PlansPage'), 'PlansPage') },
  { path: '/download_app', lazy: lazyScreen(() => import('./auth/DownloadAppRedirect'), 'DownloadAppRedirect') },
  { path: '/join_group', lazy: lazyScreen(() => import('./auth/JoinGroupRedirect'), 'JoinGroupRedirect') },
  { path: '/login', lazy: lazyScreen(() => import('./auth/LoginScreen'), 'LoginScreen') },
  { path: '/admin/login', lazy: lazyScreen(() => import('./auth/AdminLoginScreen'), 'AdminLoginScreen') },
  { path: '/staff/login', lazy: lazyScreen(() => import('./auth/StaffLoginScreen'), 'StaffLoginScreen') },
  { path: '/community/login', lazy: lazyScreen(() => import('./auth/CommunityLoginScreen'), 'CommunityLoginScreen') },
  { path: '/join/:slug', lazy: lazyScreen(() => import('./community/JoinReferralRedirect'), 'JoinReferralRedirect') },
  { path: '/signup', lazy: lazyScreen(() => import('./auth/signup/Signup'), 'SignupScreen') },
  { path: '/forgot-password', lazy: lazyScreen(() => import('./auth/ForgotPasswordScreen'), 'ForgotPasswordScreen') },
  { path: '/verify-email', lazy: lazyScreen(() => import('./auth/VerifyEmailScreen'), 'VerifyEmailScreen') },
  { path: '/invite/:slug', lazy: lazyScreen(() => import('./auth/InviteAcceptScreen'), 'InviteAcceptScreen') },
  { path: '/terms', lazy: lazyScreen(() => import('./settings/TermsScreen'), 'TermsScreen') },
  { path: '/usage', lazy: lazyScreen(() => import('./settings/UsagePolicyScreen'), 'UsagePolicyScreen') },
  { path: '/child-safety', lazy: lazyScreen(() => import('./settings/ChildSafetyStandardsScreen'), 'ChildSafetyStandardsScreen') },
  { path: '/privacy', lazy: lazyScreen(() => import('./settings/PrivacyPolicyScreen'), 'PrivacyPolicyScreen') },
  { path: '/delete-account', lazy: lazyScreen(() => import('./settings/DeleteAccountScreen'), 'DeleteAccountScreen') },
  { path: '/delete-data', lazy: lazyScreen(() => import('./settings/DeleteDataScreen'), 'DeleteDataScreen') },
  { path: '/consumer-terms', lazy: lazyScreen(() => import('./settings/TermsScreen'), 'TermsScreen') },
  { path: '/usage-policy', lazy: lazyScreen(() => import('./settings/UsagePolicyScreen'), 'UsagePolicyScreen') },
  { path: '/child-safety-standards', lazy: lazyScreen(() => import('./settings/ChildSafetyStandardsScreen'), 'ChildSafetyStandardsScreen') },
  { path: '/share/profile/:slug/:code', lazy: lazyScreen(() => import('./profile/ShareProfile'), 'ShareProfile') },
  { path: '/business', lazy: lazyScreen(() => import('./business/BusinessScreens'), 'BusinessHomeScreen') },
  { path: '/business/login', lazy: lazyScreen(() => import('./business/BusinessScreens'), 'BusinessLoginScreen') },
  { path: '/business/signup', lazy: lazyScreen(() => import('./business/BusinessScreens'), 'BusinessSignupScreen') },
  { path: '/business/invite/:token', lazy: lazyScreen(() => import('./business/BusinessScreens'), 'BusinessSignupScreen') },

  // ── Protected routes (JWT required) ─────────────────────────────
  {
    Component: PrivateRoute,
    children: [
      { path: '/profile/verification', lazy: lazyScreen(() => import('./profile/ProfileVerificationScreen'), 'ProfileVerificationScreen') },
      { path: '/notifications', lazy: lazyScreen(() => import('./notifications/Notifications'), 'NotificationsScreen') },
      { path: '/settings', lazy: lazyScreen(() => import('./settings/Settings'), 'SettingsScreen') },
      { path: '/forbidden', lazy: lazyScreen(() => import('./auth/AccessDeniedScreen'), 'AccessDeniedScreen') },
      { path: '/profile/me/view', lazy: lazyScreen(() => import('./profile/ProfileViewScreen'), 'ProfileViewScreen') },
      { path: '/profile/me/edit', lazy: lazyScreen(() => import('./editProfile/EditProfile'), 'EditProfileScreen') },
      { path: '/business/dashboard', lazy: lazyScreen(() => import('./business/BusinessScreens'), 'BusinessDashboardScreen') },
      {
        Component: ProfileVerificationRoute,
        children: [
          { path: '/home', lazy: lazyScreen(() => import('./dashboard/Home'), 'HomeScreen') },
          { path: '/search', lazy: lazyScreen(() => import('./search/Search'), 'SearchScreen') },
          { path: '/matches', lazy: lazyScreen(() => import('./matches/MatchesPage'), 'MatchesPage') },
          { path: '/network', element: <Navigate to="/matches" replace /> },
          { path: '/profile/view', lazy: lazyScreen(() => import('./profile/ProfileViewScreen'), 'ProfileViewScreen') },
          { path: '/profile/:slug', lazy: lazyScreen(() => import('./profile/ProfileViewScreen'), 'ProfileViewScreen') },
          { path: '/chat/:id?', lazy: lazyScreen(() => import('./chat/communication'), 'ChatScreen') },
          { path: '/wedding', lazy: lazyScreen(() => import('./wedding/WeddingPlannerScreen'), 'WeddingPlannerScreen') },
          { path: '/wedding/plan', lazy: lazyScreen(() => import('./wedding/WeddingPlannerScreen'), 'WeddingPlanScreen') },
          { path: '/wedding/program/:key', lazy: lazyScreen(() => import('./wedding/WeddingPlannerScreen'), 'WeddingProgramScreen') },
          { path: '/wedding/vendors', lazy: lazyScreen(() => import('./wedding/WeddingVendorsScreen'), 'WeddingVendorsScreen') },
          { path: '/wedding/vendors/:id', lazy: lazyScreen(() => import('./wedding/WeddingVendorsScreen'), 'WeddingVendorProfileScreen') },
          { path: '/wedding/inbox', lazy: lazyScreen(() => import('./wedding/WeddingVendorsScreen'), 'WeddingInboxScreen') },
          { path: '/wedding/real-weddings', lazy: lazyScreen(() => import('./wedding/WeddingVendorsScreen'), 'WeddingRealWeddingsScreen') },
        ],
      },
      {
        Component: AdminRoute,
        children: [
          {
            lazy: lazyScreen(() => import('./admin/AdminShell'), 'AdminShell'),
            children: [
              { path: '/admin', lazy: lazyScreen(() => import('./admin/AdminDashboard'), 'AdminDashboardScreen') },
              { path: '/admin/metrics', lazy: lazyScreen(() => import('./admin/AdminMetrics'), 'AdminMetricsScreen') },
              { path: '/admin/users', lazy: lazyScreen(() => import('./admin/AdminUsers'), 'AdminUsersScreen') },
              { path: '/admin/moderation', lazy: lazyScreen(() => import('./admin/AdminModeration'), 'AdminModerationScreen') },
              { path: '/admin/bug-reports', lazy: lazyScreen(() => import('./admin/AdminBugReports'), 'AdminBugReportsScreen') },
              { path: '/admin/feedback', lazy: lazyScreen(() => import('./admin/AdminFeedback'), 'AdminFeedbackScreen') },
              { path: '/admin/verifications', lazy: lazyScreen(() => import('./admin/AdminVerifications'), 'AdminVerificationsScreen') },
              { path: '/admin/retention', lazy: lazyScreen(() => import('./admin/AdminRetention'), 'AdminRetentionScreen') },
              { path: '/admin/invites', lazy: lazyScreen(() => import('./admin/AdminInvites'), 'AdminInvitesScreen') },
              { path: '/admin/vendors', lazy: lazyScreen(() => import('./admin/AdminVendors'), 'AdminVendorsScreen') },
              { path: '/admin/play-early-access', lazy: lazyScreen(() => import('./admin/AdminPlayEarlyAccess'), 'AdminPlayEarlyAccessScreen') },
              { path: '/admin/staff', lazy: lazyScreen(() => import('./admin/AdminStaff'), 'AdminStaffScreen') },
              { path: '/admin/community', lazy: lazyScreen(() => import('./admin/AdminCommunity'), 'AdminCommunityScreen') },
              { path: '/admin/audit', lazy: lazyScreen(() => import('./admin/AdminAuditLogs'), 'AdminAuditLogsScreen') },
              { path: '/admin/settings', lazy: lazyScreen(() => import('./admin/AdminSettings'), 'AdminSettingsScreen') },
            ],
          },
        ],
      },
      {
        Component: StaffRoute,
        children: [
          {
            lazy: lazyScreen(() => import('./staff/StaffShell'), 'StaffShell'),
            children: [
              { path: '/staff', lazy: lazyScreen(() => import('./staff/StaffBulkSignup'), 'StaffBulkSignupScreen') },
              { path: '/staff/lookup', lazy: lazyScreen(() => import('./staff/StaffUserLookup'), 'StaffUserLookupScreen') },
              { path: '/staff/history', lazy: lazyScreen(() => import('./staff/StaffHistory'), 'StaffHistoryScreen') },
              { path: '/staff/account', lazy: lazyScreen(() => import('./staff/StaffAccount'), 'StaffAccountScreen') },
              { path: '/staff/vendors', lazy: lazyScreen(() => import('./staff/StaffVendors'), 'StaffVendorsScreen') },
            ],
          },
        ],
      },
      {
        Component: CommunityManagerRoute,
        children: [
          { path: '/community', lazy: lazyScreen(() => import('./community/CommunityDashboard'), 'CommunityDashboardScreen') },
          { path: '/community/profiles', lazy: lazyScreen(() => import('./community/CommunityProfiles'), 'CommunityProfilesScreen') },
          { path: '/community/match', lazy: lazyScreen(() => import('./community/CommunityMatch'), 'CommunityMatchScreen') },
          { path: '/community/intros', lazy: lazyScreen(() => import('./community/CommunityIntros'), 'CommunityIntrosScreen') },
          { path: '/community/follow-ups', lazy: lazyScreen(() => import('./community/CommunityFollowUps'), 'CommunityFollowUpsScreen') },
          { path: '/community/whatsapp', lazy: lazyScreen(() => import('./community/CommunityWhatsApp'), 'CommunityWhatsAppScreen') },
          { path: '/community/settings', lazy: lazyScreen(() => import('./community/CommunitySettings'), 'CommunitySettingsScreen') },
          { path: '/community/settings/community', lazy: lazyScreen(() => import('./community/CommunitySettings'), 'CommunitySettingsScreen') },
          { path: '/community/settings/team', lazy: lazyScreen(() => import('./community/CommunitySettings'), 'CommunitySettingsScreen') },
          { path: '/community/settings/invite', lazy: lazyScreen(() => import('./community/CommunitySettings'), 'CommunitySettingsScreen') },
          { path: '/community/pipeline', element: <Navigate to="/community/profiles" replace /> },
          { path: '/community/analytics', lazy: lazyScreen(() => import('./community/CommunityAnalytics'), 'CommunityAnalyticsScreen') },
          { path: '/community/profile/:id', lazy: lazyScreen(() => import('./community/CommunityProfileView'), 'CommunityProfileViewScreen') },
        ],
      },
    ],
  },

  // Unknown URLs — real 404 content + noindex (avoids soft-404 SPA shells)
  { path: '*', lazy: lazyScreen(() => import('./seo/NotFoundPage'), 'NotFoundPage') },
]);
