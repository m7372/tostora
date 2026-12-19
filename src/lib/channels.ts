export type Channel = { id: string; name: string; category: string; image: string; url: string; kind: string; agent: string; referer: string; kid?: string; key?: string };
export type Catalog = { items: Channel[]; version: string };
export const WEEK = 7 * 24 * 60 * 60 * 1000;
export function cacheIsFresh(savedAt: number, now: number) { return savedAt <= now && now - savedAt < WEEK; }
export function parseCatalog(value: unknown): Catalog {
  const obj = value as { items?: unknown; version?: unknown } | null;
  const rows = Array.isArray(value) ? value : obj?.items;
  if (!Array.isArray(rows) || !rows.length) throw new Error('الملف لازم يحتوي قائمة قنوات غير فارغة.');
  const items: Channel[] = [];
  for (const [index, raw] of rows.entries()) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    if (typeof r['name'] !== 'string' || typeof r['url'] !== 'string' || !/^https?:\/\//i.test(r['url'])) continue;
    const str = (key: string, fallback = '') => typeof r[key] === 'string' ? r[key] as string : fallback;
    items.push({ id: `${str('id', String(index))}-${index}`, name: str('name'), category: str('category', 'أخرى'), image: str('image'), url: str('url'), kind: str('kind', 'other'), agent: str('agent'), referer: str('referer'), ...drmKeys(r['drm']) });
  }
  if (!items.length) throw new Error('ما لقينا قنوات صالحة. تأكد من حقول name و url.');
  return { items, version: typeof obj?.version === 'string' ? obj.version : '1.0' };
}
export function filterChannels(items: Channel[], q: string, category: string, tab: string, favorites: string[], recent: string[]) {
  return items.filter(c => (!q || c.name.toLowerCase().includes(q.trim().toLowerCase())) && (!category || c.category === category) && (tab !== 'favorites' || favorites.includes(c.id)) && (tab !== 'recent' || recent.includes(c.id)));
}
export async function readCatalogCache(): Promise<Catalog | null> {
  try {
    const db = await openCache();
    return await new Promise(resolve => {
      const req = db.transaction('catalog').objectStore('catalog').get('current');
      req.onsuccess = () => { const row = req.result as { savedAt: number; catalog: Catalog } | undefined; resolve(row && cacheIsFresh(row.savedAt, Date.now()) ? row.catalog : null); db.close(); };
      req.onerror = () => { resolve(null); db.close(); };
    });
  } catch { return null; }
}
export async function writeCatalogCache(catalog: Catalog) {
  try {
    const db = await openCache();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('catalog', 'readwrite');
      tx.objectStore('catalog').put({ savedAt: Date.now(), catalog }, 'current');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
    return true;
  } catch { return false; }
}
function openCache(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('tv-catalog-cache', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('catalog');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function drmKeys(drm: unknown): { kid?: string; key?: string } {
  if (!drm || typeof drm !== 'object') return {};
  const d = drm as Record<string, unknown>;
  return typeof d['kid_hex'] === 'string' && typeof d['key_hex'] === 'string' ? { kid: d['kid_hex'] as string, key: d['key_hex'] as string } : {};
}
