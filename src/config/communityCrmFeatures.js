/**
 * Community CRM v2 rollout flags (frontend defaults).
 *
 * Runtime flags come from GET /community/crm-features after login.
 * Build-time overrides (optional, for local dev):
 *   REACT_APP_COMMUNITY_CRM_V2_ENABLED=false
 *   REACT_APP_COMMUNITY_CRM_MANUAL_ADD_ENABLED=false
 *   REACT_APP_COMMUNITY_CRM_ANALYTICS_ENABLED=false
 *   REACT_APP_COMMUNITY_CRM_BULK_CRM_ENABLED=false
 *
 * Backend twin: COMMUNITY_CRM_* env vars (restart backend only — no web rebuild).
 */

function envFlagOn(raw, defaultOn) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value) return defaultOn;
  return value !== 'false' && value !== '0' && value !== 'off';
}

export const DEFAULT_COMMUNITY_CRM_FEATURES = {
  v2Enabled: envFlagOn(process.env.REACT_APP_COMMUNITY_CRM_V2_ENABLED, true),
  manualAdd: envFlagOn(process.env.REACT_APP_COMMUNITY_CRM_MANUAL_ADD_ENABLED, true),
  analytics: envFlagOn(process.env.REACT_APP_COMMUNITY_CRM_ANALYTICS_ENABLED, true),
  bulkCrm: envFlagOn(process.env.REACT_APP_COMMUNITY_CRM_BULK_CRM_ENABLED, true),
};

export function mergeCommunityCrmFeatures(apiFlags = {}) {
  const merged = { ...DEFAULT_COMMUNITY_CRM_FEATURES, ...apiFlags };
  if (merged.v2Enabled === false) {
    return {
      ...merged,
      manualAdd: false,
      analytics: false,
      bulkCrm: false,
    };
  }
  return merged;
}

export function isCommunityNavItemVisible(item, features) {
  if (item.feature === 'analytics') return features?.analytics !== false;
  return true;
}

export function filterCommunityNavItems(items, features) {
  return items.filter((item) => isCommunityNavItemVisible(item, features));
}
