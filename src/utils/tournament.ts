import type {GameMeta} from '../types';

export type TournamentStatus = 'SETUP' | 'PLAYING' | 'FINISHED';
export type TournamentDraftMode = 'random' | 'pick';

export interface PlayerSlotMeta {
  slot: number;
  short: string;
  colorName: string;
  hex: string;
  moveKeys: string;
  actKeys: string;
}

export const PLAYER_SLOT_META: ReadonlyArray<PlayerSlotMeta> = [
  {
    slot: 0,
    short: 'P1',
    colorName: 'Xanh',
    hex: '#2c6a9c',
    moveKeys: 'WASD',
    actKeys: 'Space / E',
  },
  {
    slot: 1,
    short: 'P2',
    colorName: 'Đỏ',
    hex: '#e04626',
    moveKeys: '↑ ↓ ← →',
    actKeys: 'Enter / L',
  },
  {
    slot: 2,
    short: 'P3',
    colorName: 'Lá',
    hex: '#2d8a5e',
    moveKeys: 'IJKL',
    actKeys: 'U / O',
  },
  {
    slot: 3,
    short: 'P4',
    colorName: 'Vàng',
    hex: '#c48312',
    moveKeys: 'TFGH',
    actKeys: 'R / Y',
  },
];

export interface TournamentPlayer {
  id: string;
  slot: number;
  name: string;
  colorHex: string;
  shortLabel: string;
  moveKeys: string;
  actKeys: string;
}

export interface TournamentRound {
  roundIndex: number;
  gameId: string;
  isFourPlayerMode: boolean;
  participantIds: string[];
  status: 'pending' | 'completed';
  rankings: string[] | null;
  isDraw: boolean;
  pointsAwarded: Record<string, number>;
}

export interface TournamentState {
  id: string;
  createdAt: number;
  locked: true;
  status: TournamentStatus;
  draftMode: TournamentDraftMode;
  include2PRotation: boolean;
  players: TournamentPlayer[];
  rounds: TournamentRound[];
  currentRoundIndex: number;
}

export interface TournamentStandingRow {
  player: TournamentPlayer;
  rank: number;
  totalPoints: number;
  wins: number;
  matchesPlayed: number;
  roundPoints: Array<number | null>;
}

export interface DetectedMatchResult {
  /** Player indices ordered from 1st place to last within the active participant list */
  orderedParticipantIndices: number[];
  isDraw?: boolean;
  summary?: string;
}

const STORAGE_KEY = 'gamevotri_tournament_v1';

export function isTournamentEligibleGame(game: GameMeta): boolean {
  if (game.externalUrl) return false;
  return Boolean(game.supports4P || game.supports2P || game.category === 'hai-nguoi');
}

export function isFourPlayerCapableGame(game: GameMeta): boolean {
  return Boolean(game.supports4P);
}

export function getTournamentGamePool(
  games: ReadonlyArray<GameMeta>,
  playerCount: number,
  include2PRotation = true,
): GameMeta[] {
  const eligible = games.filter(isTournamentEligibleGame);
  if (playerCount <= 2) {
    return eligible;
  }
  if (!include2PRotation) {
    return eligible.filter(isFourPlayerCapableGame);
  }
  return eligible;
}

export function pickRandomTournamentGames(
  pool: ReadonlyArray<GameMeta>,
  count: number,
  rng: () => number = Math.random,
): string[] {
  if (pool.length === 0 || count <= 0) return [];
  const safeCount = Math.max(1, Math.min(20, Math.round(count)));
  const result: string[] = [];

  while (result.length < safeCount) {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    for (const g of shuffled) {
      if (result.length >= safeCount) break;
      result.push(g.id);
    }
  }

  return result;
}

export function generateRotatingPairings(
  playerIds: ReadonlyArray<string>,
  neededPairCount: number,
): Array<[string, string]> {
  if (playerIds.length < 2 || neededPairCount <= 0) return [];
  if (playerIds.length === 2) {
    return Array.from({length: neededPairCount}, () => [playerIds[0], playerIds[1]]);
  }

  // Generate all unique pairs in round-robin balanced order
  const allPairs: Array<[string, string]> = [];
  const list = [...playerIds];
  if (list.length % 2 === 1) {
    list.push('__BYE__');
  }
  const n = list.length;
  const half = n / 2;

  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < half; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a !== '__BYE__' && b !== '__BYE__') {
        allPairs.push(round % 2 === 0 ? [a, b] : [b, a]);
      }
    }
    const fixed = list[0];
    const rest = list.slice(1);
    const last = rest.pop()!;
    list.splice(0, list.length, fixed, last, ...rest);
  }

  const out: Array<[string, string]> = [];
  for (let i = 0; i < neededPairCount; i++) {
    out.push(allPairs[i % allPairs.length]);
  }
  return out;
}

export function getPointsForPlacements(participantCount: number): number[] {
  if (participantCount <= 2) return [3, 0];
  if (participantCount === 3) return [3, 1, 0];
  return [3, 2, 1, 0];
}

export function computeMatchPoints(
  participantIds: ReadonlyArray<string>,
  rankings: ReadonlyArray<string>,
  isDraw = false,
): Record<string, number> {
  const awarded: Record<string, number> = {};
  for (const id of participantIds) {
    awarded[id] = 0;
  }

  if (isDraw) {
    for (const id of participantIds) {
      awarded[id] = 1;
    }
    return awarded;
  }

  const table = getPointsForPlacements(participantIds.length);
  rankings.forEach((playerId, idx) => {
    if (playerId in awarded) {
      awarded[playerId] = table[idx] ?? 0;
    }
  });

  return awarded;
}

