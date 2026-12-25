import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkBingoLines,
  computeClickRate,
  createBingoGrid,
  parseRosterText,
  splitIntoTeams,
} from './classroomLogic';

test('parseRosterText parses newlines and commas and deduplicates case-insensitively', () => {
  const result = parseRosterText('An\nBình, an ,  \nChâu; Dũng');
  assert.deepEqual(result, ['An', 'Bình', 'Châu', 'Dũng']);
});

test('createBingoGrid builds 5x5 card with FREE center when enabled', () => {
  const terms = Array.from({length: 30}, (_, i) => `Từ ${i + 1}`);
  const grid = createBingoGrid(terms, 5, true, () => 0.42);
  assert.equal(grid.length, 25);
  assert.equal(grid[12].isFree, true);
  assert.equal(grid[12].label, 'FREE');
  assert.equal(grid[0].isFree, false);
});

test('checkBingoLines detects horizontal, vertical, and diagonal wins', () => {
  const rowWin = [
    true, true, true,
    false, false, false,
    false, false, false,
  ];
  assert.deepEqual(checkBingoLines(rowWin, 3), [[0, 1, 2]]);

  const diagWin = [
    true, false, false,
    false, true, false,
    false, false, true,
  ];
  assert.deepEqual(checkBingoLines(diagWin, 3), [[0, 4, 8]]);

  const noWin = [
    true, true, false,
    false, true, false,
    true, false, false,
  ];
  assert.deepEqual(checkBingoLines(noWin, 3), []);
});

test('splitIntoTeams distributes students evenly across requested team count', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const teams = splitIntoTeams(names, 3, () => 0.5);
  assert.equal(teams.length, 3);
  assert.deepEqual(
    teams.map((t) => t.length).sort((a, b) => a - b),
    [2, 2, 3],
  );
  assert.equal(teams.flat().length, 7);
});

test('computeClickRate formats CPS cleanly', () => {
  assert.equal(computeClickRate(65, 10), 6.5);
  assert.equal(computeClickRate(0, 5), 0);
});
