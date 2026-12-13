// steam/achievements.csv from src/platform/achievementDefs.ts (the one list the game and Steamworks share), and the
// achievement icons.
//   node scripts/steam-ach.mjs                                   the csv
//   node scripts/steam-ach.mjs --icons http://127.0.0.1:5199     the csv and the icons: every achievement's bespoke model
//        (src/content/achModels/) shot in the studio (?achstudio, achModels/studio.ts) and finished as pixel art
//        (achModels/pixel.ts), saved as steam/icons/<api>.png (achieved, 256 x 256) and <api>_gray.png (locked, frosted)
//   --only ACH_A,ACH_B                                           just those icons
// Columns follow the Steamworks achievement page: API name, display name, description, hidden (0/1), the achieved
// icon and the unachieved (greyed) icon (upload both in Steamworks; 256 x 256 is scaled to Steam's 64 x 64).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = readFileSync(join(root, 'src/platform/achievementDefs.ts'), 'utf8');
const list = [];
// one entry per line: { api: '...', name: '...', desc: '...', cat: '...', icon: '...', hidden: true }
const field = (line, k) => { const m = new RegExp(`\\b${k}:\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(line); return m ? m[1].replace(/\\'/g, "'") : null; };
for (const line of src.split('\n')) {
  if (!/^\s*\{\s*api:/.test(line)) continue;
  const a = { api: field(line, 'api'), name: field(line, 'name'), desc: field(line, 'desc'), cat: field(line, 'cat'), icon: field(line, 'icon'), hidden: /\bhidden:\s*true\b/.test(line) };
  if (!a.api || !a.name || !a.desc) throw new Error('unreadable achievement line: ' + line.trim());
  list.push(a);
}
if (list.length < 100) throw new Error(`only ${list.length} achievements parsed`);
const dup = list.map((a) => a.api).filter((k, i, l) => l.indexOf(k) !== i);
if (dup.length) throw new Error('duplicate API names: ' + dup.join(', '));
const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
const rows = ['api_name,display_name,description,hidden,icon,icon_gray', ...list.map((a) => [a.api, q(a.name), q(a.desc), a.hidden ? 1 : 0, `icons/${a.api.toLowerCase()}.png`, `icons/${a.api.toLowerCase()}_gray.png`].join(','))];
mkdirSync(join(root, 'steam'), { recursive: true });
writeFileSync(join(root, 'steam/achievements.csv'), rows.join('\n') + '\n');
console.log(`steam/achievements.csv: ${list.length} achievements`);

const iconsAt = process.argv.indexOf('--icons');
if (iconsAt >= 0) {
  const base = (process.argv[iconsAt + 1] || 'http://127.0.0.1:5199').replace(/\/$/, '');
  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt >= 0 ? new Set(String(process.argv[onlyAt + 1] || '').split(',').filter(Boolean)) : null;
  const { chromium } = await import('playwright-core');
  const exe = process.env.CHROME || ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((f) => existsSync(f));
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 256, height: 256 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(600000);
  page.on('pageerror', (e) => console.log('  <pageerror>', e.message));
  await page.goto(base + '/?achstudio', { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__studio, null, { polling: 250, timeout: 600000 });
  const out = join(root, 'steam/icons');
  mkdirSync(out, { recursive: true });
  let n = 0;
  const missing = [];
  for (const a of list) {
    if (only && !only.has(a.api)) continue;
    const r = await page.evaluate((api) => window.__studio.shot(api), a.api);
    if (!r) { missing.push(a.api); continue; }
    const save = (url, name) => writeFileSync(join(out, name), Buffer.from(url.replace(/^data:image\/png;base64,/, ''), 'base64'));
    save(r.png, `${a.api.toLowerCase()}.png`);
    save(r.gray, `${a.api.toLowerCase()}_gray.png`);
    n++;
    if (n % 10 === 0) console.log(`  ${n} icons`);
  }
  await browser.close();
  console.log(`steam/icons: ${n} achieved + ${n} locked icons (256 x 256)`);
  if (missing.length) console.log(`  no model yet (${missing.length}): ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? ' ...' : ''}`);
}
