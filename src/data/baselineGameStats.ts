import type {GameMeta, GameStatEntry} from '../types';
import {computeRankingScore} from '../utils/gameRanking';
import {normalizeSearchText} from '../utils/search';
import {GAMES} from './games';

export const BASELINE_MAX_PLAYS = 3000;
export const BASELINE_MAX_LIKES = 700;

export interface BaselineStat {
  plays: number;
  likes: number;
}

/** Deterministic FNV-1a hash -> [0, 1) seeded PRNG so numbers stay stable across reloads. */
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HIGH_APPEAL_KEYWORDS =
  /fireboy|watergirl|bloxd|minecraft|\b2048\b|tetris|suika|stickman|drift|moto|racing|race|stunt|soccer|football|basketball|billiard|8 ball|pool|chess|caro|mahjong|solitaire|cookie clicker|bubble shooter|zombie|shooter|sniper|mafia|gta|parkour|subway|geometry|among us|rooftop|backflip|subway|highway|traffic|tower defense|kingdom|kart|mario|flappy|snake|ran san|dieu hoa|button-3d|heo|vit|tra sua|blind box|vong quay|spin wheel|flashcard/;

const MEDIUM_APPEAL_KEYWORDS =
  /asmr|slime|soap|wash|clean|spa|pet|cat|dog|makeup|dress|fashion|salon|cook|pizza|burger|cake|coffee|quiz|word|puzzle|escape|maze|arcade|jump|run|battle|arena|duel|fight|boxing|sumo|fishing|golf|ping pong|bowling|arcade|3d/;

/**
 * Estimates relative popularity potential in [0.1, 1.0], strongly prioritizing external web games.
 */
function estimateAppealScore(game: GameMeta): number {
  const isExternal = Boolean(game.externalUrl);
  const hay = normalizeSearchText(`${game.id} ${game.title} ${game.description}`);

  let score = isExternal ? 0.62 : 0.24;

  if (game.featured) score += 0.14;
  if (game.supports4P) score += 0.1;
  else if (game.supports2P || game.category === 'hai-nguoi') score += 0.08;
  if (game.duration.includes('3D') || game.title.includes('3D')) score += 0.07;
  if (game.category === 'lop-hoc') score += 0.05;
  if (game.category === 'asmr') score += 0.04;

  if (HIGH_APPEAL_KEYWORDS.test(hay)) score += 0.18;
  else if (MEDIUM_APPEAL_KEYWORDS.test(hay)) score += 0.08;

  if (isExternal && game.coverImage) score += 0.04;

  return Math.max(0.1, Math.min(1, score));
}

function generateBaselineForGame(game: GameMeta): BaselineStat {
  const rng = mulberry32(hashSeed(`game-vo-tri-baseline-v1:${game.id}`));
  const appeal = estimateAppealScore(game);
  const isExternal = Boolean(game.externalUrl);

  // Shape distribution so top hits approach 2500–3000 plays / 500–700 likes,
  // while external games noticeably outpace smaller internal mini-games.
  const minPlays = isExternal ? 320 : 65;
  const maxPlays = isExternal ? BASELINE_MAX_PLAYS : 1480;

  // Bias with mild randomness weighted toward appeal score
  const jitter = (rng() + rng()) * 0.5; // bell-ish [0, 1]
  const weighted = Math.min(1, Math.max(0, appeal * 0.68 + jitter * 0.36));
  const rawPlays = Math.round(minPlays + (maxPlays - minPlays) * Math.pow(weighted, isExternal ? 1.15 : 1.45));
  const plays = Math.max(1, Math.min(BASELINE_MAX_PLAYS, rawPlays));

  // Realistic like conversion rate (~15% to ~26% of plays), strictly capped at 700
  const likeRate = 0.15 + rng() * 0.11;
  const rawLikes = Math.round(plays * likeRate);
  const likes = Math.max(1, Math.min(BASELINE_MAX_LIKES, rawLikes));

  return {plays, likes};
}

export const BASELINE_GAME_STATS: Record<string, BaselineStat> = Object.fromEntries(
  GAMES.map((game) => [game.id, generateBaselineForGame(game)]),
);

export function mergeGameStatsWithBaseline(
  liveStats: Record<string, GameStatEntry>,
  localPlayCounts: Record<string, number> = {},
): Record<string, GameStatEntry> {
  const merged: Record<string, GameStatEntry> = {};

  for (const game of GAMES) {
    const base = BASELINE_GAME_STATS[game.id] ?? {plays: 0, likes: 0};
    const live = liveStats[game.id];
    const localPlays = localPlayCounts[game.id] ?? 0;
    const realPlays = Math.max(live?.plays ?? 0, localPlays);
    const realLikes = live?.likes ?? 0;
    const plays = base.plays + realPlays;
    const likes = base.likes + realLikes;
    merged[game.id] = {
      gameId: game.id,
      plays,
      likes,
      score: computeRankingScore(plays, likes),
    };
  }

  return merged;
}
