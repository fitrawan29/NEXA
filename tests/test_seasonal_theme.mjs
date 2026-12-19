import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SEASONAL_THEMES,
  getActiveSeasonalEvent,
  getWibDateString,
  getMsUntilNextWibMidnight,
} from '../src/utils/seasonalTheme.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../src');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. SKB 3 Menteri 2026 exact dates
const skb2026Cases = [
  ['2026-01-01', 'tahun_baru'],
  ['2026-01-16', 'isra_mikraj'],
  ['2026-02-17', 'imlek'],
  ['2026-03-19', 'nyepi'],
  ['2026-03-20', 'idul_fitri'],
  ['2026-03-21', 'idul_fitri'],
  ['2026-04-03', 'paskah'],
  ['2026-04-05', 'paskah'],
  ['2026-05-01', 'hari_buruh'],
  ['2026-05-14', 'kenaikan'],
  ['2026-05-27', 'idul_adha'],
  ['2026-05-31', 'waisak'],
  ['2026-06-01', 'pancasila'],
  ['2026-06-16', 'tahun_baru_islam'],
  ['2026-08-17', 'kemerdekaan'],
  ['2026-08-25', 'maulid'],
  ['2026-12-25', 'natal'],
];

test('SKB 3 Menteri 2026 dates resolve accurately', () => {
  for (const [ymd, expectedId] of skb2026Cases) {
    const res = getActiveSeasonalEvent({ date: ymd, search: '' });
    assert.ok(res, `Expected theme for ${ymd}`);
    assert.equal(res.id, expectedId, `Date ${ymd} should resolve to ${expectedId}, got ${res.id}`);
    assert.equal(res.isPreview, false);
  }
});

// 2. SKB 3 Menteri 2027 exact dates & conflict resolution
const skb2027Cases = [
  ['2027-01-01', 'tahun_baru'],
  ['2027-01-05', 'isra_mikraj'],
  ['2027-02-06', 'imlek'],
  ['2027-03-08', 'nyepi'],
  ['2027-03-10', 'idul_fitri'],
  ['2027-03-26', 'paskah'],
  ['2027-05-06', 'kenaikan'],
  ['2027-05-17', 'idul_adha'],
  ['2027-05-20', 'waisak'], // SKB Waisak beats Harkitnas on same day
  ['2027-06-06', 'tahun_baru_islam'],
  ['2027-08-15', 'maulid'], // Exact peak beats Kemerdekaan window
  ['2027-08-17', 'kemerdekaan'],
  ['2027-12-25', 'natal'],
  ['2027-12-26', 'isra_mikraj'], // Exact peak Isra Mikraj 1449H beats Natal window
  ['2026-12-31', 'tahun_baru'], // Year wrap
];

test('SKB 3 Menteri 2027 dates & priority conflict resolution', () => {
  for (const [ymd, expectedId] of skb2027Cases) {
    const res = getActiveSeasonalEvent({ date: ymd, search: '' });
    assert.ok(res, `Expected theme for ${ymd}`);
    assert.equal(res.id, expectedId, `Date ${ymd} should resolve to ${expectedId}, got ${res.id}`);
  }
});

// 3. National & Education commemorations
const nationalCases = [
  ['2026-04-21', 'kartini'],
  ['2026-05-02', 'hardiknas'],
  ['2026-05-20', 'harkitnas'],
  ['2026-10-02', 'batik'],
  ['2026-10-28', 'sumpah_pemuda'],
  ['2026-11-10', 'hari_pahlawan'],
  ['2026-11-25', 'hari_guru'],
];

test('National & Education commemorations resolve accurately', () => {
  for (const [ymd, expectedId] of nationalCases) {
    const res = getActiveSeasonalEvent({ date: ymd, search: '' });
    assert.ok(res, `Expected theme for ${ymd}`);
    assert.equal(res.id, expectedId, `Date ${ymd} should resolve to ${expectedId}, got ${res.id}`);
  }
});

// 4. Normal days return null
test('Normal days return null (default NEXA UI untouched)', () => {
  for (const ymd of ['2026-07-15', '2026-09-12', '2026-12-19', '2027-04-10']) {
    assert.equal(getActiveSeasonalEvent({ date: ymd, search: '' }), null, `${ymd} should be null`);
  }
});

