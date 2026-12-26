import { Game, GameSystem } from './game';
import { G } from './G';
// round 40: the Archive's quest cells count the run's events from the start (src/game/archive/deeds.ts)
import './archive';
import { SurvivalSystem } from '../survival/survivalSystem';
import { Player } from '../entities/player';
import { Appearance, randomAppearance } from '../entities/humanRig';
import { Item, hasItemDef, itemDef } from '../items/item';
import { Rng, restoreUidCounter, setUidSlot } from '../core/rng';
import { createItem } from '../items/factory';
import { UI } from '../ui/ui';
import { InventoryUI } from '../ui/inventory';
import { GrabCut } from '../ui/fpack/grab';
import { Interact } from '../interact/world';
import { FloorItemRenderer } from '../items/worldItems';
import '../world/sciFx';
import { bus } from '../core/events';
import { CreatureSystem } from '../creatures/manager';
import { CombatSystem } from './combat';
import { GoreSystem } from '../gore/gore';
import { installNotices } from '../ui/broadcast/notices';
import { installSuitLamp } from './suitLamp';
import { Holo } from '../ui/holo/holo';
import { BodyHud } from '../ui/body/bodyHud';
import { AudioEngine } from '../audio/audio';
import { MissionSystem } from '../missions/missions';
import '../missions/directives';
import { installContract, issueKit, skipIntake } from './debt';
import { ShiftSystem } from '../world/shift';
import { WorldSystems } from '../items/worldSystems';
import { VehicleSystem } from '../vehicles/vehicles';
import { replayOps, op } from './ops';
import { restorePlayer, restoreAfterLoad, saveGame, SaveData } from './save';
import { installBody } from './body/view';
import { clearWake, wakeSpot } from './body/world';
import { occupationByKey } from '../survival/traits';
import { installCyber, applyLoadout, takePendingLoadout } from '../survival/cyber';
import { PauseMenu } from '../ui/menus/pause';
import { GrabSystem } from '../interact/grab';
import { installBuild } from '../build';
import { installCook } from '../cook';
import { TouchControls } from '../ui/touch/touch';
import type { Net, Welcome } from '../net/net';
import { introWanted, startIntro, INTRO_ZONE } from './intro';
import { gateStartZone, gateRunStart } from './gate';
import { startMetaRun } from './metaRun';
import { Handler } from './handler';
import { installLink } from './link';
import { SeamFx } from './seam';
import { installSocial } from '../social';
import { installAnomalies } from '../world/anomalies';
import { installFactions } from '../tribes/install';
import { installCheckpoints } from './checkpoint';
import { installCine } from './cine';
import { installSecCams } from '../world/secCams';
import { installFeeds } from './feeds';
import { installGrass } from '../gfx/grass';
import { installMindFx } from '../gfx/mindFx';
import '../game/worldOps';
import '../world/zones';

export interface SessionOpts {
  mode: 'solo' | 'host' | 'client';
  name: string;
  app?: Appearance;
  occupation?: string;
  traits?: string[];
  /** cyberware fitted on the operating table ({slot: part key}, src/ui/surgery) */
  cyber?: Record<string, string>;
  seed?: number;
  sandbox?: Partial<Game['sandbox']>;
  directives?: boolean;
  net?: Net;
  welcome?: Welcome;
  save?: SaveData;
  /** round 15: a new file on the old world from a checkpoint (plays the relay's re-entry) */
  reentry?: boolean;
}
/** kept for dev entry points */
export interface NewGameOpts { name: string; app?: Appearance; occupation?: string; traits?: string[]; seed?: number; cyber?: Record<string, string> }

export function newItem(key: string, extra: Partial<Item> = {}): Item {
  return { ...createItem(key, undefined, { pristine: true }), ...extra };
}

