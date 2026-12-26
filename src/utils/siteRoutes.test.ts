import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_NAV_ROUTES,
  HIDDEN_GAME_LIST_PATH,
  SITE_ROUTES,
  buildAppUrl,
  getDocumentTitleForGame,
  isHiddenGameListRoute,
  resolveAppPageFromLocation,
  resolveGameIdFromLocation,
  resolveRuntimeBaseUrl,
  resolveSitePageFromLocation,
  stripBasePath,
} from './siteRoutes';

test('APP_NAV_ROUTES defines all 7 required top-level pages with unique paths', () => {
  assert.equal(APP_NAV_ROUTES.length, 7);
  const labels = APP_NAV_ROUTES.map((r) => r.label);
  assert.deepEqual(labels, [
    'Trang chủ',
    'Nổi bật',
    'ASMR',
    '2 người chơi',
    'Cho lớp học',
    'Yêu thích',
    'Giải đấu',
  ]);
  assert.equal(new Set(APP_NAV_ROUTES.map((r) => r.path)).size, 7);
});

test('stripBasePath, buildAppUrl, and resolveRuntimeBaseUrl support /GameVoTri/ accurately', () => {
  assert.equal(stripBasePath('/asmr', '/'), '/asmr');
  assert.equal(stripBasePath('/GameVoTri', '/GameVoTri/'), '/');
  assert.equal(stripBasePath('/GameVoTri/', '/GameVoTri/'), '/');
  assert.equal(stripBasePath('/GameVoTri/asmr/', '/GameVoTri/'), '/asmr');
  assert.equal(buildAppUrl('/', '/GameVoTri/'), '/GameVoTri/');
  assert.equal(buildAppUrl('/cho-lop-hoc', '/GameVoTri/'), '/GameVoTri/cho-lop-hoc');
  assert.equal(buildAppUrl('/gioi-thieu', '/GameVoTri/'), '/GameVoTri/gioi-thieu');
  assert.equal(buildAppUrl('/giai-dau', '/'), '/giai-dau');
  assert.equal(resolveRuntimeBaseUrl('/', '/GameVoTri/'), '/GameVoTri/');
  assert.equal(resolveRuntimeBaseUrl('/', '/GameVoTri/noi-bat'), '/GameVoTri/');
  assert.equal(resolveRuntimeBaseUrl('/GameVoTri/', '/GameVoTri/asmr'), '/GameVoTri/');
  assert.equal(resolveRuntimeBaseUrl('/', '/noi-bat'), '/');
});

test('resolveAppPageFromLocation resolves every page path and hash fallback', () => {
  assert.equal(resolveAppPageFromLocation('/', ''), 'home');
  assert.equal(resolveAppPageFromLocation('/noi-bat', ''), 'featured');
  assert.equal(resolveAppPageFromLocation('/asmr', ''), 'asmr');
  assert.equal(resolveAppPageFromLocation('/2-nguoi-choi', ''), 'two-player');
  assert.equal(resolveAppPageFromLocation('/cho-lop-hoc', ''), 'classroom');
  assert.equal(resolveAppPageFromLocation('/yeu-thich', ''), 'favorites');
  assert.equal(resolveAppPageFromLocation('/giai-dau', ''), 'tournament');
  assert.equal(resolveAppPageFromLocation('/GameVoTri', '', '/GameVoTri/'), 'home');
  assert.equal(resolveAppPageFromLocation('/GameVoTri/2-nguoi-choi', '', '/GameVoTri/'), 'two-player');
  assert.equal(resolveAppPageFromLocation('/GameVoTri/', '#/cho-lop-hoc', '/GameVoTri/'), 'classroom');
  assert.equal(resolveSitePageFromLocation('/GameVoTri/gioi-thieu', '', '/GameVoTri/'), 'about');
});

test('resolveGameIdFromLocation resolves dedicated game URLs without colliding with site routes', () => {
  const valid = new Set(['bam-nut-vo-tri', 'ran-san-moi', 'cls-duck-race']);
  assert.equal(resolveGameIdFromLocation('/bam-nut-vo-tri', '', '/', valid), 'bam-nut-vo-tri');
  assert.equal(resolveGameIdFromLocation('/GameVoTri/ran-san-moi', '', '/GameVoTri/', valid), 'ran-san-moi');
  assert.equal(resolveGameIdFromLocation('/GameVoTri/', '#/cls-duck-race', '/GameVoTri/', valid), 'cls-duck-race');
  assert.equal(resolveGameIdFromLocation('/GameVoTri/noi-bat', '', '/GameVoTri/', valid), null);
  assert.equal(resolveGameIdFromLocation('/GameVoTri/gioi-thieu', '', '/GameVoTri/', valid), null);
  assert.equal(resolveGameIdFromLocation('/GameVoTri/khong-ton-tai', '', '/GameVoTri/', valid), null);
  assert.equal(getDocumentTitleForGame('Rắn Săn Mồi'), 'Rắn Săn Mồi — Game Vô Tri');
});

test('isHiddenGameListRoute resolves /gioi-thieu/danh-sach-game while staying excluded from public menus', () => {
  assert.equal(isHiddenGameListRoute('/gioi-thieu/danh-sach-game', ''), true);
  assert.equal(isHiddenGameListRoute('/gioi-thieu/danh-sach-game/', ''), true);
  assert.equal(isHiddenGameListRoute('/GameVoTri/gioi-thieu/danh-sach-game', '', '/GameVoTri/'), true);
  assert.equal(isHiddenGameListRoute('/GameVoTri/', '#/gioi-thieu/danh-sach-game', '/GameVoTri/'), true);
  assert.equal(isHiddenGameListRoute('/GIOI-THIEU/DANH-SACH-GAME', ''), true);
  assert.equal(isHiddenGameListRoute('/gioi-thieu', ''), false);
  assert.equal(isHiddenGameListRoute('/', ''), false);
  assert.equal(
    APP_NAV_ROUTES.some((r) => r.path === HIDDEN_GAME_LIST_PATH),
    false,
  );
  assert.equal(
    SITE_ROUTES.some((r) => r.path === HIDDEN_GAME_LIST_PATH),
    false,
  );
});
