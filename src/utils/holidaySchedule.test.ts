import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getActiveHolidayForDate,
  normalizeHolidayTheme,
  resolveEffectiveHolidayTheme,
} from './holidaySchedule';

function d(year: number, month1: number, day: number): Date {
  return new Date(year, month1 - 1, day, 12, 0, 0);
}

test('Christmas and New Year use shorter non-overlapping windows', () => {
  assert.equal(getActiveHolidayForDate(d(2026, 12, 19)), null);
  assert.equal(getActiveHolidayForDate(d(2026, 12, 20))?.id, 'christmas');
  assert.equal(getActiveHolidayForDate(d(2026, 12, 25))?.id, 'christmas');
  assert.equal(getActiveHolidayForDate(d(2026, 12, 26))?.id, 'christmas');
  assert.equal(getActiveHolidayForDate(d(2026, 12, 27))?.id, 'christmas');

  assert.equal(getActiveHolidayForDate(d(2026, 12, 28))?.id, 'new_year');
  assert.equal(getActiveHolidayForDate(d(2026, 12, 31))?.id, 'new_year');
  assert.equal(getActiveHolidayForDate(d(2027, 1, 1))?.id, 'new_year');
  assert.equal(getActiveHolidayForDate(d(2027, 1, 11))?.id, 'new_year');
  assert.equal(getActiveHolidayForDate(d(2027, 1, 12)), null);
});

test('Merged new_year and vietnam themes activate across all their holidays (±7 days)', () => {
  // Tết 2026 is Feb 17; Feb 9 is outside Tết (-8d) so Valentine (-5d) applies
  assert.equal(getActiveHolidayForDate(d(2026, 2, 9))?.id, 'valentine');
  // Feb 17 is peak Tết -> merged into 'new_year'
  assert.equal(getActiveHolidayForDate(d(2026, 2, 17))?.id, 'new_year');
  assert.equal(getActiveHolidayForDate(d(2026, 2, 24))?.id, 'new_year');

  // Giỗ Tổ 2026 (Apr 26), 30/4 (Apr 30), and Quốc khánh 2/9 -> all merged into 'vietnam'
  assert.equal(getActiveHolidayForDate(d(2026, 4, 20))?.id, 'vietnam');
  assert.equal(getActiveHolidayForDate(d(2026, 4, 30))?.id, 'vietnam');
  assert.equal(getActiveHolidayForDate(d(2026, 5, 7))?.id, 'vietnam');
  assert.equal(getActiveHolidayForDate(d(2026, 5, 8)), null);

  assert.equal(getActiveHolidayForDate(d(2026, 8, 26))?.id, 'vietnam');
  assert.equal(getActiveHolidayForDate(d(2026, 9, 9))?.id, 'vietnam');

  // Trung Thu 2026 is Sep 25
  assert.equal(getActiveHolidayForDate(d(2026, 9, 18))?.id, 'mid_autumn');
  assert.equal(getActiveHolidayForDate(d(2026, 10, 2))?.id, 'mid_autumn');

  // Halloween Oct 31
  assert.equal(getActiveHolidayForDate(d(2026, 10, 24))?.id, 'halloween');
  assert.equal(getActiveHolidayForDate(d(2026, 11, 7))?.id, 'halloween');

  // Teachers day Nov 20
  assert.equal(getActiveHolidayForDate(d(2026, 11, 13))?.id, 'teachers_day');
  assert.equal(getActiveHolidayForDate(d(2026, 11, 27))?.id, 'teachers_day');

  // Ordinary summer day
  assert.equal(getActiveHolidayForDate(d(2026, 7, 15)), null);
});

test('normalizeHolidayTheme migrates legacy holiday IDs cleanly', () => {
  assert.equal(normalizeHolidayTheme('tet'), 'new_year');
  assert.equal(normalizeHolidayTheme('hung_kings'), 'vietnam');
  assert.equal(normalizeHolidayTheme('liberation'), 'vietnam');
  assert.equal(normalizeHolidayTheme('national_day'), 'vietnam');
  assert.equal(normalizeHolidayTheme('christmas'), 'christmas');
  assert.equal(normalizeHolidayTheme('unknown'), 'none');
});

test('resolveEffectiveHolidayTheme respects manual override, migration, and auto toggle', () => {
  const xmasDate = d(2026, 12, 26);

  assert.equal(
    resolveEffectiveHolidayTheme({holidayTheme: 'none', autoHolidayTheme: true}, xmasDate),
    'christmas',
  );
  assert.equal(
    resolveEffectiveHolidayTheme({holidayTheme: 'none', autoHolidayTheme: false}, xmasDate),
    'none',
  );
  assert.equal(
    resolveEffectiveHolidayTheme({holidayTheme: 'halloween', autoHolidayTheme: true}, xmasDate),
    'halloween',
  );
  assert.equal(
    resolveEffectiveHolidayTheme({holidayTheme: 'vietnam', autoHolidayTheme: false}, xmasDate),
    'vietnam',
  );
});
