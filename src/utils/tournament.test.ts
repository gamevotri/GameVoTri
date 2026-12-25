import assert from 'node:assert/strict';
import test from 'node:test';
import {GAMES} from '../data/games';
import {
  buildLockedPlayers,
  cloneTournamentRematch,
  computeMatchPoints,
  computeTournamentStandings,
  createTournament,
  generateRotatingPairings,
  getTournamentGamePool,
  pickRandomTournamentGames,
  recordRoundResult,
} from './tournament';

test('tournament pool includes all local 2P & 4P games and excludes external URLs', () => {
  const pool2 = getTournamentGamePool(GAMES, 2, true);
  assert.ok(pool2.length >= 30);
  assert.equal(pool2.some((g) => Boolean(g.externalUrl)), false);

  const pool4Strict = getTournamentGamePool(GAMES, 4, false);
  assert.equal(pool4Strict.length, 10);
  assert.equal(pool4Strict.every((g) => g.supports4P), true);

  const pool4Mixed = getTournamentGamePool(GAMES, 4, true);
  assert.ok(pool4Mixed.length > pool4Strict.length);
});

test('buildLockedPlayers enforces 2..4 players and provides fallback Vietnamese names', () => {
  const players = buildLockedPlayers(['An', '', '  Chi  ']);
  assert.equal(players.length, 3);
  assert.equal(players[0].name, 'An');
  assert.equal(players[1].name, 'Người chơi 2');
  assert.equal(players[2].name, 'Chi');
  assert.equal(players[0].shortLabel, 'P1');
  assert.equal(players[2].shortLabel, 'P3');
});

test('generateRotatingPairings distributes 1v1 turns fairly for 3 and 4 players', () => {
  const pairs3 = generateRotatingPairings(['p1', 'p2', 'p3'], 6);
  assert.equal(pairs3.length, 6);
  const counts3 = {p1: 0, p2: 0, p3: 0};
  for (const [a, b] of pairs3) {
    assert.notEqual(a, b);
    counts3[a as keyof typeof counts3] += 1;
    counts3[b as keyof typeof counts3] += 1;
  }
  assert.deepEqual(counts3, {p1: 4, p2: 4, p3: 4});

  const pairs4 = generateRotatingPairings(['p1', 'p2', 'p3', 'p4'], 6);
  assert.equal(pairs4.length, 6);
  const counts4 = {p1: 0, p2: 0, p3: 0, p4: 0};
  for (const [a, b] of pairs4) {
    assert.notEqual(a, b);
    counts4[a as keyof typeof counts4] += 1;
    counts4[b as keyof typeof counts4] += 1;
  }
  assert.deepEqual(counts4, {p1: 3, p2: 3, p3: 3, p4: 3});
});

test('pickRandomTournamentGames avoids repeats while pool suffices', () => {
  const pool = getTournamentGamePool(GAMES, 4, false);
  const chosen = pickRandomTournamentGames(pool, 5);
  assert.equal(chosen.length, 5);
  assert.equal(new Set(chosen).size, 5);

  const extended = pickRandomTournamentGames(pool, 12);
  assert.equal(extended.length, 12);
});

test('createTournament locks players and builds mixed 4P + rotating 2P rounds', () => {
  const t = createTournament({
    playerNames: ['Minh', 'Lan', 'Huy'],
    gameIds: ['p4d-bomber', 'co-caro', 'p4d-sumo', 'mp3d-tank'],
    gamesCatalog: GAMES,
    draftMode: 'pick',
    include2PRotation: true,
  });

  assert.equal(t.locked, true);
  assert.equal(t.status, 'PLAYING');
  assert.equal(t.players.length, 3);
  assert.equal(t.rounds.length, 4);
  assert.deepEqual(t.rounds[0].participantIds, ['player-1', 'player-2', 'player-3']);
  assert.equal(t.rounds[0].isFourPlayerMode, true);
  assert.equal(t.rounds[1].participantIds.length, 2);
  assert.equal(t.rounds[1].isFourPlayerMode, false);
  assert.equal(t.rounds[3].participantIds.length, 2);
  assert.notDeepEqual(t.rounds[1].participantIds, t.rounds[3].participantIds);
});

test('computeMatchPoints and recordRoundResult accumulate points to FINISHED podium', () => {
  assert.deepEqual(
    computeMatchPoints(['p1', 'p2', 'p3', 'p4'], ['p3', 'p1', 'p4', 'p2'], false),
    {p1: 2, p2: 0, p3: 3, p4: 1},
  );
  assert.deepEqual(
    computeMatchPoints(['p1', 'p2'], ['p2', 'p1'], true),
    {p1: 1, p2: 1},
  );

  let t = createTournament({
    playerNames: ['An', 'Bình', 'Chi'],
    gameIds: ['p4d-crown', 'co-caro', 'p4d-coin'],
    gamesCatalog: GAMES,
    draftMode: 'random',
    include2PRotation: true,
  });

  // Round 1 (3P): Bình > An > Chi => Bình +3, An +1, Chi +0
  t = recordRoundResult(t, 0, ['player-2', 'player-1', 'player-3'], false);
  assert.equal(t.status, 'PLAYING');
  assert.equal(t.currentRoundIndex, 1);

  // Round 2 (2P draw between round 2 participants) => +1 each
  const r2Players = t.rounds[1].participantIds;
  t = recordRoundResult(t, 1, r2Players, true);
  assert.equal(t.status, 'PLAYING');
  assert.equal(t.currentRoundIndex, 2);

  // Round 3 (3P): Bình > Chi > An => Bình +3, Chi +1, An +0
  t = recordRoundResult(t, 2, ['player-2', 'player-3', 'player-1'], false);
  assert.equal(t.status, 'FINISHED');

  const standings = computeTournamentStandings(t);
  assert.equal(standings[0].player.name, 'Bình');
  assert.equal(standings[0].wins, 2);
  assert.equal(standings[0].rank, 1);
  assert.ok(standings[0].totalPoints >= 6);

  const rematch = cloneTournamentRematch(t);
  assert.equal(rematch.status, 'PLAYING');
  assert.equal(rematch.currentRoundIndex, 0);
  assert.equal(rematch.rounds.every((r) => r.status === 'pending'), true);
});