export function buildLockedPlayers(rawNames: ReadonlyArray<string>): TournamentPlayer[] {
  const clampedCount = Math.max(2, Math.min(4, rawNames.length));
  return Array.from({length: clampedCount}, (_, idx) => {
    const meta = PLAYER_SLOT_META[idx];
    const clean = (rawNames[idx] ?? '').trim();
    return {
      id: `player-${idx + 1}`,
      slot: idx,
      name: clean || `Người chơi ${idx + 1}`,
      colorHex: meta.hex,
      shortLabel: meta.short,
      moveKeys: meta.moveKeys,
      actKeys: meta.actKeys,
    };
  });
}

export function createTournament(params: {
  playerNames: ReadonlyArray<string>;
  gameIds: ReadonlyArray<string>;
  gamesCatalog: ReadonlyArray<GameMeta>;
  draftMode: TournamentDraftMode;
  include2PRotation: boolean;
}): TournamentState {
  const players = buildLockedPlayers(params.playerNames);
  const byId = new Map(params.gamesCatalog.map((g) => [g.id, g]));
  const validGameIds = params.gameIds.filter((id) => {
    const g = byId.get(id);
    return g ? isTournamentEligibleGame(g) : false;
  });

  if (validGameIds.length === 0) {
    throw new Error('Cần chọn ít nhất 1 trò chơi hợp lệ cho giải đấu.');
  }

  const twoPlayerRoundCount = validGameIds.filter((id) => !byId.get(id)?.supports4P).length;
  const rotatingPairs = generateRotatingPairings(
    players.map((p) => p.id),
    twoPlayerRoundCount,
  );
  let pairCursor = 0;

  const rounds: TournamentRound[] = validGameIds.map((gameId, roundIndex) => {
    const meta = byId.get(gameId)!;
    const isFourPlayer = isFourPlayerCapableGame(meta);
    const participantIds = isFourPlayer
      ? players.map((p) => p.id)
      : [...(rotatingPairs[pairCursor++] ?? [players[0].id, players[1].id])];

    return {
      roundIndex,
      gameId,
      isFourPlayerMode: isFourPlayer,
      participantIds,
      status: 'pending',
      rankings: null,
      isDraw: false,
      pointsAwarded: {},
    };
  });

  return {
    id: `tr-${Date.now().toString(36)}`,
    createdAt: Date.now(),
    locked: true,
    status: 'PLAYING',
    draftMode: params.draftMode,
    include2PRotation: params.include2PRotation,
    players,
    rounds,
    currentRoundIndex: 0,
  };
}

export function recordRoundResult(
  tournament: TournamentState,
  roundIndex: number,
  rankings: ReadonlyArray<string>,
  isDraw = false,
): TournamentState {
  const target = tournament.rounds[roundIndex];
  if (!target) return tournament;

  const pointsAwarded = computeMatchPoints(target.participantIds, rankings, isDraw);
  const nextRounds = tournament.rounds.map((r, idx) =>
    idx === roundIndex
      ? {
          ...r,
          status: 'completed' as const,
          rankings: isDraw ? [...target.participantIds] : [...rankings],
          isDraw,
          pointsAwarded,
        }
      : r,
  );

  const nextPendingIndex = nextRounds.findIndex((r) => r.status === 'pending');
  const allDone = nextPendingIndex === -1;

  return {
    ...tournament,
    rounds: nextRounds,
    status: allDone ? 'FINISHED' : 'PLAYING',
    currentRoundIndex: allDone ? tournament.rounds.length - 1 : nextPendingIndex,
  };
}

export function computeTournamentStandings(
  tournament: TournamentState,
): TournamentStandingRow[] {
  const rows: TournamentStandingRow[] = tournament.players.map((player) => {
    let totalPoints = 0;
    let wins = 0;
    let matchesPlayed = 0;

    const roundPoints = tournament.rounds.map((round) => {
      if (!round.participantIds.includes(player.id)) return null;
      if (round.status !== 'completed') return null;
      matchesPlayed += 1;
      const pts = round.pointsAwarded[player.id] ?? 0;
      totalPoints += pts;
      if (!round.isDraw && round.rankings?.[0] === player.id) {
        wins += 1;
      }
      return pts;
    });

    return {
      player,
      rank: 1,
      totalPoints,
      wins,
      matchesPlayed,
      roundPoints,
    };
  });

  rows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.player.slot - b.player.slot;
  });

  rows.forEach((row, idx) => {
    if (idx === 0) {
      row.rank = 1;
      return;
    }
    const prev = rows[idx - 1];
    if (prev.totalPoints === row.totalPoints && prev.wins === row.wins) {
      row.rank = prev.rank;
    } else {
      row.rank = idx + 1;
    }
  });

  return rows;
}

export function cloneTournamentRematch(tournament: TournamentState): TournamentState {
  return {
    ...tournament,
    id: `tr-${Date.now().toString(36)}`,
    createdAt: Date.now(),
    status: 'PLAYING',
    currentRoundIndex: 0,
    rounds: tournament.rounds.map((r) => ({
      ...r,
      status: 'pending',
      rankings: null,
      isDraw: false,
      pointsAwarded: {},
    })),
  };
}

export function loadTournament(): TournamentState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TournamentState;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      !Array.isArray(parsed.rounds) ||
      parsed.rounds.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveTournament(state: TournamentState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearTournament(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota errors
  }
}
