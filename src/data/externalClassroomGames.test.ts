import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from './games';
import {CLASSROOM_GAMES, CLASSROOM_GROUPS} from './externalClassroomGames';
import {isTournamentEligibleGame} from '../utils/tournament';

const REMOVED_EXTERNAL_URLS = [
  'https://nub.games/tools/bingo-card-generator',
  'https://nub.games/tools/spacebar-clicker',
  'https://pickanamegames.com/tools/duck-race.html',
  'https://pickanamegames.com/tools/turtle-race.html',
  'https://pickanamegames.com/tools/balloon-pop.html',
  'https://pickanamegames.com/tools/rocket-race.html',
  'https://pickanamegames.com/tools/spinning-wheel.html',
  'https://pickanamegames.com/tools/ball-drop.html',
  'https://pickanamegames.com/tools/claw-machine.html',
  'https://pickanamegames.com/tools/fishing-game.html',
  'https://pickanamegames.com/tools/team-generator.html',
  'https://pickanamegames.com/tools/multiple-choice.html',
  'https://kiwibee.io/en/tools/picker/kiwi-duck-race',
  'https://kiwibee.io/en/tools/picker/kiwi-random-student-picker',
];

const NATIVE_CLASSROOM_IDS = [
  'cls-random-drawer',
  'cls-flashcards',
  'cls-word-search',
  'cls-matching-pairs',
  'cls-anagram-scramble',
  'cls-classroom-timer',
  'cls-duck-race',
  'cls-turtle-race',
  'cls-balloon-pop',
  'cls-spaceship-race',
  'cls-spin-wheel',
  'cls-student-picker',
  'cls-ball-drop',
  'cls-claw-machine',
  'cls-fishing-game',
  'cls-bingo-generator',
  'cls-spacebar-clicker',
  'cls-team-generator',
  'cls-multiple-choice',
  'cls-dice-roller',
];

const EXPECTED_REMAINING_EXTERNAL_URLS = [
  'https://nub.games/embed/tools/spin-the-wheel',
  'https://nub.games/embed/tools/dice-roller',
];

test('removed all pickanamegames.com, kiwibee.io, and blocked nub.games links and replaced with native classroom games', () => {
  assert.equal(CLASSROOM_GROUPS.length, 5);
  assert.equal(CLASSROOM_GAMES.length, 22);

  for (const removedUrl of REMOVED_EXTERNAL_URLS) {
    const stillPresent = GAMES.find((g) => g.externalUrl === removedUrl);
    assert.equal(stillPresent, undefined, `Removed URL should not exist: ${removedUrl}`);
  }

  for (const g of GAMES) {
    assert.equal(
      Boolean(g.externalUrl?.includes('pickanamegames.com')),
      false,
      `No pickanamegames.com links should remain: ${g.externalUrl}`,
    );
    assert.equal(
      Boolean(g.externalUrl?.includes('kiwibee.io')),
      false,
      `No kiwibee.io links should remain: ${g.externalUrl}`,
    );
  }

  for (const nativeId of NATIVE_CLASSROOM_IDS) {
    const found = GAMES.find((g) => g.id === nativeId);
    assert.ok(found, `Missing native classroom game: ${nativeId}`);
    assert.equal(found.externalUrl, undefined);
    assert.equal(found.category, 'lop-hoc');
    assert.equal(found.categoryLabel, 'Cho lớp học');
    assert.ok(found.classroomGroup);
    assert.equal(isTournamentEligibleGame(found), false);
  }

  for (const url of EXPECTED_REMAINING_EXTERNAL_URLS) {
    const found = GAMES.find((g) => g.externalUrl === url);
    assert.ok(found, `Missing remaining classroom external URL: ${url}`);
    assert.equal(found.category, 'lop-hoc');
    assert.equal(isTournamentEligibleGame(found), false);
  }
});

test('each classroom group has expected native + external game counts', () => {
  const counts = CLASSROOM_GROUPS.map(
    (grp) => CLASSROOM_GAMES.filter((g) => g.classroomGroup === grp.id).length,
  );
  assert.deepEqual(counts, [6, 4, 3, 3, 6]);
});