/** Renders floor items & handles global hotkeys */
class WorldExtras implements GameSystem {
  name = 'extras';
  floor = new FloorItemRenderer();
  private autosaveT = 300;
  private shoutT = 0;
  constructor(g: Game) { g.pr.scene.add(this.floor.root); }
  update(dt: number) {
    const g = G;
    if (!g.view) return;
    const R = g.pr.lowW * g.pr.pxSize * 0.7 + 4;
    this.floor.walkers = [...g.players.values()];
    this.floor.update(g.zone, g.pr.target.x, g.pr.target.z, R, (x, y) => g.view!.vis.isVisible(x, y), dt);
    const inp = g.input;
    if (inp.hit('inventory')) g.ui?.inventory?.toggle();
    // Q: shout. Friends hear it across the floor; so does everything else.
    this.shoutT -= dt;
    // (with the social layer installed, Q is tap = whistle / hold = shout: src/social/social.ts)
    if (!g.social && inp.hit('shout') && this.shoutT <= 0 && !g.local.body.dead) {
      this.shoutT = 2.5;
      const p = g.local;
      const alone = g.players.size <= 1;
      const lines = alone ? ['HELLO?!', 'IS ANYONE THERE?', 'HEY!', 'HELLO?'] : ['HEY!', 'OVER HERE!', 'HERE!', 'COME HERE!', 'WAIT UP!'];
      const text = lines[Math.floor(Math.random() * lines.length)];
      g.ui?.say?.(p, text, 'shout', 2.5);
      g.audio?.at?.('shout', p.x, p.z, 1);
      bus.emit('noise', { x: p.x, z: p.z, radius: 28, kind: 'shout', zone: p.zoneKey, by: p.id });
      g.net?.shout?.(text);
      bus.emit('shout', p);
    }
    // autosave every five minutes (solo / host)
    this.autosaveT -= dt;
    if (this.autosaveT <= 0) { this.autosaveT = 300; if (g.role !== 'client' && !g.local.body.dead) saveGame().then((ok) => { if (ok) g.ui?.toast?.('SAVED', '', 1.5); }); }
  }
}

export function startSolo(opts: NewGameOpts): Game {
  return startSession({ mode: 'solo', ...opts });
}

