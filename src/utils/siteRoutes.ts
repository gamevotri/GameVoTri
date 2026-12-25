export type SitePageId =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'dmca'
  | 'content-policy';

export interface SiteRouteConfig {
  id: SitePageId;
  path: string;
  label: string;
  documentTitle: string;
}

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

export const HOME_DOCUMENT_TITLE = 'Game Vô Tri — Tổng hợp mini-game xả stress';

function normalizePathname(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0].split('#')[0].trim();
  if (!withoutQuery || withoutQuery === '/') return '/';
  return withoutQuery.replace(/\/+$/, '').toLowerCase();
}

export function resolveSitePageFromLocation(pathname: string, hash = ''): SitePageId | null {
  const normalizedPath = normalizePathname(pathname);
  const directMatch = SITE_ROUTES.find((route) => route.path === normalizedPath);
  if (directMatch) return directMatch.id;

  if (hash.startsWith('#/')) {
    const normalizedHashPath = normalizePathname(hash.slice(1));
    const hashMatch = SITE_ROUTES.find((route) => route.path === normalizedHashPath);
    if (hashMatch) return hashMatch.id;
  }

  return null;
}

export function getRouteConfig(pageId: SitePageId): SiteRouteConfig {
  const found = SITE_ROUTES.find((route) => route.id === pageId);
  return found ?? SITE_ROUTES[0];
}

export function getDocumentTitleForPage(pageId: SitePageId | null): string {
  if (!pageId) return HOME_DOCUMENT_TITLE;
  return getRouteConfig(pageId).documentTitle;
}
