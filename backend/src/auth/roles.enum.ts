export enum Role {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
  CREATOR = 'CREATOR',
  CANDIDATE = 'CANDIDATE',
}

/**
 * Permission matrix:
 *
 * ADMIN     — ban/block/flag users, view audit logs, all of the below
 * STAFF     — bulk create profiles (basic details only), create users
 * CREATOR   — full profile management (steps 1–5), send invites, NO chat
 * CANDIDATE — full profile management (steps 1–5), chat access, accept invites
 */
