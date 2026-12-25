import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from './games';
import {CUSTOM_EXTERNAL_GAMES} from './externalCustomGames';
import {isTournamentEligibleGame} from '../utils/tournament';

test('Bloxd.io exists in catalog with valid URL, cover image, and tournament exclusion', () => {
  assert.ok(CUSTOM_EXTERNAL_GAMES.length >= 1);
  const bloxd = GAMES.find((g) => g.externalUrl === 'https://bloxd.io/');
  assert.ok(bloxd, 'Missing Bloxd.io in catalog');
  assert.equal(bloxd.id, 'ext-custom-bloxd-io');
  assert.equal(bloxd.title, 'Bloxd.io');
  assert.equal(bloxd.sourceLabel, 'bloxd.io');
  assert.equal(
    bloxd.coverImage,
    'https://bloxd.io/textures/miscImages/bloxd_io_free_online_games.jpg',
  );
  assert.equal(isTournamentEligibleGame(bloxd), false);
});
