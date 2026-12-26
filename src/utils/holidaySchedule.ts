export type HolidayId =
  | 'christmas'
  | 'new_year'
  | 'valentine'
  | 'vietnam'
  | 'mid_autumn'
  | 'halloween'
  | 'teachers_day';

export type HolidayTheme = 'none' | HolidayId;

export interface HolidayDefinition {
  id: HolidayId;
  label: string;
  desc: string;
  swatches: [string, string, string];
  /** Higher wins when distance in days to peak date ties. */
  priority: number;
}

export interface HolidayMatch {
  id: HolidayId;
  definition: HolidayDefinition;
  peakDate: Date;
  windowStart: Date;
  windowEnd: Date;
  distanceDays: number;
}

interface HolidayOccurrenceSpec {
  id: HolidayId;
  daysBefore: number;
  daysAfter: number;
  priority: number;
  getPeakDate: (year: number) => Date | null;
}

export const HOLIDAY_DEFINITIONS: readonly HolidayDefinition[] = [
  {
    id: 'christmas',
    label: 'Giáng Sinh',
    desc: 'Thông xanh & tuyết rơi',
    swatches: ['#f3f6f2', '#1d5a3d', '#be2327'],
    priority: 95,
  },
  {
    id: 'new_year',
    label: 'Năm mới',
    desc: 'Đỏ son, hoa mai & pháo hoa',
    swatches: ['#fbf6ec', '#eab308', '#c4281e'],
    priority: 100,
  },
  {
    id: 'valentine',
    label: 'Valentine',
    desc: 'Hồng phấn & cánh hoa',
    swatches: ['#fff1f4', '#d6336c', '#ff8fab'],
    priority: 40,
  },
  {
    id: 'vietnam',
    label: 'Việt Nam',
    desc: 'Cờ đỏ sao vàng rực rỡ',
    swatches: ['#fcf5f0', '#b91c1c', '#eab308'],
    priority: 85,
  },
  {
    id: 'mid_autumn',
    label: 'Trung Thu',
    desc: 'Trăng rằm & đèn lồng ấm',
    swatches: ['#f4f2fb', '#2f2957', '#f5a623'],
    priority: 80,
  },
  {
    id: 'halloween',
    label: 'Halloween',
    desc: 'Bí ngô cam & đêm tím',
    swatches: ['#f6f2fb', '#3c2559', '#e85d04'],
    priority: 60,
  },
  {
    id: 'teachers_day',
    label: 'Nhà giáo 20/11',
    desc: 'Tri ân mực xanh hoa vàng',
    swatches: ['#f2f8f5', '#1d5b4c', '#d49a2a'],
    priority: 65,
  },
];

export const HOLIDAY_DEFINITION_MAP = new Map<HolidayId, HolidayDefinition>(
  HOLIDAY_DEFINITIONS.map((def) => [def.id, def]),
);

export const VALID_HOLIDAY_THEMES = new Set<HolidayTheme>([
  'none',
  ...HOLIDAY_DEFINITIONS.map((d) => d.id),
]);

const LEGACY_HOLIDAY_MIGRATIONS: Record<string, HolidayId> = {
  tet: 'new_year',
  hung_kings: 'vietnam',
  liberation: 'vietnam',
  national_day: 'vietnam',
};

export function normalizeHolidayTheme(raw: unknown): HolidayTheme {
  if (typeof raw !== 'string') return 'none';
  if (VALID_HOLIDAY_THEMES.has(raw as HolidayTheme)) return raw as HolidayTheme;
  return LEGACY_HOLIDAY_MIGRATIONS[raw] ?? 'none';
}

// Verified Vietnamese lunar festival dates (month is 1-indexed, Gregorian UTC+7 calendar).
const LUNAR_HOLIDAY_DATES: Record<number, {tet: [number, number]; hung_kings: [number, number]; mid_autumn: [number, number]}> = {
  2025: {tet: [1, 29], hung_kings: [4, 7], mid_autumn: [10, 6]},
  2026: {tet: [2, 17], hung_kings: [4, 26], mid_autumn: [9, 25]},
  2027: {tet: [2, 6], hung_kings: [4, 16], mid_autumn: [9, 15]},
  2028: {tet: [1, 26], hung_kings: [4, 4], mid_autumn: [10, 3]},
  2029: {tet: [2, 13], hung_kings: [4, 23], mid_autumn: [9, 22]},
  2030: {tet: [2, 2], hung_kings: [4, 12], mid_autumn: [9, 12]},
};

function makeLocalNoon(year: number, month1: number, day: number): Date {
  return new Date(year, month1 - 1, day, 12, 0, 0, 0);
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function diffDays(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / 86_400_000);
}

/**
 * Fallback lunar-to-Gregorian lookup for years outside the verified table,
 * using Intl Chinese lunar calendar formatter (matches Vietnam on nearly all years).
 */
function findLunarDateViaIntl(year: number, targetMonth: number, targetDay: number): Date | null {
  try {
    const formatter = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
      timeZone: 'Asia/Ho_Chi_Minh',
      month: 'numeric',
      day: 'numeric',
    });
    const startMonth = targetMonth === 1 ? 1 : Math.max(1, targetMonth);
    const start = makeLocalNoon(year, startMonth, 1);
    for (let offset = 0; offset < 70; offset++) {
      const candidate = addDays(start, offset);
      if (candidate.getFullYear() !== year) continue;
      const parts = formatter.formatToParts(candidate);
      const mVal = parts.find((p) => p.type === 'month')?.value;
      const dVal = Number(parts.find((p) => p.type === 'day')?.value);
      if (mVal === String(targetMonth) && dVal === targetDay) {
        return candidate;
      }
    }
    return null;
  } catch {
    return null;
  }
}

