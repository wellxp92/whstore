export type AppRoute = 'catalog' | 'admin';

export function isAdminRouteLocation(
  pathname: string,
  search: string,
  hash: string
): boolean {
  const cleanPath = String(pathname || '').trim().toLowerCase();
  const cleanHash = String(hash || '').trim().toLowerCase();
  const cleanSearch = String(search || '').trim();

  if (
    cleanPath === '/admin' ||
    cleanPath.startsWith('/admin/') ||
    cleanPath === '/adm' ||
    cleanPath.startsWith('/adm/')
  ) {
    return true;
  }

  if (
    cleanHash === '#admin' ||
    cleanHash.startsWith('#admin/') ||
    cleanHash.startsWith('#admin?') ||
    cleanHash === '#/admin' ||
    cleanHash.startsWith('#/admin/') ||
    cleanHash.startsWith('#/admin?') ||
    cleanHash === '#adm' ||
    cleanHash.startsWith('#adm/') ||
    cleanHash.startsWith('#adm?') ||
    cleanHash === '#/adm' ||
    cleanHash.startsWith('#/adm/') ||
    cleanHash.startsWith('#/adm?')
  ) {
    return true;
  }

  if (cleanSearch) {
    try {
      const params = new URLSearchParams(cleanSearch);
      const adminParam = params.get('admin');
      const admParam = params.get('adm');
      const modoParam = (params.get('modo') || params.get('mode') || '').trim().toLowerCase();
      if (
        (params.has('admin') && adminParam !== '0' && adminParam !== 'false') ||
        (params.has('adm') && admParam !== '0' && admParam !== 'false') ||
        modoParam === 'admin' ||
        modoParam === 'adm'
      ) {
        return true;
      }
    } catch {
      // Ignore malformed query strings
    }
  }

  return false;
}

export function resolveAppRouteFromLocation(
  pathname: string,
  search: string,
  hash: string
): AppRoute {
  return isAdminRouteLocation(pathname, search, hash) ? 'admin' : 'catalog';
}
