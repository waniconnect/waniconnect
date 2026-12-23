export enum Role {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
  COMMUNITY_MANAGER = 'COMMUNITY_MANAGER',
  CREATOR = 'CREATOR',
  CANDIDATE = 'CANDIDATE',
  VENDOR = 'VENDOR',
}

/**
 * Permission matrix:
 *
 * ADMIN             — ban/block/flag users, view audit logs, all of the below
 * STAFF             — bulk create profiles (basic details only), create users
 * COMMUNITY_MANAGER — manage referred users, view/edit profiles (with permission), dashboard
 * CREATOR           — full profile management (steps 1–5), send invites, NO chat
 * CANDIDATE         — full profile management (steps 1–5), chat access, accept invites
 * VENDOR            — wedding business listing, enquiry inbox; no matrimony Discover
 */
