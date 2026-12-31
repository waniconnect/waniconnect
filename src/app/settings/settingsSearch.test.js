import {
  filterSettingsSearch,
  normalizeSettingsQuery,
  settingsSearchHref,
} from './settingsSearch';

const catalog = [
  {
    id: 'account',
    section: 'account',
    label: 'Account',
    sublabel: 'Profile, verification, password, and contact',
    keywords: ['password', 'username'],
  },
  {
    id: 'password',
    section: 'account',
    focus: 'password',
    label: 'Change password',
    sublabel: 'Update your login password securely',
    sectionLabel: 'Account',
    keywords: ['पासवर्ड'],
  },
  {
    id: 'privacy',
    section: 'privacy',
    label: 'Privacy',
    sublabel: 'Visibility and photo access',
  },
  {
    id: 'family',
    section: 'family',
    label: 'Family access',
    sublabel: 'Invite a parent or relative',
  },
];

describe('settings search', () => {
  test('normalizes extra spaces and case', () => {
    expect(normalizeSettingsQuery('  Change   Password ')).toBe('change password');
  });

  test('returns no rows until the user types', () => {
    expect(filterSettingsSearch(catalog, '')).toEqual([]);
    expect(filterSettingsSearch(catalog, '   ')).toEqual([]);
  });

  test('matches English labels and nested actions', () => {
    const hits = filterSettingsSearch(catalog, 'pass');
    expect(hits.map((item) => item.id)).toEqual(['account', 'password']);
  });

  test('matches Marathi keywords on the same catalog', () => {
    const hits = filterSettingsSearch(catalog, 'पासवर्ड');
    expect(hits.map((item) => item.id)).toEqual(['password']);
  });

  test('builds a section deep link with an optional focus row', () => {
    expect(settingsSearchHref(catalog[0])).toBe('/settings?section=account');
    expect(settingsSearchHref(catalog[1])).toBe('/settings?section=account&focus=password');
  });
});
