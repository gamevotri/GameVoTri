import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRandomTile2048,
  emptyBoard2048,
  hasMoves2048,
  maxTileValue,
  moveBoard2048,
  slideRowLeft2048,
} from './game2048Logic';

test('slideRowLeft2048 merges adjacent equal tiles once per pair', () => {
  const res = slideRowLeft2048([2, 2, 2, 2]);
  assert.deepEqual(res.row, [4, 4, 0, 0]);
  assert.equal(res.gained, 8);
  assert.equal(res.moved, true);
  assert.deepEqual(res.mergedCols, [
    {c: 0, value: 4},
    {c: 1, value: 4},
  ]);

  const single = slideRowLeft2048([4, 0, 4, 8]);
  assert.deepEqual(single.row, [8, 8, 0, 0]);
  assert.equal(single.gained, 8);
});

test('moveBoard2048 works accurately in all four directions and maps merged coords', () => {
  const start = [
    [0, 0, 2, 2],
    [0, 0, 0, 0],
    [4, 0, 0, 0],
    [4, 0, 0, 0],
  ];

  const right = moveBoard2048(start, 'RIGHT');
  assert.deepEqual(right.board[0], [0, 0, 0, 4]);
  assert.equal(right.gained, 4);
  assert.equal(right.maxMergeValue, 4);
  assert.deepEqual(right.mergedCells, [{r: 0, c: 3, value: 4}]);

  const down = moveBoard2048(start, 'DOWN');
  assert.equal(down.board[3][0], 8);
  assert.equal(down.gained, 8);
  assert.deepEqual(down.mergedCells, [{r: 3, c: 0, value: 8}]);

  const up = moveBoard2048(start, 'UP');
  assert.equal(up.board[0][0], 8);
  assert.deepEqual(up.mergedCells, [{r: 0, c: 0, value: 8}]);
});

test('hasMoves2048 detects playable vs locked boards', () => {
  const fullLocked = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ];
  assert.equal(hasMoves2048(fullLocked), false);

  const playable = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 4],
  ];
  assert.equal(hasMoves2048(playable), true);
});

test('addRandomTile2048 spawns tile on empty cell and maxTileValue finds highest', () => {
  const b = emptyBoard2048();
  const {board: after, spawned} = addRandomTile2048(b, () => 0.5);
  assert.ok(spawned !== null);
  assert.equal(after[spawned.r][spawned.c], 2);
  assert.equal(maxTileValue(after), 2);
});
