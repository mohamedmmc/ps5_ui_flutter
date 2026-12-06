// Save data: the chapters a visitor reached in each game, kept in localStorage. It is never shown as a score:
// it only lets « Continuer » reopen the last chapter.
const KEY = 'mmc-progress';
type Entry = { seen: string[]; total: number; last?: string };
type Store = Record<string, Entry>;

export function readProgress(): Store {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    // Keep only well-formed entries (stored data may come from an older version or be edited by hand).
    return Object.fromEntries(
      Object.entries(v as Record<string, Entry>).filter(([, e]) => e && Array.isArray(e.seen) && typeof e.total === 'number' && e.total > 0),
    );
  } catch {
    return {};
  }
}

export function markSeen(slug: string, id: string, total: number) {
  const s = readProgress();
  const e: Entry = s[slug] ?? { seen: [], total };
  if (!e.seen.includes(id)) e.seen.push(id);
  e.total = total;
  e.last = id;
  s[slug] = e;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  return e;
}

/** Forget saved chapters a game no longer has, so « Continuer » never points at a chapter that is gone. */
export function keepChapters(slug: string, ids: string[]) {
  const s = readProgress();
  const e = s[slug];
  if (!e || !ids.length) return;
  const seen = e.seen.filter((id) => ids.includes(id));
  if (seen.length === e.seen.length && e.total === ids.length) return;
  s[slug] = { seen, total: ids.length, last: e.last && ids.includes(e.last) ? e.last : undefined };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}
