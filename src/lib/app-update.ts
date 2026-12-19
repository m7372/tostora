import { Capacitor, registerPlugin } from '@capacitor/core';

type UpdaterApi = {
  getVersion(): Promise<{ code: number; name: string }>;
  installUpdate(o: { url: string }): Promise<void>;
};
const Updater = registerPlugin<UpdaterApi>('NativePlayer');
export const RELEASES = 'https://api.github.com/repos/m7372/tostora/releases/latest';
export type AppUpdate = { code: number; name: string; url: string };

export const isNativeApp = () => { try { return Capacitor.isNativePlatform(); } catch { return false; } };

export async function installedVersion() {
  if (!isNativeApp()) return null;
  try { return await Updater.getVersion(); } catch { return null; }
}

export async function checkForUpdate(): Promise<AppUpdate | null> {
  const current = await installedVersion();
  if (!current) return null;
  const res = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!res.ok) throw new Error('تعذّر التحقق من التحديث. تأكد من الإنترنت.');
  const data = await res.json() as { tag_name?: string; assets?: { name: string; browser_download_url: string }[] };
  const code = Number((data.tag_name || '').split('.').pop());
  const asset = data.assets?.find(a => a.name.endsWith('.apk'));
  if (!asset || !Number.isFinite(code) || code <= current.code) return null;
  return { code, name: data.tag_name || '', url: asset.browser_download_url };
}

export function installUpdate(update: AppUpdate) {
  return Updater.installUpdate({ url: update.url });
}
