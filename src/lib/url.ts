const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Odkaz s ohledem na base path GitHub Pages. */
export function href(path: string): string {
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  return `${base}/${path.replace(/^\//, '')}`;
}

export function isCurrent(current: string, path: string): boolean {
  const c = current.replace(base, '').replace(/\/$/, '') || '/';
  const p = path.replace(/\/$/, '') || '/';
  return p === '/' ? c === '/' : c === p || c.startsWith(p + '/');
}