// 5. URL query preview override
test('URL query ?seasonal=<id> and ?seasonal=none work deterministically', () => {
  const preview = getActiveSeasonalEvent({ date: '2026-07-15', search: '?seasonal=kemerdekaan' });
  assert.equal(preview?.id, 'kemerdekaan');
  assert.equal(preview?.isPreview, true);

  const disabled = getActiveSeasonalEvent({ date: '2026-08-17', search: '?seasonal=none' });
  assert.equal(disabled, null);

  const unknownFallback = getActiveSeasonalEvent({ date: '2026-08-17', search: '?seasonal=unknown_id' });
  assert.equal(unknownFallback?.id, 'kemerdekaan');
  assert.equal(unknownFallback?.isPreview, false);
});

// 6. WIB timezone conversion check
test('WIB timezone converts UTC late-evening date to next day in Asia/Jakarta', () => {
  // 2026-08-16T18:00:00Z = 2026-08-17 01:00 WIB
  const utcDate = new Date('2026-08-16T18:00:00Z');
  assert.equal(getWibDateString(utcDate), '2026-08-17');
  assert.equal(getActiveSeasonalEvent({ date: utcDate, search: '' })?.id, 'kemerdekaan');
});

// 7. Zero Supabase Footprint & ExamRoom Strict Freeze static audit
test('Zero Supabase footprint and ExamRoom strict freeze', () => {
  const themeSrc = fs.readFileSync(path.join(srcRoot, 'utils/seasonalTheme.js'), 'utf8');
  const motifsSrc = fs.readFileSync(path.join(srcRoot, 'components/SeasonalMotifs.jsx'), 'utf8');
  const examSrc = fs.readFileSync(path.join(srcRoot, 'views/ExamRoom.jsx'), 'utf8');

  for (const [label, content] of [
    ['seasonalTheme.js', themeSrc],
    ['SeasonalMotifs.jsx', motifsSrc],
  ]) {
    const codeWithoutComments = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    assert.ok(!/supabase/i.test(codeWithoutComments), `${label} must not reference Supabase runtime`);
    assert.ok(!/fetchAPI|\bfetch\s*\(/i.test(content), `${label} must not perform network/API calls`);
    assert.ok(!/from\s+['"].*api\.js['"]/.test(content), `${label} must not import api.js`);
  }

  assert.ok(!/SeasonalBanner|seasonalTheme|SeasonalMotifs/.test(examSrc), 'ExamRoom.jsx must stay strictly free of seasonal UI');
});

// 8. Anti-slop palette integrity (all themes have required light/dark tokens and no violet/purple)
test('All seasonal themes have complete light/dark tokens and no violet/purple hues', () => {
  const forbidden = /(violet|purple|lavender|fuchsia|#7c3aed|#8b5cf6|#a855f7|#9333ea)/i;
  for (const [id, t] of Object.entries(SEASONAL_THEMES)) {
    assert.equal(t.id, id);
    assert.ok(t.greeting && t.subtitle && t.motifId, `${id} missing copy or motifId`);
    assert.ok(t.accentLight && t.accentDark && t.secondaryLight && t.secondaryDark, `${id} missing palette tokens`);
    const serialized = JSON.stringify(t);
    assert.ok(!forbidden.test(serialized), `${id} contains forbidden violet/purple hue`);
  }
});

// 9. Automatic multi-year fallback (2028+) without manual annual updates
test('Automatic multi-year fallback resolves 2028+ movable & fixed holidays natively', () => {
  assert.equal(getActiveSeasonalEvent({ date: '2028-01-26', search: '' })?.id, 'imlek');
  assert.equal(getActiveSeasonalEvent({ date: '2028-02-26', search: '' })?.id, 'idul_fitri');
  assert.equal(getActiveSeasonalEvent({ date: '2028-04-14', search: '' })?.id, 'paskah');
  assert.equal(getActiveSeasonalEvent({ date: '2028-04-16', search: '' })?.id, 'paskah');
  assert.equal(getActiveSeasonalEvent({ date: '2028-05-25', search: '' })?.id, 'tahun_baru_islam');
  assert.equal(getActiveSeasonalEvent({ date: '2029-05-10', search: '' })?.id, 'kenaikan');
  assert.equal(getActiveSeasonalEvent({ date: '2028-08-17', search: '' })?.id, 'kemerdekaan');
  assert.equal(getActiveSeasonalEvent({ date: '2028-12-25', search: '' })?.id, 'natal');
});

// 10. WIB midnight auto-switch delay calculation
test('getMsUntilNextWibMidnight calculates exact ms to 00:00:01 WIB', () => {
  // 2026-08-16T16:59:00Z == 2026-08-16 23:59:00 WIB -> 61s (61000ms) until 00:00:01 WIB
  const ms = getMsUntilNextWibMidnight(new Date('2026-08-16T16:59:00Z'));
  assert.equal(ms, 61000);
});

console.log(`\nALL ${passed} SEASONAL THEME TESTS PASSED.`);
