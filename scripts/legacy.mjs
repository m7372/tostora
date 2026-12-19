// يحوّل ملفات البناء لتشتغل على متصفحات أندرويد القديمة (أندرويد ٦ والشاشات)
import { readFileSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'esbuild';
import { transform as cssTransform } from 'lightningcss';

const dir = 'dist/client';
const target = ['chrome64'];
const js = code => transformSync(code, { target, loader: 'js', minify: true, legalComments: 'none' }).code;
const jsModule = code => transformSync(code, { target, loader: 'js', format: 'esm', minify: true, legalComments: 'none' }).code;

function oklchToRgb(l, c, h) {
  const hr = (h * Math.PI) / 180, a = c * Math.cos(hr), b = c * Math.sin(hr);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b, m_ = l - 0.1055613458 * a - 0.0638541728 * b, s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const L = l_ ** 3, M = m_ ** 3, S = s_ ** 3;
  const lin = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
  return lin.map(v => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); });
}
const num = (v, pct) => v.endsWith('%') ? parseFloat(v) / 100 * (pct ?? 1) : parseFloat(v);
function lowerOklch(css) {
  return css.replace(/oklch\(\s*([\d.]+%?)\s+([\d.]+%?)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+%?))?\s*\)/g, (_, l, c, h, al) => {
    const [r, g, b] = oklchToRgb(num(l), num(c, 0.4), parseFloat(h));
    return al === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${num(al)})`;
  });
}

// المتصفحات القديمة تتجاهل كل ما داخل @layer، فنفكّها بالترتيب نفسه
function unwrapLayers(css) {
  let out = '', i = 0;
  const re = /@layer\s+[\w.-]+\s*\{/g;
  let m;
  while ((m = re.exec(css))) {
    out += css.slice(i, m.index);
    let depth = 1, j = re.lastIndex;
    for (; j < css.length && depth; j++) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; }
    out += unwrapLayers(css.slice(re.lastIndex, j - 1));
    i = j; re.lastIndex = j;
  }
  return out + css.slice(i);
}

for (const f of readdirSync(join(dir, 'assets'))) {
  const p = join(dir, 'assets', f);
  if (f.endsWith('.js')) writeFileSync(p, jsModule(readFileSync(p, 'utf8')));
  if (f.endsWith('.css')) {
    const src = unwrapLayers(lowerOklch(readFileSync(p, 'utf8'))).replace(/@layer\s+[\w\s.,-]+;/g, '');
    const out = cssTransform({
      filename: f, code: Buffer.from(src), minify: true,
      targets: { chrome: 64 << 16 },
    });
    writeFileSync(p, out.code);
  }
}

const htmlPath = join(dir, 'index.html');
let html = readFileSync(htmlPath, 'utf8');
html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (whole, attrs, body) => {
  if (!body.trim() || /type="application\/(ld\+)?json"/.test(attrs)) return whole;
  try { return `<script${attrs}>${/type="module"/.test(attrs) ? jsModule(body) : js(body)}</script>`; } catch { return whole; }
});
// مكتبة تعويض للدوال الحديثة الناقصة في المتصفحات القديمة، تُحمَّل قبل أي سكربت
copyFileSync('node_modules/core-js-bundle/minified.js', join(dir, 'legacy-polyfills.js'));
html = html.replace(/<head>/, m => `${m}<script src="${process.env.BASE_PATH || '/'}legacy-polyfills.js"></script>`);
writeFileSync(htmlPath, lowerOklch(html));
console.log('legacy ok');
