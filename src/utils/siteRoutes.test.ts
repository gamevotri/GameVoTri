import test from 'node:test';
import assert from 'node:assert/strict';
import {getSitePageDefinition} from '../data/sitePages';
import {
  getDocumentTitleForPage,
  getRouteConfig,
  HOME_DOCUMENT_TITLE,
  resolveSitePageFromLocation,
  SITE_ROUTES,
} from './siteRoutes';

test('resolveSitePageFromLocation matches all five policy and info routes', () => {
  assert.equal(resolveSitePageFromLocation('/chinh-sach-bao-mat'), 'privacy');
  assert.equal(resolveSitePageFromLocation('/dieu-khoan-dich-vu'), 'terms');
  assert.equal(resolveSitePageFromLocation('/gioi-thieu'), 'about');
  assert.equal(resolveSitePageFromLocation('/ban-quyen-dmca'), 'dmca');
  assert.equal(resolveSitePageFromLocation('/chinh-sach-noi-dung'), 'content-policy');
});

test('resolveSitePageFromLocation handles trailing slashes, hashes, and unknown paths', () => {
  assert.equal(resolveSitePageFromLocation('/chinh-sach-bao-mat/'), 'privacy');
  assert.equal(resolveSitePageFromLocation('/GIOI-THIEU?ref=footer'), 'about');
  assert.equal(resolveSitePageFromLocation('/', '#/ban-quyen-dmca'), 'dmca');
  assert.equal(resolveSitePageFromLocation('/'), null);
  assert.equal(resolveSitePageFromLocation('/khong-ton-tai'), null);
});

test('getDocumentTitleForPage returns specific titles for every route and home', () => {
  assert.equal(getDocumentTitleForPage(null), HOME_DOCUMENT_TITLE);
  for (const route of SITE_ROUTES) {
    assert.equal(getDocumentTitleForPage(route.id), route.documentTitle);
    assert.equal(getRouteConfig(route.id).path, route.path);
  }
});

test('getSitePageDefinition provides structured sections and live catalog stats', () => {
  const stats = {totalGames: 534, localGames: 361, externalGames: 173};
  for (const route of SITE_ROUTES) {
    const def = getSitePageDefinition(route.id, stats);
    assert.ok(def.title.length > 0);
    assert.ok(def.summary.length > 20);
    assert.ok(def.sections.length >= 4);
  }

  const about = getSitePageDefinition('about', stats);
  assert.equal(about.highlights?.[0].value, '534 trò');

  const dmca = getSitePageDefinition('dmca', stats);
  assert.ok(dmca.dmcaTemplate?.includes('DMCA'));
});
