import './platform/boot';
import './ui/fonts.css';
import { registerContent } from './content/index';
import { bootLoader, loaderStage } from './ui/loading';
import { itemModelsLoading, itemModelsReady } from './items/glbModels';

const params = new URLSearchParams(location.search);
// the painted loading screen goes up first (src/ui/loading.ts)
if (!params.get('gallery') && !params.has('sandbox') && !params.has('achstudio') && !params.has('archive')) { try { bootLoader(params.has('quick') ? 'Waking the unit' : 'Warming the terminal'); } catch (e) { console.warn('loader', e); } }
registerContent();
// the converted item models (src/items/glbModels.ts) load while the rest boots; the game waits for them below
void itemModelsLoading();
// words are baked into canvases and textures once, so no screen is drawn before Alagard is in (a slow disk gives up at 6 s)
const fontIn = Promise.race([document.fonts.load('16px Alagard'), new Promise((r) => setTimeout(r, 6000))]).catch(() => undefined);
const assetsReady = () => Promise.all([itemModelsReady(), fontIn]);
loaderStage(0.18, 'Filing the inhabitants');

const gallery = params.get('gallery');
if (import.meta.env.DEV && params.has('loader')) {
  // dev: the loading screen alone (src/ui/loading.ts; window.__loader.seek(t) for stills)
} else if (gallery) {
  import('./dev/gallery').then(async (m) => { await assetsReady(); m.runGallery(gallery, params); });
} else if (import.meta.env.DEV && params.has('surgery')) {
  // dev: straight onto the operating table
  Promise.all([import('./ui/surgery/surgery'), import('./entities/humanRig'), import('./entities/humanLooks')]).then(([S, R, L]) => {
    const app = { ...R.randomAppearance(Math.random), ...L.randomLooks(Math.random, Math.random() < 0.5) };
    S.startSurgery(app as any, (r) => console.log('surgery done', r), { name: 'UNIT 7719' });
  });
} else if (import.meta.env.DEV && params.has('archive')) {
  // dev: straight to the Archive's wall (window.__archive)
  void assetsReady().then(() => import('./ui/menus/archive')).then((m) => m.devArchive());
} else if (params.has('achstudio')) {
  // round 34: the achievement icons' studio (scripts/steam-ach.mjs --icons renders the Steam PNGs through it)
  import('./content/achModels/studio').then((m) => m.runStudio());
} else if (params.has('sandbox')) {
  import('./dev/sandbox').then((m) => m.runSandbox(params));
} else if (params.has('quick')) {
  // dev: straight into a fresh world
  loaderStage(0.3, 'Loading the level');
  import('./game/session').then(async (m) => { await assetsReady(); loaderStage(0.62, 'Building the backrooms'); setTimeout(() => m.startSolo({ name: 'Survivor', seed: Number(params.get('seed') || 1337) }), 30); });
} else {
  loaderStage(0.3, 'Loading the institute');
  import('./game/launch').then(async (L) => {
    await assetsReady();
    loaderStage(0.55, 'Opening the files');
    const cfg = L.takeLaunch();
    if (cfg) { L.launch(cfg); return; }
    // ?prologue: straight into the first run. Otherwise the title menu always comes first; its
    // New unit plays the prologue the first time (src/ui/menus/title.ts newGame)
    const P = await import('./game/prologue');
    if (new URLSearchParams(location.search).get('prologue') === '1' && P.prologueWanted()) { await P.runPrologue(); return; }
    // (round 16: the title is only its menu; the prologue is the cassette on the console, src/ui/menus/title.ts)
    await import('./ui/menus/title').then((m) => m.showTitle());
  });
}
