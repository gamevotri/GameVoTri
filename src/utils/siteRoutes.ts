export type SitePageId =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'dmca'
  | 'content-policy';

export type AppPageId =
  | 'home'
  | 'featured'
  | 'asmr'
  | 'two-player'
  | 'classroom'
  | 'favorites'
  | 'tournament';

export interface AppRouteConfig {
  id: AppPageId;
  path: string;
  label: string;
  documentTitle: string;
}

export interface SiteRouteConfig {
  id: SitePageId;
  path: string;
  label: string;
  documentTitle: string;
}

export const HOME_DOCUMENT_TITLE = 'Game Vô Tri — Tổng hợp mini-game xả stress';
export const SITE_CANONICAL_URL = 'https://gamevotri.github.io/GameVoTri/';
export const DEFAULT_SUBPATH_BASE = '/GameVoTri/';

export const APP_NAV_ROUTES: ReadonlyArray<AppRouteConfig> = [
  {
    id: 'home',
    path: '/',
    label: 'Trang chủ',
    documentTitle: HOME_DOCUMENT_TITLE,
  },
  {
    id: 'featured',
    path: '/noi-bat',
    label: 'Nổi bật',
    documentTitle: 'Trò chơi nổi bật — Game Vô Tri',
  },
  {
    id: 'asmr',
    path: '/asmr',
    label: 'ASMR',
    documentTitle: 'ASMR thư giãn — Game Vô Tri',
  },
  {
    id: 'two-player',
    path: '/2-nguoi-choi',
    label: '2 người chơi',
    documentTitle: 'Game 2–4 người chơi — Game Vô Tri',
  },
  {
    id: 'classroom',
    path: '/cho-lop-hoc',
    label: 'Cho lớp học',
    documentTitle: 'Công cụ cho lớp học — Game Vô Tri',
  },
  {
    id: 'favorites',
    path: '/yeu-thich',
    label: 'Yêu thích',
    documentTitle: 'Trò chơi yêu thích — Game Vô Tri',
  },
  {
    id: 'tournament',
    path: '/giai-dau',
    label: 'Giải đấu',
    documentTitle: 'Giải đấu 2–4 người — Game Vô Tri',
  },
];

export const SITE_ROUTES: ReadonlyArray<SiteRouteConfig> = [
  {
    id: 'about',
    path: '/gioi-thieu',
    label: 'Giới thiệu',
    documentTitle: 'Giới thiệu — Game Vô Tri',
  },
  {
    id: 'privacy',
    path: '/chinh-sach-bao-mat',
    label: 'Chính Sách Bảo Mật',
    documentTitle: 'Chính Sách Bảo Mật — Game Vô Tri',
  },
  {
    id: 'terms',
    path: '/dieu-khoan-dich-vu',
    label: 'Điều khoản dịch vụ',
    documentTitle: 'Điều khoản dịch vụ — Game Vô Tri',
  },
  {
    id: 'dmca',
    path: '/ban-quyen-dmca',
    label: 'Bản quyền và DMCA',
    documentTitle: 'Bản quyền và DMCA — Game Vô Tri',
  },
  {
    id: 'content-policy',
    path: '/chinh-sach-noi-dung',
    label: 'Chính sách nội dung',
    documentTitle: 'Chính sách nội dung — Game Vô Tri',
  },
];

function normalizeBasePath(baseUrl: string): string {
  const clean = (baseUrl || '/').trim();
  if (!clean || clean === '/' || clean === './') return '/';
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  return withLead.replace(/\/+$/, '') || '/';
}

export function stripBasePath(rawPath: string, baseUrl: string = '/'): string {
  const withoutQuery = rawPath.split('?')[0].split('#')[0].trim();
  const base = normalizeBasePath(baseUrl);
  let stripped = withoutQuery || '/';
  if (base !== '/' && stripped.toLowerCase().startsWith(base.toLowerCase())) {
    const rest = stripped.slice(base.length);
    if (!rest || rest.startsWith('/')) {
      stripped = rest || '/';
    }
  }
  if (!stripped || stripped === '/') return '/';
  return stripped.replace(/\/+$/, '').toLowerCase() || '/';
}

export function resolveRuntimeBaseUrl(
  configuredBaseUrl: string = '/',
  pathname: string = '/',
): string {
  const normalizedConfigured = normalizeBasePath(configuredBaseUrl);
  if (normalizedConfigured !== '/') {
    return `${normalizedConfigured}/`;
  }
  const cleanPath = pathname.split('?')[0].split('#')[0].trim();
  const target = normalizeBasePath(DEFAULT_SUBPATH_BASE);
  if (cleanPath.toLowerCase().startsWith(target.toLowerCase())) {
    const rest = cleanPath.slice(target.length);
    if (!rest || rest.startsWith('/')) {
      return `${target}/`;
    }
  }
  return '/';
}

