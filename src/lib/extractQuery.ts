export function extractQueryFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const isGoogle = u.hostname === 'www.google.com' || u.hostname === 'www.google.co.jp';
    if (!isGoogle) return null;
    if (!u.pathname.startsWith('/search')) return null;
    const q = u.searchParams.get('q');
    return q && q.trim().length > 0 ? q.trim() : null;
  } catch {
    return null;
  }
}

export function buildSearchUrl(query: string, hostname = 'www.google.com'): string {
  const u = new URL(`https://${hostname}/search`);
  u.searchParams.set('q', query);
  return u.toString();
}
