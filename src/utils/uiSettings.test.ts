import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_UI_SETTINGS,
  applyUiSettingsToDocument,
  getGridColumnsClass,
  normalizeUiSettings,
} from './uiSettings';

test('normalizeUiSettings separates uiStyle from holidayTheme and preserves autoHolidayTheme', () => {
  assert.deepEqual(normalizeUiSettings(null), DEFAULT_UI_SETTINGS);
  assert.deepEqual(normalizeUiSettings('invalid'), DEFAULT_UI_SETTINGS);

  const valid = normalizeUiSettings({
    theme: 'dark',
    uiStyle: 'blocky',
    fontScale: 'large',
    gridColumns: 4,
    pageSize: 48,
    reduceMotion: true,
    customCursor: false,
    cursorScale: 1.4,
    classroomDefaultMode: 'game',
    holidayTheme: 'christmas',
    autoHolidayTheme: false,
  });
  assert.deepEqual(valid, {
    theme: 'dark',
    uiStyle: 'blocky',
    fontScale: 'large',
    gridColumns: 4,
    pageSize: 48,
    reduceMotion: true,
    customCursor: false,
    cursorScale: 1.4,
    classroomDefaultMode: 'game',
    holidayTheme: 'christmas',
    autoHolidayTheme: false,
  });

  // All 12 style/color modes remain independent from holidayTheme
  for (const mode of [
    'modern',
    'blocky',
    'retro',
    'red',
    'orange',
    'yellow',
    'green',
    'blue',
    'purple',
    'pink',
    'cyber',
    'rainbow',
  ] as const) {
    const res = normalizeUiSettings({uiStyle: mode, holidayTheme: 'new_year'});
    assert.equal(res.uiStyle, mode);
    assert.equal(res.holidayTheme, 'new_year');
  }

  // Legacy unified holiday stored inside uiStyle and legacy holiday IDs migrate cleanly
  const migratedHoliday = normalizeUiSettings({uiStyle: 'christmas'});
  assert.equal(migratedHoliday.uiStyle, 'modern');
  assert.equal(migratedHoliday.holidayTheme, 'christmas');
  assert.equal(migratedHoliday.autoHolidayTheme, true);

  assert.equal(normalizeUiSettings({holidayTheme: 'tet'}).holidayTheme, 'new_year');
  assert.equal(normalizeUiSettings({holidayTheme: 'hung_kings'}).holidayTheme, 'vietnam');
  assert.equal(normalizeUiSettings({holidayTheme: 'liberation'}).holidayTheme, 'vietnam');
  assert.equal(normalizeUiSettings({holidayTheme: 'national_day'}).holidayTheme, 'vietnam');

  const retroValid = normalizeUiSettings({uiStyle: 'retro', cursorScale: 99});
  assert.equal(retroValid.uiStyle, 'retro');
  assert.equal(retroValid.customCursor, true);
  assert.equal(retroValid.cursorScale, 1.8);

  assert.equal(normalizeUiSettings({cursorScale: 0.1}).cursorScale, 0.7);
  assert.equal(normalizeUiSettings({cursorScale: 1.24}).cursorScale, 1.2);
  assert.equal(normalizeUiSettings({cursorScale: Number.NaN}).cursorScale, 1);

  const partial = normalizeUiSettings({
    theme: 'neon',
    uiStyle: 'unknown_style',
    fontScale: 'compact',
    gridColumns: 99,
    pageSize: 12,
    reduceMotion: 'yes',
    customCursor: 'nope',
    cursorScale: 'big',
    classroomDefaultMode: 'other',
    holidayTheme: 'invalid_holiday',
    autoHolidayTheme: 'yes',
  });
  assert.deepEqual(partial, {
    theme: 'warm',
    uiStyle: 'modern',
    fontScale: 'compact',
    gridColumns: 3,
    pageSize: 12,
    reduceMotion: false,
    customCursor: true,
    cursorScale: 1,
    classroomDefaultMode: 'auto',
    holidayTheme: 'none',
    autoHolidayTheme: true,
  });
});

test('applyUiSettingsToDocument combines chosen uiStyle with effective holiday theme', () => {
  const attrs = new Map<string, string>();
  const styles = new Map<string, string>();
  const classes = new Set<string>();
  const mockDoc = {
    documentElement: {
      classList: {
        toggle: (name: string, force?: boolean) => {
          if (force) classes.add(name);
          else classes.delete(name);
        },
      },
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      style: {
        setProperty: (k: string, v: string) => styles.set(k, v),
      },
    },
  } as unknown as Document;

  // Dec 26 auto-activates Christmas while keeping user's chosen Cyber style
  applyUiSettingsToDocument(
    {
      ...DEFAULT_UI_SETTINGS,
      theme: 'dark',
      uiStyle: 'cyber',
      fontScale: 'large',
      reduceMotion: true,
      cursorScale: 1.5,
      holidayTheme: 'none',
      autoHolidayTheme: true,
    },
    mockDoc,
    new Date(2026, 11, 26, 12, 0, 0),
  );

  assert.equal(classes.has('dark'), true);
  assert.equal(attrs.get('data-theme'), 'dark');
  assert.equal(attrs.get('data-ui-style'), 'cyber');
  assert.equal(attrs.get('data-font-scale'), 'large');
  assert.equal(attrs.get('data-reduce-motion'), 'true');
  assert.equal(attrs.get('data-holiday'), 'christmas');
  assert.equal(styles.get('--custom-cursor-scale'), '1.5');
});

test('getGridColumnsClass returns responsive column utilities for 2, 3, and 4 columns', () => {
  assert.match(getGridColumnsClass(2), /sm:grid-cols-2/);
  assert.doesNotMatch(getGridColumnsClass(2), /lg:grid-cols-3/);
  assert.match(getGridColumnsClass(3), /lg:grid-cols-3/);
  assert.match(getGridColumnsClass(4), /xl:grid-cols-4/);
});