const HOLIDAY_OCCURRENCES: readonly HolidayOccurrenceSpec[] = [
  // Christmas (shorter window: Dec 20 – Dec 27)
  {
    id: 'christmas',
    daysBefore: 5,
    daysAfter: 2,
    priority: 95,
    getPeakDate: (year) => makeLocalNoon(year, 12, 25),
  },
  // Solar New Year (15 days: Dec 28 – Jan 11, starts right after Christmas)
  {
    id: 'new_year',
    daysBefore: 4,
    daysAfter: 10,
    priority: 90,
    getPeakDate: (year) => makeLocalNoon(year, 1, 1),
  },
  // Lunar New Year / Tết Nguyên Đán (±7 days) -> merged into "new_year"
  {
    id: 'new_year',
    daysBefore: 7,
    daysAfter: 7,
    priority: 100,
    getPeakDate: (year) => {
      const verified = LUNAR_HOLIDAY_DATES[year]?.tet;
      return verified ? makeLocalNoon(year, verified[0], verified[1]) : findLunarDateViaIntl(year, 1, 1);
    },
  },
  // Valentine (±7 days)
  {
    id: 'valentine',
    daysBefore: 7,
    daysAfter: 7,
    priority: 40,
    getPeakDate: (year) => makeLocalNoon(year, 2, 14),
  },
  // Giỗ Tổ Hùng Vương (±7 days) -> merged into "vietnam"
  {
    id: 'vietnam',
    daysBefore: 7,
    daysAfter: 7,
    priority: 75,
    getPeakDate: (year) => {
      const verified = LUNAR_HOLIDAY_DATES[year]?.hung_kings;
      return verified ? makeLocalNoon(year, verified[0], verified[1]) : findLunarDateViaIntl(year, 3, 10);
    },
  },
  // 30/4 – 1/5 (±7 days) -> merged into "vietnam"
  {
    id: 'vietnam',
    daysBefore: 7,
    daysAfter: 7,
    priority: 82,
    getPeakDate: (year) => makeLocalNoon(year, 4, 30),
  },
  // Quốc khánh 2/9 (±7 days) -> merged into "vietnam"
  {
    id: 'vietnam',
    daysBefore: 7,
    daysAfter: 7,
    priority: 85,
    getPeakDate: (year) => makeLocalNoon(year, 9, 2),
  },
  // Trung Thu (±7 days)
  {
    id: 'mid_autumn',
    daysBefore: 7,
    daysAfter: 7,
    priority: 80,
    getPeakDate: (year) => {
      const verified = LUNAR_HOLIDAY_DATES[year]?.mid_autumn;
      return verified ? makeLocalNoon(year, verified[0], verified[1]) : findLunarDateViaIntl(year, 8, 15);
    },
  },
  // Halloween (±7 days)
  {
    id: 'halloween',
    daysBefore: 7,
    daysAfter: 7,
    priority: 60,
    getPeakDate: (year) => makeLocalNoon(year, 10, 31),
  },
  // Teachers' Day 20/11 (±7 days)
  {
    id: 'teachers_day',
    daysBefore: 7,
    daysAfter: 7,
    priority: 65,
    getPeakDate: (year) => makeLocalNoon(year, 11, 20),
  },
];

/**
 * Finds the active holiday whose configured window contains `date`.
 * Checks adjacent years so New Year (Dec 28–Jan 3) wraps cleanly across Dec 31 -> Jan 1.
 * When windows overlap, selects the holiday closest to its peak date (ties broken by priority).
 */
export function getActiveHolidayForDate(date: Date = new Date()): HolidayMatch | null {
  const today = makeLocalNoon(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const baseYear = today.getFullYear();
  let best: (HolidayMatch & {priority: number}) | null = null;

  for (const spec of HOLIDAY_OCCURRENCES) {
    const def = HOLIDAY_DEFINITION_MAP.get(spec.id);
    if (!def) continue;
    for (const year of [baseYear - 1, baseYear, baseYear + 1]) {
      const peak = spec.getPeakDate(year);
      if (!peak) continue;
      const offsetFromPeak = diffDays(today, peak);
      if (offsetFromPeak >= -spec.daysBefore && offsetFromPeak <= spec.daysAfter) {
        const distanceDays = Math.abs(offsetFromPeak);
        if (
          !best ||
          distanceDays < best.distanceDays ||
          (distanceDays === best.distanceDays && spec.priority > best.priority)
        ) {
          best = {
            id: spec.id,
            definition: def,
            peakDate: peak,
            windowStart: addDays(peak, -spec.daysBefore),
            windowEnd: addDays(peak, spec.daysAfter),
            distanceDays,
            priority: spec.priority,
          };
        }
      }
    }
  }

  if (!best) return null;
  const {priority: _priority, ...match} = best;
  return match;
}

export function resolveEffectiveHolidayTheme(
  settings: {holidayTheme: HolidayTheme; autoHolidayTheme?: boolean},
  date: Date = new Date(),
): HolidayTheme {
  const normalized = normalizeHolidayTheme(settings.holidayTheme);
  if (normalized !== 'none') {
    return normalized;
  }
  if (settings.autoHolidayTheme ?? true) {
    return getActiveHolidayForDate(date)?.id ?? 'none';
  }
  return 'none';
}

export function getHolidayLabel(theme: HolidayTheme): string {
  const normalized = normalizeHolidayTheme(theme);
  if (normalized === 'none') return 'Không dùng';
  return HOLIDAY_DEFINITION_MAP.get(normalized)?.label ?? normalized;
}