export function buildAppUrl(routePath: string, baseUrl: string = '/'): string {
  const base = normalizeBasePath(baseUrl);
  const cleanRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (base === '/') return cleanRoute;
  return cleanRoute === '/' ? `${base}/` : `${base}${cleanRoute}`;
}

export function resolveSitePageFromLocation(
  pathname: string,
  hash = '',
  baseUrl = '/',
): SitePageId | null {
  const normalizedPath = stripBasePath(pathname, baseUrl);
  const directMatch = SITE_ROUTES.find((route) => route.path === normalizedPath);
  if (directMatch) return directMatch.id;

  if (hash.startsWith('#/')) {
    const normalizedHashPath = stripBasePath(hash.slice(1), '/');
    const hashMatch = SITE_ROUTES.find((route) => route.path === normalizedHashPath);
    if (hashMatch) return hashMatch.id;
  }

  return null;
}

export function resolveAppPageFromLocation(
  pathname: string,
  hash = '',
  baseUrl = '/',
): AppPageId {
  const normalizedPath = stripBasePath(pathname, baseUrl);
  if (normalizedPath !== '/') {
    const directMatch = APP_NAV_ROUTES.find((route) => route.path === normalizedPath);
    if (directMatch) return directMatch.id;
  }

  if (hash.startsWith('#/')) {
    const normalizedHashPath = stripBasePath(hash.slice(1), '/');
    const hashMatch = APP_NAV_ROUTES.find((route) => route.path === normalizedHashPath);
    if (hashMatch) return hashMatch.id;
  }

  return 'home';
}

export const HIDDEN_GAME_LIST_PATH = '/gioi-thieu/danh-sach-game';
export const HIDDEN_GAME_LIST_TITLE = 'Danh sách game — Game Vô Tri';

export function isHiddenGameListRoute(
  pathname: string,
  hash = '',
  baseUrl = '/',
): boolean {
  const normalizedPath = stripBasePath(pathname, baseUrl);
  if (normalizedPath === HIDDEN_GAME_LIST_PATH) return true;

  if (hash.startsWith('#/')) {
    const normalizedHashPath = stripBasePath(hash.slice(1), '/');
    if (normalizedHashPath === HIDDEN_GAME_LIST_PATH) return true;
  }

  return false;
}

const RESERVED_ROUTE_PATHS = new Set([
  ...APP_NAV_ROUTES.map((r) => r.path),
  ...SITE_ROUTES.map((r) => r.path),
  HIDDEN_GAME_LIST_PATH,
]);

const GAME_ID_PATH_REGEX = /^\/([a-zA-Z0-9_-]{1,128})$/;

export function resolveGameIdFromLocation(
  pathname: string,
  hash = '',
  baseUrl = '/',
  validGameIds?: ReadonlySet<string>,
): string | null {
  const tryMatch = (candidatePath: string): string | null => {
    if (RESERVED_ROUTE_PATHS.has(candidatePath)) return null;
    const match = candidatePath.match(GAME_ID_PATH_REGEX);
    if (!match) return null;
    const id = match[1];
    if (validGameIds && !validGameIds.has(id)) return null;
    return id;
  };

  const normalizedPath = stripBasePath(pathname, baseUrl);
  const direct = tryMatch(normalizedPath);
  if (direct) return direct;

  if (hash.startsWith('#/')) {
    const normalizedHashPath = stripBasePath(hash.slice(1), '/');
    const hashed = tryMatch(normalizedHashPath);
    if (hashed) return hashed;
  }

  return null;
}

export function getAppRouteConfig(pageId: AppPageId): AppRouteConfig {
  return APP_NAV_ROUTES.find((route) => route.id === pageId) ?? APP_NAV_ROUTES[0];
}

export function getRouteConfig(pageId: SitePageId): SiteRouteConfig {
  const found = SITE_ROUTES.find((route) => route.id === pageId);
  return found ?? SITE_ROUTES[0];
}

export function getDocumentTitleForPage(pageId: SitePageId | null): string {
  if (!pageId) return HOME_DOCUMENT_TITLE;
  return getRouteConfig(pageId).documentTitle;
}

export function getDocumentTitleForAppPage(pageId: AppPageId): string {
  return getAppRouteConfig(pageId).documentTitle;
}

export function getDocumentTitleForGame(gameTitle: string): string {
  return `${gameTitle} — Game Vô Tri`;
}
