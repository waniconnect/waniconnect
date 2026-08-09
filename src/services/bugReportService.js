import api from './api';

export const BUG_REPORT_CATEGORIES = [
  { value: 'CRASH', label: 'App crashes or freezes' },
  { value: 'DISPLAY', label: 'Something looks wrong on screen' },
  { value: 'FEATURE_BROKEN', label: 'A feature is not working' },
  { value: 'ACCOUNT_LOGIN', label: 'Login or account problem' },
  { value: 'PROFILE_PHOTOS', label: 'Profile or photo problem' },
  { value: 'CHAT', label: 'Chat or messaging problem' },
  { value: 'SEARCH_MATCHING', label: 'Search or matching problem' },
  { value: 'PERFORMANCE', label: 'App is slow or laggy' },
  { value: 'OTHER', label: 'Something else' },
];

export const BUG_REPORT_PAGE_AREAS = [
  { value: 'HOME_DISCOVER', label: 'Home / Discover' },
  { value: 'SEARCH', label: 'Search' },
  { value: 'MY_PROFILE', label: 'My profile' },
  { value: 'VIEW_PROFILE', label: 'Viewing someone\'s profile' },
  { value: 'CHAT', label: 'Chat' },
  { value: 'SETTINGS', label: 'Settings' },
  { value: 'AUTH', label: 'Login or signup' },
  { value: 'FAMILY', label: 'Family access' },
  { value: 'NOTIFICATIONS', label: 'Notifications' },
  { value: 'KUNDALI', label: 'Kundali / matching' },
  { value: 'OTHER', label: 'Not sure / Other' },
];

export async function submitBugReport(payload) {
  const res = await api.post('/reports/bug', payload);
  return res.data;
}

export async function presignBugReportPhoto(contentType, fileSizeBytes) {
  const res = await api.post('/upload/bug-report/presign', { contentType, fileSizeBytes });
  return res.data;
}

export async function confirmBugReportPhoto(storageKey) {
  const res = await api.post('/upload/bug-report/confirm', { storageKey });
  return res.data;
}

export async function deleteBugReportPhoto(storageKey) {
  const res = await api.delete('/upload/bug-report', { data: { storageKey } });
  return res.data;
}
