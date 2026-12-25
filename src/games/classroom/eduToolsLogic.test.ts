import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkScrambleAnswer,
  clampDurationSeconds,
  computeCardTableLayout,
  computeExpectedRaceEvents,
  computePackCohesionFactor,
  computePackMedianProgress,
  computeRace3DWorldLength,
  computeRaceBoostCount,
  computeRaceCameraX,
  computeRaceTrackDistance,
  computeRaceTrackLength,
  computeRequiredFinishers,
  createBoostPads,
  createRaceTwistEvent,
  createRandomPairs,
  drawRandomNumbers,
  formatTimerSeconds,
  generateWordSearch,
  getSelectionLineCells,
  matchSelectedWord,
  normalizeWordForGrid,
  parseFlashcardLines,
  parseMatchingPairs,
  parseWordSearchTerms,
  scrambleTokens,
  selectDropOffRacers,
  splitRosterIntoHeats,
} from './eduToolsLogic';

test('drawRandomNumbers handles non-duplicate draws and exclusions', () => {
  const nums = drawRandomNumbers(
    {min: 1, max: 5, count: 4, allowDuplicates: false, exclude: [3]},
    () => 0.4,
  );
  assert.equal(nums.length, 4);
  assert.equal(new Set(nums).size, 4);
  assert.equal(nums.includes(3), false);
});

test('createRandomPairs groups odd student into trio so nobody is left out', () => {
  const pairs = createRandomPairs(['An', 'Bình', 'Châu', 'Dũng', 'Hà'], () => 0.2);
  assert.equal(pairs.length, 2);
  assert.equal(pairs.flat().length, 5);
  assert.equal(pairs[1].length, 3);
});

test('parseFlashcardLines parses pipe and dash separators with optional hint', () => {
  const cards = parseFlashcardLines('Library | Thư viện | Đọc sách\nCat - Con mèo\nInvalidLine');
  assert.equal(cards.length, 2);
  assert.deepEqual(
    {front: cards[0].front, back: cards[0].back, hint: cards[0].hint},
    {front: 'Library', back: 'Thư viện', hint: 'Đọc sách'},
  );
  assert.equal(cards[1].back, 'Con mèo');
});

test('normalizeWordForGrid strips Vietnamese diacritics cleanly', () => {
  assert.equal(normalizeWordForGrid('Địa lý'), 'DIALY');
  assert.equal(normalizeWordForGrid('  book 1 '), 'BOOK1');
});

test('generateWordSearch places words and matchSelectedWord detects forward and reverse', () => {
  const terms = parseWordSearchTerms('BOOK, CLASS, RULER');
  let seed = 0.1;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const puzzle = generateWordSearch(terms, 8, 'easy', rng);
  assert.equal(puzzle.grid.length, 8);
  assert.equal(puzzle.placedWords.length, 3);

  const first = puzzle.placedWords[0];
  const line = getSelectionLineCells(first.cells[0], first.cells[first.cells.length - 1]);
  assert.ok(line);
  assert.equal(matchSelectedWord(puzzle, line, new Set())?.word, first.word);
  assert.equal(matchSelectedWord(puzzle, [...line].reverse(), new Set())?.word, first.word);
  assert.equal(matchSelectedWord(puzzle, line, new Set([first.word])), null);
});

test('parseMatchingPairs parses valid pairs', () => {
  const pairs = parseMatchingPairs('7 × 8 | 56\nHà Nội = Việt Nam\nBadLine');
  assert.equal(pairs.length, 2);
  assert.equal(pairs[0].left, '7 × 8');
  assert.equal(pairs[1].right, 'Việt Nam');
});

test('scrambleTokens and checkScrambleAnswer support letters and sentences', () => {
  const tokens = scrambleTokens('TEACHER', 'letters', () => 0.37);
  assert.equal(tokens.length, 7);
  assert.equal(checkScrambleAnswer(Array.from('TEACHER'), 'TEACHER', 'letters'), true);
  assert.equal(checkScrambleAnswer(Array.from('TEACHEX'), 'TEACHER', 'letters'), false);

  const sentTokens = scrambleTokens('Học đi đôi với hành', 'sentence', () => 0.62);
  assert.equal(sentTokens.length, 5);
  assert.equal(
    checkScrambleAnswer(['Học', 'đi', 'đôi', 'với', 'hành'], 'Học đi đôi với hành', 'sentence'),
    true,
  );
});

