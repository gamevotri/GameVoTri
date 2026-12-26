import {
  normalizeHolidayTheme,
  resolveEffectiveHolidayTheme,
  type HolidayTheme,
} from './holidaySchedule';

export type {HolidayTheme} from './holidaySchedule';

export type ThemeMode = 'warm' | 'dark' | 'contrast';
export type UiStyleMode =
  | 'modern'
  | 'blocky'
  | 'retro'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'cyber'
  | 'rainbow';
export type FontScale = 'compact' | 'default' | 'large';
export type GridColumns = 2 | 3 | 4;
export type PageSizeOption = 12 | 24 | 48;
export type ClassroomDefaultMode = 'auto' | 'classroom' | 'game';

export interface UiSettings {
  theme: ThemeMode;
  uiStyle: UiStyleMode;
  fontScale: FontScale;
  gridColumns: GridColumns;
  pageSize: PageSizeOption;
  reduceMotion: boolean;
  customCursor: boolean;
  cursorScale: number;
  classroomDefaultMode: ClassroomDefaultMode;
  holidayTheme: HolidayTheme;
  autoHolidayTheme: boolean;
}

export const UI_SETTINGS_STORAGE_KEY = 'game_vo_tri_ui_settings_v1';
export const CURSOR_SCALE_MIN = 0.7;
export const CURSOR_SCALE_MAX = 1.8;
export const CURSOR_SCALE_STEP = 0.1;

export const DEFAULT_UI_SETTINGS: UiSettings = {
  theme: 'warm',
  uiStyle: 'modern',
  fontScale: 'default',
  gridColumns: 3,
  pageSize: 24,
  reduceMotion: false,
  customCursor: true,
  cursorScale: 1,
  classroomDefaultMode: 'auto',
  holidayTheme: 'none',
  autoHolidayTheme: true,
};

const VALID_THEMES = new Set<ThemeMode>(['warm', 'dark', 'contrast']);
const VALID_UI_STYLES = new Set<UiStyleMode>([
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
]);
const VALID_SCALES = new Set<FontScale>(['compact', 'default', 'large']);
const VALID_COLUMNS = new Set<GridColumns>([2, 3, 4]);
const VALID_PAGE_SIZES = new Set<PageSizeOption>([12, 24, 48]);
const VALID_CLASSROOM_MODES = new Set<ClassroomDefaultMode>(['auto', 'classroom', 'game']);

export function normalizeCursorScale(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return DEFAULT_UI_SETTINGS.cursorScale;
  }
  const clamped = Math.min(CURSOR_SCALE_MAX, Math.max(CURSOR_SCALE_MIN, raw));
  return Math.round(clamped * 10) / 10;
}

export function normalizeUiSettings(raw: unknown): UiSettings {
  if (!raw || typeof raw !== 'object') {
    return {...DEFAULT_UI_SETTINGS};
  }
  const input = raw as Partial<Record<keyof UiSettings | 'uiStyle', unknown>>;
  const rawStyleStr = typeof input.uiStyle === 'string' ? input.uiStyle : '';
  const legacyStyleAsHoliday: HolidayTheme =
    rawStyleStr === 'christmas' || rawStyleStr === 'new_year' ? rawStyleStr : 'none';

  const resolvedUiStyle: UiStyleMode = VALID_UI_STYLES.has(input.uiStyle as UiStyleMode)
    ? (input.uiStyle as UiStyleMode)
    : DEFAULT_UI_SETTINGS.uiStyle;

  const rawHoliday: HolidayTheme = normalizeHolidayTheme(input.holidayTheme);

  const resolvedHoliday: HolidayTheme =
    rawHoliday !== 'none' ? rawHoliday : legacyStyleAsHoliday;

  return {
    theme: VALID_THEMES.has(input.theme as ThemeMode)
      ? (input.theme as ThemeMode)
      : DEFAULT_UI_SETTINGS.theme,
    uiStyle: resolvedUiStyle,
    fontScale: VALID_SCALES.has(input.fontScale as FontScale)
      ? (input.fontScale as FontScale)
      : DEFAULT_UI_SETTINGS.fontScale,
    gridColumns: VALID_COLUMNS.has(input.gridColumns as GridColumns)
      ? (input.gridColumns as GridColumns)
      : DEFAULT_UI_SETTINGS.gridColumns,
    pageSize: VALID_PAGE_SIZES.has(input.pageSize as PageSizeOption)
      ? (input.pageSize as PageSizeOption)
      : DEFAULT_UI_SETTINGS.pageSize,
    reduceMotion:
      typeof input.reduceMotion === 'boolean'
        ? input.reduceMotion
        : DEFAULT_UI_SETTINGS.reduceMotion,
    customCursor:
      typeof input.customCursor === 'boolean'
        ? input.customCursor
        : DEFAULT_UI_SETTINGS.customCursor,
    cursorScale: normalizeCursorScale(input.cursorScale),
    classroomDefaultMode: VALID_CLASSROOM_MODES.has(
      input.classroomDefaultMode as ClassroomDefaultMode,
    )
      ? (input.classroomDefaultMode as ClassroomDefaultMode)
      : DEFAULT_UI_SETTINGS.classroomDefaultMode,
    holidayTheme: resolvedHoliday,
    autoHolidayTheme:
      typeof input.autoHolidayTheme === 'boolean'
        ? input.autoHolidayTheme
        : DEFAULT_UI_SETTINGS.autoHolidayTheme,
  };
}

export function loadUiSettings(): UiSettings {
  if (typeof window === 'undefined') return {...DEFAULT_UI_SETTINGS};
  try {
    const raw = window.localStorage.getItem(UI_SETTINGS_STORAGE_KEY);
    if (!raw) return {...DEFAULT_UI_SETTINGS};
    return normalizeUiSettings(JSON.parse(raw));
  } catch {
    return {...DEFAULT_UI_SETTINGS};
  }
}

export function saveUiSettings(settings: UiSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      UI_SETTINGS_STORAGE_KEY,
      JSON.stringify(normalizeUiSettings(settings)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function resetUiSettings(): UiSettings {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(UI_SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return {...DEFAULT_UI_SETTINGS};
}

export function applyUiSettingsToDocument(
  settings: UiSettings,
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
  now: Date = new Date(),
): void {
  if (!doc) return;
  const root = doc.documentElement;
  const effectiveHoliday = resolveEffectiveHolidayTheme(settings, now);
  root.classList.toggle('dark', settings.theme === 'dark');
  root.setAttribute('data-theme', settings.theme);
  root.setAttribute('data-ui-style', settings.uiStyle);
  root.setAttribute('data-font-scale', settings.fontScale);
  root.setAttribute('data-reduce-motion', settings.reduceMotion ? 'true' : 'false');
  root.setAttribute('data-holiday', effectiveHoliday);
  root.style?.setProperty('--custom-cursor-scale', String(normalizeCursorScale(settings.cursorScale)));
}

export function getGridColumnsClass(columns: GridColumns): string {
  if (columns === 2) {
    return 'grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-10';
  }
  if (columns === 4) {
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8';
  }
  return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9';
}
