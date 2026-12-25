import {DEFAULT_CLASSROOM_STUDENTS, formatRosterText, parseRosterText} from './classroomLogic';

const ROSTER_STORAGE_KEY = 'gamevotri_classroom_roster_v1';

export function loadClassroomRoster(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [...DEFAULT_CLASSROOM_STUDENTS];
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    if (!raw) return [...DEFAULT_CLASSROOM_STUDENTS];
    const parsed = parseRosterText(raw);
    return parsed.length >= 2 ? parsed : [...DEFAULT_CLASSROOM_STUDENTS];
  } catch {
    return [...DEFAULT_CLASSROOM_STUDENTS];
  }
}

export function saveClassroomRoster(names: ReadonlyArray<string>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ROSTER_STORAGE_KEY, formatRosterText(names));
  } catch {
    // Ignore storage quota errors
  }
}