/** Build a complete running game: new world, loaded save, co-op host or co-op client. */
export function startSession(o: SessionOpts): Game {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const g = new Game(canvas);
  g.role = o.mode;
  const w = o.welcome, s = o.save;
  g.worldSeed = w?.seed ?? s?.seed ?? o.seed ?? 1337;
  Object.assign(g.sandbox, w?.sandbox ?? s?.sandbox ?? o.sandbox ?? {});
  if (o.net) {
    g.net = o.net;
    setUidSlot(Math.max(0, Number(o.net.id.slice(1)) - 1));
  }
  if (s) { g.saveId = s.id; g.playMinutes = s.playMinutes || 0; }
  g.clock.hours = w?.hours ?? s?.hours ?? g.sandbox.startHour;
  g.collapse = w?.collapse ?? s?.collapse ?? 0;

  // on-screen controls run first so their input is in place before other systems read it
  g.addSystem(new TouchControls(g));
  const surv = new SurvivalSystem();
  g.survival = surv;
  g.addSystem(surv);
  g.addSystem(new WorldExtras(g));
  // round 17: the instanced, wind-blown, trampled grass on the open levels (src/gfx/grass.ts)
  try { installGrass(g); } catch (e) { console.warn('grass', e); }
  // round 17: panic and the mind on screen (src/gfx/mindFx.ts, src/gfx/motionFx.ts)
  try { installMindFx(g); } catch (e) { console.warn('mind fx', e); }
  g.addSystem(new CreatureSystem());
  g.addSystem(new CombatSystem());
  g.addSystem(new GoreSystem());
  const audio = new AudioEngine();
  g.audio = audio;
  g.addSystem({ name: 'audio', update: (dt) => audio.update(dt) });
  const missions = new MissionSystem();
  g.missions = missions;
  missions.enabled = o.directives ?? true;
  g.addSystem(missions);
  // the debt contract: ledger, BAILIFF band, hoppers, transport (src/game/debt)
  installContract(g);
  // cyberware: installed parts and their effects, field surgery (src/survival/cyber.ts)
  installCyber(g);
  g.addSystem(new ShiftSystem());
  const items = new WorldSystems();
  g.items = items;
  g.addSystem(items);
  g.addSystem(new VehicleSystem());
  if (o.net) g.addSystem(o.net);
  const ui = new UI();
  g.ui = ui;
  // the pack is the first-person backpack scene (src/ui/inventory.ts); floor pickups get a quick grab through the
  // eyes (src/ui/fpack/grab.ts)
  ui.inventory = new InventoryUI(ui);
  new GrabCut(ui);
  // round 14: no wrist watch. Calder says what it used to show (src/ui/broadcast/notices.ts); F is the suit lamp
  installNotices();
  installSuitLamp();
  g.holo = new Holo();
  g.hudBody = new BodyHud();
  const interact = new Interact();
  // physical interaction, no popups: right click = primary verb, hold = grab, tools on left click (src/interact/grab.ts)
  // build mode, welding, settlements, farming; cooking and butchery (src/build, src/cook). Before grab: build mode owns the left button
  installBuild(g);
  installCook(g);
  g.addSystem(new GrabSystem());
  // round 19: hands full (armloads of planks, dragging bodies) and pickups to the hotbar first (src/interact/haul.ts)
  import('../interact/haul').then((m) => m.installHaul()).catch((e) => console.warn('haul', e));
  new PauseMenu();
  // round 18: the core keys, each shown once on a first run (src/ui/keyHints.ts)
  import('../ui/keyHints').then((m) => m.installKeyHints()).catch((e) => console.warn('key hints', e));
  // round 19: the tracked job and its clock, small at the top of the screen
  import('../ui/questTracker').then((m) => m.installQuestTracker()).catch((e) => console.warn('quest tracker', e));
  // round 17: Tab and the phone's MENU key raise the wrist terminal (src/ui/bandos); Esc is the pause
  import('../ui/bandos/bandos').then((m) => m.installBandOS()).catch((e) => console.warn('band os', e));

  // ---- the survivor
  const id = o.net?.id ?? 'p1';
  // round 40: a world left with nobody in it (src/game/body/world.ts): a new unit goes down into it
  const own = s && !s.vacant ? s : null;
  if (s && !own) { restoreUidCounter(s.uid || 0); g.clock.hours += 3; }
  const app = own?.player?.app ?? o.app ?? randomAppearance(Math.random);
  const p = new Player(id, own?.player?.name ?? o.name, app, true);
  if (own) restorePlayer(p, own.player);
  else {
    for (const t of o.traits || []) p.body.traits.add(t);
    p.setOccupation(o.occupation || 'unemployed');
    // the operating table's hardware (passed in, or left by the last surgery)
    applyLoadout(p, (o.cyber as any) ?? takePendingLoadout());
    // a Remittance debtor's intake kit (src/game/debt): jumpsuit, slip-ons, issue pack, a ration bar, a water pouch
    issueKit(p, (k, wear) => { if (!hasItemDef(k)) return null; const it = newItem(k); p.inv.add(it); if (wear) p.wear(it); return it; });
    // (free survival has no BAILIFF band; round 14: and no wrist monitor either, the body HUD shows the vitals)
    if (!p.worn.size) for (const k of ['tshirt', 'jeans', 'sneakers', 'socks']) if (hasItemDef(k)) { const it = newItem(k); p.inv.add(it); p.wear(it); }
    // the job's kit: clothing and bags go on (as the personnel-file preview shows), the rest into the pockets
    for (const k of occupationByKey(p.occupation).items) {
      if (!hasItemDef(k)) continue;
      const it = newItem(k); p.inv.add(it);
      const d = itemDef(k);
      // (the intake kit stays on: job clothes only fill slots the jumpsuit and pack leave free)
      if ((d.clothing && !p.worn.has(d.clothing.slot as any)) || (d.bag?.slot === 'back' && !p.worn.has('back'))) p.wear(it);
    }
  }
  g.local = p;
  g.addPlayer(p);
  // the Seam's overlays and Dr. Calder, the hologram handler (local to each player)
  g.addSystem(new SeamFx());
  g.addSystem(new Handler());
  // the operator-unit link: low sanity makes it lag, drift, flip, act alone and drop (src/game/link)
  try { installLink(g); } catch (e) { console.warn('link', e); }
  // emotes, whistles, the 8-bit voice, holes and shared floors, the dimensions (src/social)
  installSocial(g);
  // the Ledge's melt and heat, and the studyable anomalies in the levels (src/world/anomalies)
  try { installAnomalies(g); } catch (e) { console.warn('anomalies', e); }
  // scanning for data, brain-swap domination and thralls, the tribes (src/scan, src/dominion, src/tribes)
  installFactions(g);
  // round 15 (WORLD): checkpoints (the presses, the relay booths) and the first-person cinematics (src/game/checkpoint.ts, src/game/cine)
  try { installCheckpoints(g, s ?? null); } catch (e) { console.warn('checkpoints', e); }
  try { installCine(g, { reentry: !!o.reentry }); } catch (e) { console.warn('cine', e); }
  // round 31: the levels' security cameras and the feed desk that watches them (src/world/secCams.ts, ./feeds.ts)
  try { installSecCams(g); installFeeds(g); } catch (e) { console.warn('feeds', e); }
  // round 24: the sleep cut and the time skip (./sleep), the close-ups on the hands' work (./cine/actcine.ts)
  import('./sleep').then((m) => m.installSleep(g)).catch((e) => console.warn('sleep', e));
  import('./cine/actcine').then((m) => m.installActionCine(g)).catch((e) => console.warn('action cine', e));

  // ---- the world: mission state, then every change ever made (op log)
  const mstate = w?.missions ?? s?.missions;
  if (mstate) missions.load(mstate);
  if (o.directives === false) missions.enabled = false;
  const log = w?.log ?? s?.log;
  if (log?.length) replayOps(log);
  if (s) restoreAfterLoad(s);
  if (w) for (const [zk, f] of Object.entries(w.fires || {})) g.getZone(zk).meta.fires = f;
  if (w?.vehicles) { for (const v of w.vehicles) g.getZone(v.zone); (g as any).vehicles?.load?.(w.vehicles); }

  // ---- input routing
  ui.onWorldClick = (t, b) => {
    if (p.body.dead) return;
    if (items.placing && items.placementClick(b)) return;
    if (g.build?.click?.(t, b)) return;
    // the right button (tap = primary verb, hold = grab) and a tool on the left button are G.grab's (src/interact/grab.ts)
    void t;
  };
  ui.onInteractKey = () => {
    if (p.inVehicle) return;
    if (ui.hover && ui.hover.kind !== 'tile') { interact.defaultAction(p, ui.hover); return; }
    const objs = interact.objectsNear(p, 1.6);
    if (objs.length) { interact.defaultAction(p, { kind: 'object', obj: objs[0], point: p.pos }); return; }
  };
  // round 21: a clone banked in the lab's vat takes the death instead (the revive, src/game/clone)
  import('./clone/clone').then((m) => m.installClone(g, p)).catch((e) => console.warn('clone', e));
  // round 40: the body it leaves, and the world kept for the next unit (src/game/body); before the report is made
  try { installBody(g, p); } catch (e) { console.warn('body', e); }
  // the local survivor's death: the observation-room cinematic, the incident report, research points (src/ui/death)
  import('../ui/death').then((m) => m.installDeath(g, p)).catch((e) => {
    console.warn('death cinematic', e);
    bus.on('death', (pl: Player) => {
      if (pl !== p) return;
      const days = Math.floor(g.clock.hours / 24), hrs = Math.floor(g.clock.hours % 24);
      setTimeout(() => ui.centerMessage(`YOU HAVE BEEN DELETED<br><span style="font-size:20px;letter-spacing:2px;color:#a89a72">${escape(p.name)} survived ${days} days, ${hrs} hours</span>`, { label: 'Back to the title', action: () => location.reload() }), 1500);
    });
  });

  // ---- the Meridian file: the codex, sample banking, the requisitioned tools and the milestones' kit (src/game/metaRun.ts)
  try {
    startMetaRun(g, p, {
      fresh: !own, reentry: !!s && !own,
      give: (k) => { if (hasItemDef(k)) p.inv.add(newItem(k)); },
    });
  } catch (e) { console.warn('meridian run', e); }

  gateRunStart();
  // ---- where we start
  if (w) {
    // a host still in the opening intro: friends wake in the Lobby spawn room instead
    const lobbySpawn = () => (g.getZone('lobby').meta.spawn as [number, number]) || [10, 10];
    const wz = w.zone === INTRO_ZONE ? 'lobby' : w.zone, wsp = w.zone === INTRO_ZONE ? lobbySpawn() : w.spawn;
    const z = g.getZone(wz);
    const [x, y] = g.nearestWalkable(z, wsp[0], wsp[1]);
    g.placePlayer(p, wz, x, y, 0);
    for (const q of w.players) {
      if (q.id === id || g.players.has(q.id)) continue;
      const rp = new Player(q.id, q.name, q.app, false);
      if (q.state) { rp.x = q.state.x; rp.z = q.state.z; rp.zoneKey = q.state.zone; rp.remote = { tx: q.state.x, tz: q.state.z, tf: q.state.f, t: 0, state: q.state }; }
      g.addPlayer(rp);
    }
  } else if (s && !own) {
    const at = wakeSpot(), z = g.getZone(at.z);
    const [x, y] = g.nearestWalkable(z, at.x, at.y);
    g.placePlayer(p, at.z, x, y, 0);
    clearWake(at.z, x, y);
    skipIntake(p);
  } else if (s && s.player.zoneKey !== INTRO_ZONE) {
    const z = g.getZone(s.player.zoneKey);
    const [x, y] = g.nearestWalkable(z, Math.floor(s.player.x), Math.floor(s.player.z));
    g.placePlayer(p, s.player.zoneKey, x, y, s.player.facing);
  } else {
    const z = g.getZone('lobby');
    const sp = (z.meta.spawn as [number, number]) || z.randomFloor(new Rng(3)) || [10, 10];
    // a brand-new contract world opens with the prisoner intake (src/game/intro.ts); free survival
    // (no contract, no band, no Voss) starts straight in the Lobby unless ?intro forces it
    const forced = new URLSearchParams(location.search).get('intro');
    // round 34: the gate room tuned the exit door to a fully researched level (src/game/gate.ts): the unit is set
    // down there, banded, instead of the lobby (never over a forced intro, never for a crew's client)
    const gz = o.mode !== 'client' && (forced === null || forced === '0') ? gateStartZone() : null;
    if (gz) {
      const tz = g.getZone(gz);
      const tsp = (tz.meta.spawn as [number, number]) || tz.randomFloor(new Rng(7)) || [10, 10];
      const [tx, ty] = g.nearestWalkable(tz, tsp[0], tsp[1]);
      g.placePlayer(p, gz, tx, ty, 0); skipIntake(p);
    } else if (!s && introWanted(o.mode) && (missions.enabled || (forced !== null && forced !== '0'))) startIntro(g, p, sp);
    else { g.placePlayer(p, 'lobby', sp[0], sp[1], 0); skipIntake(p); }
  }
  // joining a crew, or a world from before the contract: the band is already on
  if (w || (own && !missions.flags.has('contract:intake'))) skipIntake(p);
  (window as any).__game = g;
  if (import.meta.env.DEV) (window as any).__dev = { newItem, op };
  document.getElementById('boot')?.classList.add('gone');
  g.sessionStart = performance.now();
  g.start();
  return g;
}

function escape(s: string) { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]); }