test('formatTimerSeconds formats mm:ss and hh:mm:ss', () => {
  assert.equal(formatTimerSeconds(0), '00:00');
  assert.equal(formatTimerSeconds(125), '02:05');
  assert.equal(formatTimerSeconds(3661), '01:01:01');
});

test('custom duration clamping and long scrolling race track keep finish line off-screen at start', () => {
  assert.equal(clampDurationSeconds(1, 5, 900), 5);
  assert.equal(clampDurationSeconds(1200, 5, 900), 900);
  assert.equal(clampDurationSeconds(27.4, 5, 900), 27.4);

  const shortTrack = computeRaceTrackLength(10, 760);
  const longTrack = computeRaceTrackLength(45, 760);
  assert.ok(longTrack > shortTrack);

  // Exact constant-speed proportionality across durations up to 900s (15 min)
  assert.equal(computeRaceTrackDistance(20), computeRaceTrackDistance(10) * 2);
  assert.equal(computeRaceTrackDistance(30), computeRaceTrackDistance(10) * 3);
  assert.equal(computeRaceTrackDistance(900), computeRaceTrackDistance(100) * 9);
  assert.equal(computeRace3DWorldLength(20), computeRace3DWorldLength(10) * 2);
  assert.equal(computeRace3DWorldLength(30), computeRace3DWorldLength(10) * 3);
  assert.equal(computeRace3DWorldLength(900), computeRace3DWorldLength(100) * 9);
  assert.ok(computeRaceBoostCount(20) > computeRaceBoostCount(10));
  assert.ok(computeRaceBoostCount(60) >= computeRaceBoostCount(20) * 2.5);
  assert.ok(computeExpectedRaceEvents(20) > computeExpectedRaceEvents(10));
  assert.ok(computeExpectedRaceEvents(60) >= computeExpectedRaceEvents(20) * 2.5);

  const camAtStart = computeRaceCameraX(80, longTrack, 760);
  assert.equal(camAtStart, 0);
  // Finish line at worldX=longTrack is far off-screen (> viewportWidth 760)
  assert.ok(longTrack - camAtStart > 760 * 3);

  const camAtEnd = computeRaceCameraX(longTrack, longTrack, 760);
  // Finish line is now visible inside the viewport
  assert.ok(longTrack - camAtEnd < 760);
});

test('createRaceTwistEvent supports temporary comeback/boost pullback and expanded events', () => {
  const racers = [
    {name: 'An', progress: 0.72},
    {name: 'Bình', progress: 0.65},
    {name: 'Châu', progress: 0.42},
    {name: 'Dũng', progress: 0.31},
    {name: 'Hà', progress: 0.12, droppedOff: true},
  ];
  const comeback = createRaceTwistEvent(racers, 'comeback', () => 0.9);
  assert.ok(comeback);
  assert.equal(comeback.targetName, 'Dũng');
  assert.ok(comeback.speedMultiplier > 1.2 && comeback.speedMultiplier <= 1.8);
  assert.ok(comeback.pullbackChance >= 0.85);
  assert.ok(comeback.pullbackMultiplier < 0.6);

  const boost = createRaceTwistEvent(racers, 'boost', () => 0.3);
  assert.ok(boost);
  assert.ok(boost.speedMultiplier > 1.2 && boost.speedMultiplier <= 1.8);
  assert.ok(boost.pullbackChance >= 0.85);

  const stumble = createRaceTwistEvent(racers, 'stumble', () => 0.1);
  assert.ok(stumble);
  assert.equal(stumble.targetName, 'An');
  assert.ok(stumble.speedMultiplier < 1);

  const swap = createRaceTwistEvent(racers, 'swap', () => 0.1);
  assert.ok(swap);
  assert.ok(swap.secondaryName);
  assert.ok(swap.pullbackChance >= 0.85);

  const tailwind = createRaceTwistEvent(racers, 'tailwind', () => 0.5);
  assert.equal(tailwind?.affectsAll, true);

  const whirlpool = createRaceTwistEvent(racers, 'whirlpool', () => 0.5);
  assert.equal(whirlpool?.affectsLeaders, true);

  const sleepy = createRaceTwistEvent(racers, 'sleepy', () => 0.1);
  assert.ok(sleepy && sleepy.speedMultiplier < 0.5);

  const ufo = createRaceTwistEvent(racers, 'ufo', () => 0.2);
  assert.ok(ufo && ufo.label.includes('UFO') && ufo.pullbackChance >= 0.85);

  const cloudCarry = createRaceTwistEvent(racers, 'cloud_carry', () => 0.3);
  assert.ok(cloudCarry && cloudCarry.label.includes('Mây') && cloudCarry.pullbackChance >= 0.85);

  const tornado = createRaceTwistEvent(racers, 'tornado', () => 0.5);
  assert.equal(tornado?.affectsLeaders, true);

  const rainbow = createRaceTwistEvent(racers, 'rainbow_portal', () => 0.8);
  assert.ok(rainbow && rainbow.speedMultiplier > 1.2 && rainbow.speedMultiplier <= 1.8 && rainbow.pullbackChance >= 0.85);

  const meteor = createRaceTwistEvent(racers, 'meteor', () => 0.1);
  assert.ok(meteor && meteor.speedMultiplier < 0.5);

  // Pack cohesion slows runaway leaders and boosts trailers before the final sprint
  assert.ok(computePackCohesionFactor(250, 0.5, 145, 115) < 0.6);
  assert.ok(computePackCohesionFactor(-220, 0.5, 145, 115) > 1.6);
  assert.equal(computePackCohesionFactor(250, 0.92, 145, 115), 1);

  // Leaderboard wait count: waits for at least top-3 podium (or targetCount if bigger), capped by active count
  assert.equal(computeRequiredFinishers(8, 1), 3);
  assert.equal(computeRequiredFinishers(8, 5), 5);
  assert.equal(computeRequiredFinishers(2, 3), 2);
});

