# WaniConnect Discover + Preferences — Pipeline Status

Locked decisions: see Phase 0 section in chat / earlier doc.

## Phase completion (2026-07-28)

| Phase | Status | Notes |
|-------|--------|-------|
| 0 Decisions | Done | Public L2, Discover hub + Focus, EN only |
| 1 Copy clarity | Done | Looking for / Discover / Profile Fit / Saved filters |
| 2 Discover hub | Done | `DiscoverPeopleFeed` photo cards |
| 3 Chrome cleanup | Done | Removed Deck/List dual hero; For you tab |
| 4 Filters Basic/Advanced | Done | Already existed; retitled Discovery filters |
| 5 Profile fit honesty | Done | Soft-tag dimension removed from FE+BE scoring |
| 6 Focus browse | Done | Deck mode hides AppNavbar; Done returns to feed |
| 7 First-visit gate | Done | Soft gate when no filters applied |
| 8 L2 schema+API | Done | `partnerPreferences` Json on profiles + step2 |
| 9 L2 edit UX | Done | `PartnerPreferencesEditor` in Edit Profile |
| 10 Preference fit | Done | `ProfilePreferenceFitCard` + `preferenceFit.js` |
| 11 Publish bridge | Done | “Also save as my partner preferences” in filter sheet |
| 12 Soft expand | Partial | Age ±2 wired; location toggle UI only (no geo expand yet) |
| 13 Polish | Partial | Tests for preferenceFit; MR skipped; Settings deep-link deferred |

## Key files

- `src/app/search/DiscoverPeopleFeed.jsx`
- `src/app/search/Search.jsx`
- `src/app/profile/preferenceFit.js`
- `src/app/profile/PartnerPreferencesEditor.jsx`
- `src/app/profile/ProfilePreferenceFitCard.jsx`
- `backend/prisma/migrations/20260727180000_add_partner_preferences/`
