import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import { ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Film, Globe2, Grid2X2, Heart, Info, List, LoaderCircle, Monitor, Play, Radio, RefreshCw, Search, Settings2, ShieldCheck, Smartphone, Sparkles, Trophy, Tv, Upload, X } from 'lucide-react';
import { filterChannels, parseCatalog, readCatalogCache, writeCatalogCache, type Catalog, type Channel } from '@/lib/channels';
import { TvPlayer } from '@/components/tv-player';
import { checkForUpdate, installUpdate, installedVersion, isNativeApp, type AppUpdate } from '@/lib/app-update';

export const Route = createFileRoute('/')({
  validateSearch: z.object({ q: z.string().default(''), category: z.string().default(''), tab: z.string().default('all'), page: z.number().default(1), view: z.string().default('grid') }),
  head: () => ({ meta: [{ title: 'tv | عالمك من القنوات' }, { name: 'description', content: 'قنواتك في مكان واحد. مشغل عربي للقنوات المباشرة مع وضع التلفزيون والجوال.' }, { property: 'og:title', content: 'tv | عالمك من القنوات' }, { property: 'og:description', content: 'تجربة مشاهدة بسيطة، مصممة لك.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Index,
});
const quickCategories = [{ name: 'الرياضة', match: 'قنوات الرياضة', icon: Trophy }, { name: 'الأخبار', match: 'قنوات الأخبار', icon: Globe2 }, { name: 'الأفلام', match: 'قنوات الأفلام', icon: Film }, { name: 'الأطفال', match: 'قنوات الأطفال', icon: Sparkles }, { name: 'السعودية', match: 'قنوات السعودية', icon: Tv }, { name: 'الإذاعات', match: 'اذاعات اسلامية', icon: Radio }];

function Index() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [selected, setSelected] = useState<Channel | null>(null);
  const [active, setActive] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [mode, setMode] = useState('auto');
  const [settings, setSettings] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [appUpdate, setAppUpdate] = useState<AppUpdate | null>(null);
  const [appVersion, setAppVersion] = useState('1.0.0');
  useEffect(() => { void installedVersion().then(v => { if (v) setAppVersion(v.name); }); checkForUpdate().then(setAppUpdate).catch(() => undefined); }, []);
  const [cacheStatus, setCacheStatus] = useState('جارٍ تحميل القائمة');
  const input = useRef<HTMLInputElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const update = (values: Partial<typeof search>) => navigate({ to: '.', search: prev => ({ ...prev, ...values }) });
  async function startInstall(u: AppUpdate) {
    try { await installUpdate(u); setNotice('جارٍ تنزيل التحديث… بعد ما يخلص بتطلع لك شاشة التثبيت، اضغط «تثبيت».'); }
    catch { setNotice('اسمح للتطبيق بتثبيت التطبيقات من الإعدادات، بعدين ارجع واضغط تحديث مرة ثانية.'); }
  }
  async function updateApp() {
    setUpdating(true);
    if (isNativeApp()) {
      try {
        const u = await checkForUpdate();
        if (u) { setAppUpdate(u); await startInstall(u); } else setNotice('عندك آخر إصدار ✅');
      } catch (e) { setNotice(e instanceof Error ? e.message : 'تعذّر التحقق من التحديث.'); }
      setUpdating(false); return;
    }
    try {
      const res = await fetch(window.location.pathname, { cache: 'reload' });
      if (!res.ok) throw new Error('تعذّر الاتصال. تأكد من الإنترنت وجرّب مرة ثانية.');
      window.location.reload();
    } catch (e) { setNotice(e instanceof Error ? e.message : 'تعذّر تحديث التطبيق.'); setUpdating(false); }
  }
  async function load(force = false) {
    setBusy(true);
    try {
      let data = force ? null : await readCatalogCache();
      if (data) setCacheStatus('قائمة محفوظة لمدة ٧ أيام');
      else {
        const res = await fetch(import.meta.env.BASE_URL + 'channels.json', { cache: force ? 'reload' : 'default' });
        if (!res.ok) throw new Error('تعذّر تحميل القائمة. أعد المحاولة.');
        data = parseCatalog(await res.json());
        const cached = await writeCatalogCache(data); setCacheStatus(cached ? 'قائمة محفوظة لمدة ٧ أيام' : 'التخزين المؤقت غير متاح');
      }
      setCatalog(data); setSelected(data.items.find(c => c.name === 'قناة الاولى السعودية') ?? data.items[0] ?? null); setActive(false);
      if (force) setNotice('تم إعادة تحميل قائمة القنوات الأصلية.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'تعذّر تحميل القنوات.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (settings) closeButton.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (settings) { setSettings(false); settingsButton.current?.focus(); } else setActive(false); return; }
      const target = e.target as HTMLElement;
      if (['INPUT', 'SELECT', 'VIDEO'].includes(target.tagName)) return;
      const scope = settings ? document.querySelector('.settings-panel') : document.querySelector('.app');
      const elements = Array.from(scope?.querySelectorAll<HTMLElement>('button:not(:disabled), input, select') ?? []).filter(el => el.getClientRects().length);
      if (settings && e.key === 'Tab') { const i = elements.indexOf(target); if (e.shiftKey && i <= 0) { e.preventDefault(); elements.at(-1)?.focus(); } else if (!e.shiftKey && i === elements.length - 1) { e.preventDefault(); elements[0]?.focus(); } }
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const from = target.getBoundingClientRect(); const x = from.x + from.width / 2; const y = from.y + from.height / 2;
      const candidates = elements.filter(el => el !== target).map(el => { const r = el.getBoundingClientRect(); return { el, dx: r.x + r.width / 2 - x, dy: r.y + r.height / 2 - y }; }).filter(p => e.key === 'ArrowRight' ? p.dx > 8 : e.key === 'ArrowLeft' ? p.dx < -8 : e.key === 'ArrowDown' ? p.dy > 8 : p.dy < -8);
      const horizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
      candidates.sort((a, b) => (horizontal ? Math.abs(a.dx) + Math.abs(a.dy) * 3 : Math.abs(a.dy) + Math.abs(a.dx) * 3) - (horizontal ? Math.abs(b.dx) + Math.abs(b.dy) * 3 : Math.abs(b.dy) + Math.abs(b.dx) * 3));
      (candidates[0]?.el ?? elements[0])?.focus();
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [settings]);
  const items = catalog?.items ?? [];
  const categories = useMemo(() => Array.from(new Set(items.map(c => c.category))), [items]);
  const filtered = useMemo(() => filterChannels(items, search.q, search.category, search.tab, favorites, recent), [items, search, favorites, recent]);
  const pages = Math.max(1, Math.ceil(filtered.length / 20)); const page = Math.min(pages, Math.max(1, Math.floor(search.page) || 1));
  const visible = filtered.slice((page - 1) * 20, page * 20);
  function choose(c: Channel) { setSelected(c); setActive(true); setRecent(prev => [c.id, ...prev.filter(id => id !== c.id)].slice(0, 50)); }
  function favorite(c: Channel) { setFavorites(prev => prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id]); }
  async function importFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { setNotice('حجم الملف أكبر من ١٥ ميجابايت.'); return; }
    try {
      const data = parseCatalog(JSON.parse(await file.text()));
      const cached = await writeCatalogCache(data); setCatalog(data); setSelected(data.items[0] ?? null); setActive(false); setFavorites([]); setRecent([]);
      void update({ q: '', category: '', tab: 'all', page: 1 }); setCacheStatus(cached ? 'قائمة محفوظة لمدة ٧ أيام' : 'التخزين المؤقت غير متاح');
      setNotice(`تم استيراد ${data.items.length.toLocaleString('ar-SA')} قناة${cached ? ' وحفظ القائمة مؤقتًا لمدة أسبوع' : ' لهذه الجلسة فقط'}.`);
    } catch (e) { setNotice(e instanceof SyntaxError ? 'الملف غير صالح. اختر ملف JSON صحيح.' : e instanceof Error ? e.message : 'تعذّر استيراد الملف.'); }
    if (input.current) input.current.value = '';
  }
  return <div className={`app mode-${mode}`}>
    <header className="topbar"><div className="brand"><img src={import.meta.env.BASE_URL + 'tv-icon.png'} alt="أيقونة tv" width={44} height={44} fetchPriority="high" /><span className="wordmark">tv<span>.</span></span><span className="brand-divider" /><span className="brand-subtitle">عالمك من القنوات</span></div><div className="top-actions"><span className="connection"><i /> تجربة مشاهدة، بلا تعقيد</span><div className="device-toggle" aria-label="طريقة العرض"><button className={mode !== 'mobile' ? 'chosen' : ''} aria-label="وضع التلفزيون" aria-pressed={mode === 'tv'} onClick={() => setMode(mode === 'tv' ? 'auto' : 'tv')}><Monitor size={18} /><span>تلفزيون</span></button><button className={mode === 'mobile' ? 'chosen' : ''} aria-label="وضع الجوال" aria-pressed={mode === 'mobile'} onClick={() => setMode(mode === 'mobile' ? 'auto' : 'mobile')}><Smartphone size={17} /></button></div><button ref={settingsButton} className="icon-button" aria-label="الإعدادات" onClick={() => setSettings(true)}><Settings2 size={20} /></button></div></header>
    <aside className="sidebar"><p className="nav-caption">مكتبتك</p><nav aria-label="القائمة الرئيسية">{[{ key: 'all', label: 'كل القنوات', icon: Grid2X2 }, { key: 'favorites', label: 'المفضلة', icon: Heart }, { key: 'recent', label: 'شاهدت مؤخرًا', icon: Clock3 }].map(n => <button key={n.key} className={`nav-item ${search.tab === n.key ? 'selected' : ''}`} onClick={() => void update({ tab: n.key, page: 1, category: '', q: '' })}><n.icon size={19} /><span>{n.label}</span>{n.key === 'all' && <small>{items.length.toLocaleString('en-US')}</small>}{n.key === 'favorites' && favorites.length > 0 && <small>{favorites.length}</small>}</button>)}</nav><div className="sidebar-line" /><p className="nav-caption">اكتشف حسب التصنيف</p><nav aria-label="تصنيفات القنوات">{quickCategories.map(c => <button key={c.name} className={`nav-item ${search.category === c.match ? 'category-selected' : ''}`} onClick={() => void update({ category: c.match, tab: 'all', page: 1 })}><c.icon size={18} /><span>{c.name}</span><ChevronLeft size={14} /></button>)}</nav><div className="sidebar-bottom"><div className="remote-card"><div className="remote-icon"><Monitor size={24} /></div><strong>على شاشتك الكبيرة</strong><p>تصفح بالريموت، وشاهد براحتك.</p><button onClick={() => setMode(mode === 'tv' ? 'auto' : 'tv')}>تفعيل وضع التلفزيون <ArrowLeft size={15} /></button></div><button className="nav-item update-nav" disabled={busy} onClick={() => void load(true)}><RefreshCw size={18} className={busy ? 'spin' : ''} /><span>تحديث القنوات</span></button><span className="version">tv · الإصدار {appVersion}</span></div></aside>
    <main className="main-content"><div className="welcome"><div><p className="eyebrow">كل اللي تحب تشوفه</p><h1>مشاهدة على مزاجك<span>.</span></h1><p>قنواتك المفضلة، أقرب لك من أي وقت.</p></div><div className="catalog-count"><Tv size={19} /><strong>{items.length.toLocaleString('en-US')}</strong><span>قناة بين يديك</span></div></div>
      <section className="watch-section" aria-label="منطقة المشاهدة"><TvPlayer channel={selected} active={active} onStart={() => { if (selected) choose(selected); }} /><div className="now-card"><div className="now-heading"><span className="section-kicker">اختيارك للمشاهدة</span><span className="quality-badge">LIVE</span></div><div className="featured-logo"><Tv size={31} /><span>{selected?.name || 'tv'}</span></div><h2>{selected?.name || 'قناتك القادمة هنا'}</h2><p>{selected?.category || 'عالم من المحتوى'}</p><div className="channel-tags"><span>بث مباشر</span><span>{selected?.kind.toUpperCase() || 'HLS'}</span></div><div className="now-divider" /><p className="now-description">خذ راحتك، اختر قناتك، وخلّ الباقي علينا.</p><button className={`favorite-button ${selected && favorites.includes(selected.id) ? 'is-favorite' : ''}`} disabled={!selected} onClick={() => selected && favorite(selected)}><Heart size={17} fill={selected && favorites.includes(selected.id) ? 'currentColor' : 'none'} />{selected && favorites.includes(selected.id) ? 'أُضيفت للمفضلة' : 'أضف إلى المفضلة'}</button></div></section>
      <section className="channel-section" aria-label="قائمة القنوات"><div className="section-header"><div className="section-title"><span className="title-mark" /><h2>{search.tab === 'favorites' ? 'قنواتك المفضلة' : search.tab === 'recent' ? 'شاهدت مؤخرًا' : 'اكتشف القنوات'}</h2><span className="count-badge">{filtered.length.toLocaleString('en-US')}</span></div><div className="browse-actions"><button className="import-button" onClick={() => input.current?.click()}><Upload size={15} /><span>استيراد قائمة</span></button><div className="view-toggle"><button aria-label="عرض شبكي" aria-pressed={search.view !== 'list'} className={search.view !== 'list' ? 'chosen' : ''} onClick={() => void update({ view: 'grid' })}><Grid2X2 size={17} /></button><button aria-label="عرض قائمة" aria-pressed={search.view === 'list'} className={search.view === 'list' ? 'chosen' : ''} onClick={() => void update({ view: 'list' })}><List size={18} /></button></div></div></div>
        <div className="filters"><label className="search-field"><Search size={18} /><input aria-label="ابحث عن قناة" placeholder="ابحث عن قناة..." value={search.q} onChange={e => void update({ q: e.target.value, page: 1 })} />{search.q && <button aria-label="مسح البحث" onClick={() => void update({ q: '', page: 1 })}><X size={15} /></button>}<kbd>/</kbd></label><label className="category-select"><select aria-label="اختيار التصنيف" value={search.category} onChange={e => void update({ category: e.target.value, page: 1 })}><option value="">كل التصنيفات</option>{categories.map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={16} /></label></div>
        <div className="category-pills"><button className={!search.category ? 'active' : ''} onClick={() => void update({ category: '', page: 1 })}><Grid2X2 size={14} />الكل</button>{quickCategories.map(c => <button key={c.name} className={search.category === c.match ? 'active' : ''} onClick={() => void update({ category: c.match, page: 1 })}><c.icon size={14} />{c.name}</button>)}</div>
        {busy && !catalog ? <div className="empty-state"><LoaderCircle className="spin" /><p>نجهّز قنواتك…</p></div> : visible.length ? <div className={`channel-grid ${search.view === 'list' ? 'list-view' : ''}`}>{visible.map((c, i) => <article className={`channel-card ${selected?.id === c.id && active ? 'playing' : ''}`} key={c.id}><button className="channel-play" aria-label={`تشغيل ${c.name}`} onClick={() => choose(c)}><div className={`channel-art tone-${i % 5}`}><span className="mini-live">مباشر <i /></span><span className="channel-monogram">{c.name.replace(/^قناة\s*/, '')}</span><span className="play-overlay"><Play size={21} fill="currentColor" /></span></div><div className="channel-info"><h3>{c.name}</h3><span>{c.category}</span></div></button><button className={`card-heart ${favorites.includes(c.id) ? 'is-favorite' : ''}`} aria-label={`${favorites.includes(c.id) ? 'إزالة' : 'إضافة'} ${c.name} ${favorites.includes(c.id) ? 'من' : 'إلى'} المفضلة`} onClick={() => favorite(c)}><Heart size={16} fill={favorites.includes(c.id) ? 'currentColor' : 'none'} /></button></article>)}</div> : <div className="empty-state"><Search size={30} /><h3>{catalog ? 'ما فيه قنوات هنا حتى الآن' : 'تعذّر تحميل القائمة'}</h3><p>{search.tab === 'favorites' ? 'اضغط على القلب بجانب أي قناة لإضافتها.' : search.tab === 'recent' ? 'القنوات اللي تشغلها بتظهر هنا.' : 'جرّب تغيير البحث أو التصنيف.'}</p><button className="primary-button" onClick={() => catalog ? void update({ q: '', category: '', tab: 'all', page: 1 }) : void load(true)}>{catalog ? 'عرض كل القنوات' : 'إعادة المحاولة'}</button></div>}
        <div className="pagination"><span>عرض {filtered.length ? (page - 1) * 20 + 1 : 0}–{Math.min(page * 20, filtered.length)} من {filtered.length.toLocaleString('en-US')} قناة</span><div><button aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => void update({ page: page - 1 })}><ChevronRight size={17} /></button><span>صفحة <b>{page}</b> من {pages}</span><button aria-label="الصفحة التالية" disabled={page >= pages} onClick={() => void update({ page: page + 1 })}><ChevronLeft size={17} /></button></div></div>
      </section><footer className="footer"><span><ShieldCheck size={15} />{cacheStatus}</span><span>صُمّم للمشاهدة. بكل بساطة.</span></footer>
    </main>
    <input ref={input} type="file" accept=".json,application/json" aria-label="ملف قائمة القنوات" className="hidden" onChange={e => void importFile(e.target.files?.[0])} />
    {appUpdate && <div className="update-banner" role="status"><RefreshCw size={18} /><p>فيه تحديث جديد للتطبيق ({appUpdate.name})</p><button className="primary-button" autoFocus onClick={() => void startInstall(appUpdate)}>تحديث الآن</button><button aria-label="لاحقًا" onClick={() => setAppUpdate(null)}><X size={17} /></button></div>}
    {notice && <div className="toast" role="status"><Info size={19} /><p>{notice}</p><button aria-label="إغلاق التنبيه" onClick={() => setNotice('')}><X size={17} /></button></div>}
    {settings && <div className="modal-backdrop" onClick={() => { setSettings(false); settingsButton.current?.focus(); }}><section className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={e => e.stopPropagation()}><div className="settings-head"><h2 id="settings-title">إعدادات tv</h2><button ref={closeButton} aria-label="إغلاق الإعدادات" onClick={() => { setSettings(false); settingsButton.current?.focus(); }}><X size={21} /></button></div><p className="settings-intro">تجربتك، بالطريقة اللي تناسبك.</p><h3>تحديث قائمة القنوات</h3><p>ارفع ملف JSON جديد، أو أعد تحميل القائمة الأصلية. القائمة المستوردة تُحفظ مؤقتًا على هذا الجهاز لمدة ٧ أيام ثم يرجع التطبيق للقائمة الأصلية.</p><div className="settings-buttons"><button className="primary-button" onClick={() => input.current?.click()}><Upload size={16} />رفع ملف JSON</button><button className="favorite-button" disabled={busy} onClick={() => void load(true)}><RefreshCw size={16} />القائمة الأصلية</button></div><h3>تحديث التطبيق</h3><p>يتحقق التطبيق من وجود إصدار جديد كل ما تفتحه. تقدر تتحقق الحين وتنزّل التحديث وتثبته من هنا.</p><button className="favorite-button" disabled={updating} onClick={() => void updateApp()}><RefreshCw size={16} className={updating ? 'spin' : ''} />{updating ? 'جارٍ التحقق…' : 'تحقق من التحديث'}</button><h3>المشاهدة والأجهزة</h3><p>استخدم الأسهم للتنقل وEnter للاختيار وEscape للرجوع. تشغيل HLS متاح حسب المتصفح. روابط HTTP وDRM والمصادر التي تشترط Referer أو User-Agent خاص قد لا تعمل؛ هذه الحقول لا يمكن تغييرها من المتصفح.</p><h3>التثبيت على الجوال</h3><p>بعد نشر التطبيق، افتحه في المتصفح واختر «إضافة إلى الشاشة الرئيسية». البث يحتاج إنترنت. لم يُختبر التوافق مع أندرويد ٦ أو الشاشات القديمة.</p><p className="session-note"><Check size={16} /> المفضلة وسجل المشاهدة لهذه الجلسة فقط.</p><span className="version">tv {appVersion} · قائمة {catalog?.version || '1.0'}</span></section></div>}
  </div>;
}
