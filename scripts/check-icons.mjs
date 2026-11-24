import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ICON_PATHS } from '../src/components/icon-paths.ts';

// The 38 icons the app draws (docs/superpowers/specs/2026-11-24-animated-icons-design.md, decision 10).
const NAMES = [
  'add', 'arrow-forward', 'assessment', 'calendar-month', 'call', 'chat', 'check', 'check-circle',
  'chevron-right', 'close', 'contact-emergency', 'desktop', 'directions-walk', 'edit', 'expand-more',
  'group', 'health-and-safety', 'history', 'home', 'location-on', 'lock', 'mail', 'medical-information',
  'medication', 'monitor-heart', 'more', 'notes', 'notifications', 'open-in-full', 'person', 'photo-camera',
  'priority-high', 'remove', 'schedule', 'smartphone', 'visibility', 'visibility-off', 'warning',
];
assert.equal(NAMES.length, 38);
assert.deepEqual(Object.keys(ICON_PATHS).sort(), [...NAMES].sort());

// Every icon is a few stroked paths on Tabler's 24 px grid, without the invisible frame path.
for (const [name, paths] of Object.entries(ICON_PATHS)) {
  assert.ok(paths.length > 0, `${name} has no paths`);
  for (const d of paths) {
    assert.match(d, /^[Mm]/, `${name}: a path does not start with a move`);
    assert.notEqual(d, 'M0 0h24v24H0z', `${name} keeps Tabler's frame path`);
  }
}

// MIT asks for the notice to travel with the copied paths.
const generated = readFileSync('src/components/icon-paths.ts', 'utf8');
assert.match(generated, /MIT License/);
assert.match(generated, /Paweł Kuna/);

// The platform symbol set is gone; every icon comes from ICON_PATHS.
const icon = readFileSync('src/components/icon.tsx', 'utf8');
assert.doesNotMatch(icon, /expo-symbols/);
assert.match(icon, /ICON_PATHS/);

console.log('check:icons ok');
