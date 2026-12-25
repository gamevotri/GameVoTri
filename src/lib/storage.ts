export interface GameProgress {
  highScores: Record<string, number>;
  playCounts: Record<string, number>;
  favorites: string[];
  likedGames: string[];
  muted: boolean;
  wheelPresets?: Record<string, string[]>;
}

const STORAGE_KEY = 'game_vo_tri_progress_v1';

const DEFAULT_PROGRESS: GameProgress = {
  highScores: {},
  playCounts: {},
  favorites: [],
  likedGames: [],
  muted: false,
};

export function loadProgress(): GameProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    return {
      highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
      playCounts: parsed.playCounts && typeof parsed.playCounts === 'object' ? parsed.playCounts : {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      likedGames: Array.isArray(parsed.likedGames) ? parsed.likedGames : [],
      muted: Boolean(parsed.muted),
      wheelPresets:
        parsed.wheelPresets && typeof parsed.wheelPresets === 'object'
          ? parsed.wheelPresets
          : undefined,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: GameProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function resetProgress(): GameProgress {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return {...DEFAULT_PROGRESS};
}
