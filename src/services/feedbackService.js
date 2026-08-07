import api from './api';

export const FEEDBACK_CATEGORIES = [
  { value: 'FEATURE_REQUEST', label: 'Feature request' },
  { value: 'UX_CONFUSING', label: 'Something felt confusing' },
  { value: 'MATCHING_QUALITY', label: 'Matching / Discover quality' },
  { value: 'KUNDALI', label: 'Kundali / compatibility' },
  { value: 'CHAT_EXPERIENCE', label: 'Chat experience' },
  { value: 'PRIVACY_TRUST', label: 'Privacy or trust' },
  { value: 'FAMILY_FLOW', label: 'Family access flow' },
  { value: 'ONBOARDING', label: 'Signup / profile setup' },
  { value: 'PRICING_VALUE', label: 'Pricing or value' },
  { value: 'PRAISE', label: 'Something you loved' },
  { value: 'OTHER', label: 'Something else' },
];

export async function submitProductFeedback(payload) {
  const res = await api.post('/reports/feedback', payload);
  return res.data;
}