test('splitRosterIntoHeats balances large rosters and keeps small ones single-heat', () => {
  const small = Array.from({length: 8}, (_, i) => `HS${i + 1}`);
  const smallPlan = splitRosterIntoHeats(small, 10, 1);
  assert.equal(smallPlan.needsHeats, false);
  assert.equal(smallPlan.heats.length, 1);

  const large = Array.from({length: 12}, (_, i) => `HS${i + 1}`);
  const largePlan = splitRosterIntoHeats(large, 10, 1);
  assert.equal(largePlan.needsHeats, true);
  assert.equal(largePlan.heats.length, 2);
  assert.equal(largePlan.heats[0].length, 6);
  assert.equal(largePlan.heats[1].length, 6);
  assert.ok(largePlan.qualifiersPerHeat >= 2);

  const huge = Array.from({length: 25}, (_, i) => `HS${i + 1}`);
  const hugePlan = splitRosterIntoHeats(huge, 10, 2);
  assert.equal(hugePlan.needsHeats, true);
  assert.equal(hugePlan.heats.length, 3);
  assert.equal(hugePlan.heats.flat().length, 25);
});

test('selectDropOffRacers peels off trailers while preserving minimum finishers', () => {
  const racers = [
    {name: 'An', progress: 0.6},
    {name: 'Bình', progress: 0.55},
    {name: 'Châu', progress: 0.45},
    {name: 'Dũng', progress: 0.3},
    {name: 'Hà', progress: 0.2},
    {name: 'Minh', progress: 0.1},
  ];
  const dropped = selectDropOffRacers(racers, 3, 0.34);
  assert.deepEqual(dropped, ['Minh', 'Hà']);

  const median = computePackMedianProgress([
    ...racers.slice(0, 4),
    {progress: 0.01, droppedOff: true},
  ]);
  assert.ok(Math.abs(median - 0.5) < 0.001);

  const pads = createBoostPads(6, 8, () => 0.5);
  assert.equal(pads.length, 8);
  assert.ok(pads.every((p) => p.progress >= 0.06 && p.progress <= 0.92 && p.lane >= 0 && p.lane < 6));
  assert.ok(new Set(pads.map((p) => p.shape)).size >= 3);
});

test('computeCardTableLayout fits all cards and shuffle bounds inside viewport for any roster size', () => {
  for (const [count, w, h] of [
    [6, 900, 500],
    [12, 900, 500],
    [24, 900, 500],
    [40, 900, 500],
    [12, 360, 440],
  ]) {
    const l = computeCardTableLayout(count, w, h);
    assert.ok(l.cols * l.rows >= count);
    assert.ok(l.gridW <= w);
    assert.ok(l.stageH <= h);
    assert.ok(l.padTop + l.gridH + l.padBottom <= l.stageH + 1);
    assert.ok(l.deckX - l.maxShuffleSpreadX >= l.padX - 1);
    assert.ok(l.deckX + l.cardW + l.maxShuffleSpreadX <= w - l.padX + 1);
    assert.ok(l.deckY - l.maxShuffleLiftY >= l.padTop - 1);
  }
  const small = computeCardTableLayout(8, 900, 500);
  const large = computeCardTableLayout(40, 900, 500);
  assert.ok(small.cardW > large.cardW);
});
