import { useEffect, useRef, useState } from 'react';
import { Maximize, Play, RotateCcw, Tv, Volume2 } from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Channel } from '@/lib/channels';

type NativePlayerApi = {
  play(o: { url: string; title: string; agent: string; referer: string; kind: string; kid?: string; key?: string }): Promise<void>;
  openExternal(o: { url: string; type?: string }): Promise<void>;
};
const NativePlayer = registerPlugin<NativePlayerApi>('NativePlayer');
const isNative = () => { try { return Capacitor.isNativePlatform(); } catch { return false; } };
const isPage = (kind: string) => kind === 'embed' || kind === 'page' || kind === 'redirect';
function playNative(c: Channel) {
  return isPage(c.kind)
    ? NativePlayer.openExternal({ url: c.url })
    : NativePlayer.play({ url: c.url, title: c.name, agent: c.agent, referer: c.referer, kind: c.kind, kid: c.kid ?? '', key: c.key ?? '' });
}

export function TvPlayer({ channel, active, onStart }: { channel: Channel | null; active: boolean; onStart: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [quality, setQuality] = useState(-1);
  const [levels, setLevels] = useState<{ height: number; index: number }[]>([]);
  const hlsRef = useRef<import('hls.js').default | null>(null);
  useEffect(() => {
    setError(''); setLevels([]); setQuality(-1);
    if (!active || !channel || !video.current) return;
    const el = video.current;
    let disposed = false;
    if (isNative()) {
      playNative(channel).then(() => setError('native')).catch(() => setError('تعذّر فتح المشغل. أعد المحاولة.'));
      return;
    }
    if (channel.kind === 'embed' || channel.kind === 'page' || channel.kind === 'mpd' || channel.kind === 'redirect') {
      setError('هذا المصدر يحتاج مشغلًا خاصًا أو صفحة خارجية. جرّب قناة بصيغة HLS.'); return;
    }
    if (location.protocol === 'https:' && channel.url.startsWith('http:')) {
      setError('رابط القناة غير آمن (HTTP)، والمتصفح يمنع تشغيله. تحتاج رابط HTTPS من مزود القناة.'); return;
    }
    const play = () => { el.play().catch(() => { /* Native play control remains available. */ }); };
    if (channel.kind === 'm3u8' && !el.canPlayType('application/vnd.apple.mpegurl')) {
      import('hls.js').then(({ default: Hls }) => {
        if (disposed) return;
        if (!Hls.isSupported()) { setError('المتصفح ما يدعم هذا البث. جرّب متصفحًا أحدث.'); return; }
        const hls = new Hls(); hlsRef.current = hls;
        hls.loadSource(channel.url); hls.attachMedia(el);
        hls.on(Hls.Events.MANIFEST_PARSED, () => { setLevels(hls.levels.map((l, index) => ({ height: l.height, index }))); play(); });
        hls.on(Hls.Events.ERROR, (_event, data) => { if (data.fatal) setError('تعذّر الاتصال بالبث. قد يكون الرابط متوقفًا أو يمنع التشغيل من المتصفح.'); });
      }).catch(() => setError('تعذّر تحميل المشغل. أعد المحاولة.'));
    } else { el.src = channel.url; play(); }
    return () => { disposed = true; hlsRef.current?.destroy(); hlsRef.current = null; el.pause(); el.removeAttribute('src'); el.load(); };
  }, [channel, active, attempt]);
  return <div className="player-shell" ref={box}>
    <div className="player-top"><span className="live-label"><i /> بث مباشر</span><span className="player-tag">{active ? channel?.kind.toUpperCase() : 'جاهز للمشاهدة'}</span></div>
    {active && <video ref={video} className={error ? 'hidden' : ''} controls playsInline preload="none" aria-label="مشغل القناة" onError={() => setError('تعذّر تشغيل هذا المصدر. جرّب قناة ثانية أو أعد المحاولة.')} />}
    {(!active || error) && <div className="player-idle">
      <div className="signal-rings"><Tv size={48} strokeWidth={1.2} /></div>
      <h2>{error === 'native' ? channel?.name : error ? 'البث غير متاح حاليًا' : 'عالم من القنوات، في مكان واحد'}</h2>
      <p>{error === 'native' ? 'تم فتح القناة في المشغل. اضغط تشغيل لفتحها من جديد.' : error || 'اختر قناتك المفضلة واستمتع بالمشاهدة'}</p>
      <button className="primary-button" onClick={() => error ? setAttempt(a => a + 1) : onStart()} disabled={!channel}>{error && error !== 'native' ? <RotateCcw size={17} /> : <Play size={17} fill="currentColor" />}{error === 'native' ? 'تشغيل' : error ? 'إعادة المحاولة' : 'ابدأ المشاهدة'}</button>
      {error && isNative() && channel && !isPage(channel.kind) && <button className="primary-button" onClick={() => NativePlayer.openExternal({ url: channel.url, type: 'video/*' }).catch(() => undefined)}>فتح بمشغل خارجي</button>}
    </div>}
    <div className="player-bottom"><div><Volume2 size={17} /><span>{channel?.name || 'اختر قناة'}</span></div><div><select aria-label="جودة البث" value={quality} onChange={e => { const q = Number(e.target.value); setQuality(q); if (hlsRef.current) hlsRef.current.currentLevel = q; }}><option value={-1}>الجودة التلقائية</option>{levels.map(l => <option key={l.index} value={l.index}>{l.height || 'مصدر'}p</option>)}</select><button aria-label="ملء الشاشة" onClick={() => { if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(() => setError('ملء الشاشة غير متاح في هذا المتصفح.')); }}><Maximize size={18} /></button></div></div>
  </div>;
}
