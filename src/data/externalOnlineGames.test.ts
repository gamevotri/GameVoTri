import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {GAMES} from './games';
import {ONLINEGAMES_EMBED_GAMES} from './externalOnlineGames';
import {isTournamentEligibleGame} from '../utils/tournament';

test('all 266 games from the attached feed exist in GAMES with trimmed URLs and cover images', () => {
  const raw = JSON.parse(
    fs.readFileSync('src/data/onlinegamesFeed.json', 'utf8'),
  ) as Array<{title: string; embed: string; image: string; tags: string}>;

  assert.equal(raw.length, 266);
  assert.equal(ONLINEGAMES_EMBED_GAMES.length, 266);

  for (const item of raw) {
    const cleanEmbed = item.embed.trim();
    const found = GAMES.find((g) => g.externalUrl === cleanEmbed);
    assert.ok(found, `Missing catalog entry for ${item.title} (${cleanEmbed})`);
    assert.equal(found.coverImage, item.image.trim());
    assert.equal(found.collectionCredit, 'onlinegames.io');
    assert.equal(isTournamentEligibleGame(found), false);

    const tags = new Set(item.tags.split(',').map((s) => s.trim()));
    if (tags.has('2-player')) {
      assert.equal(found.supports2P, true);
      assert.equal(found.category, 'hai-nguoi');
    }
  }
});

test('all catalog game IDs remain unique with 921 total games', () => {
  assert.equal(GAMES.length, 921);
  const ids = GAMES.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length);
});
