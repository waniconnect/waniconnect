import fs from 'fs';
import path from 'path';
import {
  PROFILE_VIEW_FIELD_INVENTORY,
  PROFILE_VIEW_NO_DROP_RULE,
  inventoryFieldCount,
} from './profileViewFieldInventory';

const PROFILE_DIR = path.join(__dirname);

function readRelative(relPath) {
  return fs.readFileSync(path.join(PROFILE_DIR, relPath), 'utf8');
}

function sourceForField(field) {
  const files = field.files?.length ? field.files : ['ProfileViewScreen.jsx'];
  return files.map((rel) => readRelative(rel)).join('\n');
}

describe('Profile View Phase 0 — field inventory (no-drop)', () => {
  it('exports a non-empty inventory and the no-drop rule', () => {
    expect(inventoryFieldCount()).toBeGreaterThan(50);
    expect(PROFILE_VIEW_NO_DROP_RULE).toMatch(/Do not remove/i);
  });

  it('has unique field ids', () => {
    const ids = PROFILE_VIEW_FIELD_INVENTORY.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(PROFILE_VIEW_FIELD_INVENTORY.map((field) => [field.id, field]))(
    'keeps coverage tokens for %s',
    (_id, field) => {
      const source = sourceForField(field);
      const missing = field.tokens.filter((token) => !source.includes(token));
      expect(missing).toEqual([]);
    },
  );
});
