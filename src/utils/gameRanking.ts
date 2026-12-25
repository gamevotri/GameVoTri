import type {GameMeta, GameStatEntry, RankingMode} from '../types';

export const GAME_STAT_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
export const MAX_STAT_COUNTER = 1_000_000_000;
export const LIKE_SCORE_WEIGHT = 3;

export function isValidGameStatId(gameId: string): boolean {
  return GAME_STAT_ID_REGEX.test(gameId);
}

export function computeRankingScore(plays: number, likes: number): number {
  const safePlays = Math.max(0, Math.min(MAX_STAT_COUNTER, Math.floor(plays)));
  const safeLikes = Math.max(0, Math.min(MAX_STAT_COUNTER, Math.floor(likes)));
  return safePlays + safeLikes * LIKE_SCORE_WEIGHT;
}

export function buildLeaderboardEntries(
  games: GameMeta[],
  statsMap: Record<string, GameStatEntry>,
  mode: RankingMode,
  limitCount = 10,
): Array<{game: GameMeta; stat: GameStatEntry; rank: number}> {
  const withStats = games
    .map((game) => {
      const raw = statsMap[game.id];
      if (!raw || (raw.plays <= 0 && raw.likes <= 0)) return null;
      return {
        game,
        stat: {
          gameId: game.id,
          plays: Math.max(0, raw.plays),
          likes: Math.max(0, raw.likes),
          score: computeRankingScore(raw.plays, raw.likes),
        },
      };
    })
    .filter((item): item is {game: GameMeta; stat: GameStatEntry} => item !== null)
    .filter((item) => {
      if (mode === 'plays') return item.stat.plays > 0;
      if (mode === 'likes') return item.stat.likes > 0;
      return item.stat.score > 0;
    });

  withStats.sort((a, b) => {
    if (mode === 'plays') {
      if (b.stat.plays !== a.stat.plays) return b.stat.plays - a.stat.plays;
      if (b.stat.likes !== a.stat.likes) return b.stat.likes - a.stat.likes;
    } else if (mode === 'likes') {
      if (b.stat.likes !== a.stat.likes) return b.stat.likes - a.stat.likes;
      if (b.stat.plays !== a.stat.plays) return b.stat.plays - a.stat.plays;
    } else {
      if (b.stat.score !== a.stat.score) return b.stat.score - a.stat.score;
      if (b.stat.likes !== a.stat.likes) return b.stat.likes - a.stat.likes;
      if (b.stat.plays !== a.stat.plays) return b.stat.plays - a.stat.plays;
    }
    return a.game.title.localeCompare(b.game.title, 'vi');
  });

  return withStats.slice(0, Math.max(0, limitCount)).map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (safe >= 10_000) return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return safe.toLocaleString('vi-VN');
}
