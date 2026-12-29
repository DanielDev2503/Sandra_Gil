function normalizePath(path: string): string {
  if (path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

/**
 * Pure route-matching helper shared across navigation landmarks.
 * - `'/'` always matches strictly.
 * - Other routes match exact path or sub-route segments (`${href}/...`) unless `exact` is true.
 */
export function isNavLinkActive(
  pathname: string | null | undefined,
  href: string,
  exact = false
): boolean {
  if (!pathname) return false;
  const normalizedPathname = normalizePath(pathname);
  const normalizedHref = normalizePath(href);

  if (normalizedHref === '/' || exact) {
    return normalizedPathname === normalizedHref;
  }

  return (
    normalizedPathname === normalizedHref ||
    normalizedPathname.startsWith(`${normalizedHref}/`)
  );
}
