// Title screen: THE MONITOR ROOM (monitor/monitorRoom.ts), a dim Meridian
// observation booth whose bank of CRTs shows three live feeds, the three parts
// of the lab: the CODEX ARCHIVE (rooms/archive.ts: five cabinets of files, the
// projection table and its holograms), the CONTROL ROOM (rooms/research.ts:
// the main computer with the research tree, research/tree.ts; the sample
// fridge, the benches and their first-person mini-games, the requisition) and
// UNIT ROOM 4 (the SubjectRoom of room3d.ts, rooms/subject.ts: the unit in the
// chair; tap a part of the unit and the lights come on for the creator).
// The menu is plain floating words in the game's font (Alagard, ink outline)
// over the dark side of the booth; the feed tubes are hot, and so are the
// switches, the microphone, the mug, the lamp, the phone, the chair and the window.
// Click a feed (or its DOM twin, or press 1-3) and the camera dives into the
// tube; a CRT cut drops you into that room, where you can look around and
// poke things; Q / E (or the arrows in the HUD) change channel, Esc goes back
// to the monitors. NEW UNIT goes to the unit room and the lights come on
// for the creator (intake.ts). SETTINGS sits beside a real 3D steel gear
// (gears3d.ts); CONTROLS, ABOUT, CO-OP and the CASE FILES open on a green
// phosphor terminal (terminal.ts).
import { Game } from '../../game/game';
import { randomAppearance } from '../../entities/humanRig';
import { randomLooks } from '../../entities/humanLooks';
import { AudioEngine } from '../../audio/audio';
import { listSaves, deleteSave, SaveMeta } from '../../game/save';
import { setLaunch } from '../../game/launch';
import { loadout as talentLoadout } from '../../game/talentFile';
import { talentTraits } from '../../survival/talents';
import { defaultServerUrl } from '../../net/net';
import { intakeForm, unitOutfit } from './intake';
import { h, esc, optionsPanel, controlsPanel, applyGfx, confirmDialog, FocusNav, sfx, type OptionsApi } from './common';
import { SubjectRoom } from './room3d';
import { installRetroKit } from './retroKit';
import { ambience } from './sfx';
import { plateBtn } from './btnKit';
import { terminal, crtAct, type Terminal } from './terminal';
import './float.css';
import { gearButton, gearCluster, type GearButton, type GearCluster } from './gears3d';
import '../../world/zones';
import '../../game/worldOps';
import './noir.css';
import { facetMats } from './scene/pixtex';
import { bitReady } from '../../gfx/bitfont';
import { MenuStage, type Hot } from './monitor/stage';
import { MonitorRoom, FEEDS, type FeedKey } from './monitor/monitorRoom';
import { CrtFx } from './monitor/crtfx';
import { setRoomAudio, gameSound } from './monitor/props';
import { ResearchLab } from './rooms/research';
import { CodexArchive } from './rooms/archive';
import type { GateRoom } from './rooms/gateRoom';
import type { ApiaryRoom } from './rooms/apiary';
import { openTree, treeOpen, closeTree } from './research/tree';
import { SubjectView } from './rooms/subject';
import { registerMenuRoom, setActiveMenuRoom, type MenuRoomId } from './menuRooms';
import { installLabProps } from './props/labProps';
import { installDecoAndGuide, onBuildMode } from './deco';
import { pixIconEl, type PixKind } from './deco/pixIcons';
import { runTour, runLabIntro, labIntroWanted, tourSeen, tourRunning, type TourHost, type IntroHost } from './guide/tour';
import { currentGuide } from './guide/guide';
import { flag } from './deco/store';
import { isLoading } from '../loading';
import { built, onLab } from './lab/stations';
import { creditsPanel } from './credits';
import { isDesktop, desktopQuit } from '../../platform/desktop';
import { fundTag } from './lab/fund';
import { openCodex, openEntry, openFridge, openReq, openFile, panelOpen, closePanel, type PanelHost } from './research/panel';
import * as THREE from 'three';
import { mxOk } from '../machine/core';
import { mxFrame, mxSkinKey, panelSpec, type MxFrame } from '../machine/kit';
import { mxIconAnim, mxMount, type MxDecor, type IconKind } from '../machine/decor';
import { iconKey } from './iconKey';
import { HubUpgrades } from './lab/upgrades';
import { DeliveryDock } from './lab/dock';
import { pixSprite } from '../floatIcon';
import { LabDoors } from './lab/doors';
import { FrontEnd } from './front/front';
import type { Reel } from '../../game/opening/reel';
import { FAC, facDef, facOpen, onFac, openRooms, pendingReveal, markShown, nextSealed, type FacKey } from '../../game/labUnlocks';
import { deferInstall, releaseInstall } from '../bandos/install';
import { settle, pendingDebrief, debriefShown, active as activeContract, progress as contractProgress } from '../../game/contracts';
import { installQuestTracker, trackerTick } from '../questTracker';

// round 18: the keys' icons are detailed 2D pixel art (deco/pixIcons.ts), bigger, the hot frame lit under the pointer
const TITLE_ICON: Record<string, PixKind> = { continue: 'play', new: 'plug', free: 'reel', coop: 'radio', load: 'clipboard', controls: 'joystick', about: 'dossier' };
// round 21: the rooms' keys (labIcons.ts adds the lattice, the balance, the flask, the spool, the CRT and the cabinet)
const ACT_ICON: Record<string, IconKind> = {
  tree: 'lattice', contracts: 'compass', talent: 'scale', process: 'flask', req: 'ledger', press: 'credit', fab: 'spool', file: 'dossier',
  inhabitants: 'jar', items: 'wrench', places: 'map', anomalies: 'siren', research: 'clipboard', new: 'plug',
  dial: 'compass', lines: 'phone',
  hive: 'hive', honey: 'jar', bloom: 'sprout', feed: 'pail',
};
// round 22: the short names floating under the icons
const SHORT: Record<string, string> = {
  tree: 'Research', contracts: 'Contracts', talent: 'Talents', process: 'Samples', req: 'Requisition', press: 'Press', fab: 'Fab bay', file: 'File',
  inhabitants: 'Inhabitants', items: 'Items', places: 'Places', anomalies: 'Anomalies', research: 'Files', new: 'New unit',
  dial: 'Tuner', lines: 'Lines',
  hive: 'Hive', honey: 'Bench', bloom: 'Flowers', feed: 'Feed',
};

export function showTitle() {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const g = new Game(canvas);
  g.worldSeed = 1000 + Math.floor(Math.random() * 9000);
  applyGfx();
  installRetroKit();
  const audio = new AudioEngine();
  g.audio = audio;
  // the world itself never draws behind the title: the rooms are their own small scenes
  (g as any).holdFeed = () => {};
  (window as any).__game = g;
  setRoomAudio(audio);
  const t = new TitleRoom(g);
  t.show();
  // the loading screen stays up (and keeps moving) until the rooms are built and their shaders
  // compiled, so the title never comes up frozen; a cap in case something stalls
  const gone = () => document.getElementById('boot')?.classList.add('gone');
  Promise.race([t.ready, new Promise((r) => setTimeout(r, 15000))]).then(gone, gone);
  // round 29: the main menu (the reel behind the floating words) once the rooms are up; ?opening (the Options replay,
  // the tests) plays the opening film first and comes in to the lab after it; ?hub goes straight in
  void import('../../game/opening').then((O) => t.ready.then(async () => {
    if (O.openingForced()) { await t.runOpening(); t.arrive('new'); }
    else if (/[?&]hub\b/.test(location.search)) t.arrive('continue');
    else void t.showMenu();
  }));
}

/** one breath for the page: the next frame and a task after it (or a short timer when hidden) */
const breath = () => new Promise<void>((res) => { let d = false; const go = () => { if (!d) { d = true; res(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 80); });
/** a quiet moment after a frame (requestIdleCallback where there is one), for work that can wait */
const idleSlice = () => new Promise<void>((res) => {
  const ric = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  requestAnimationFrame(() => { if (ric) ric(() => res(), { timeout: 700 }); else setTimeout(res, 50); });
});

interface Item { key: string; label: string; sub: string; act: () => void; size?: 'lg' | 'md' | 'sm' }
type View = 'monitor' | FeedKey | 'gate' | 'apiary';
/** round 29: the hub's home: the control room (its sections: the room, the door wall) */
const HOME: View = 'research';
/** round 28: the full rooms and the facility room each one is (src/game/labUnlocks.ts) */
const FAC_OF_VIEW: Record<View, FacKey> = { subject: 'unit', research: 'lab', archive: 'archive', monitor: 'monitors', gate: 'gate', apiary: 'apiary' };
/** the facility rooms whose screen is a station in the lab (the lab's own word for it) */
const VIA_LAB: Partial<Record<FacKey, string>> = { samples: 'process', stores: 'req', fab: 'fab', talents: 'talent', press: 'press' };
type Acting = { actions: { key: string; label: string; run: () => void }[]; pointer(nx: number, ny: number): void };

/** the room's camera hooks */
type RoomCam = { shot?: (k: string, ms?: number) => void; setFraming?: (dx: number | null, dy?: number | null) => void };
const ORDER: FeedKey[] = ['archive', 'research', 'subject'];
/** the rooms Q / E run through, in the wing's order: only the open ones */
/** round 30: the hub's unit room shot stops this far into the push (../deco/deliver.ts SUBJECT_CAM frames for it) */
export const HUB_HOLD = 0.6;
const chans = (): View[] => (['subject', 'research', 'archive', 'monitor', 'gate', 'apiary'] as const).filter((v) => facOpen(FAC_OF_VIEW[v]));
const calderNow = (t: string) => { (window as unknown as { __deco?: { guide?: { now?: (t: string) => void } } }).__deco?.guide?.now?.(t); };

class TitleRoom {
  root = h('div', 'nx nx-title mr');
  stageHost = h('div', 'nx-stage mr-stage');
  subjHost = h('div', 'nx-stage mr-subj feed');
  menu = h('nav', 'tt3-menu');
  cap = h('div', 'tt3-cap kf');
  hotcap = h('div', 'mr-hotcap');
  feedNav = h('div', 'mr-feeds');
  // the Institute banner across the top of the booth (the UI kit, round 15c)
  // (round 27: no banner: no crest or wordmark on any menu screen)
  hud = h('div', 'mr-hud');
  foot = h('div', 'tt3-foot kf', '<span>arrows · enter · esc · 1 2 3 feeds</span><span>Observation · Meridian Institute of Liminality</span>');
  over = h('div', 'nx-over');
  room: SubjectRoom;
  stage: MenuStage;
  fx: CrtFx;
  monitor: MonitorRoom | null = null;
  /** round 29: the main menu (floating words over the reel) and the hub's door wall */
  front: FrontEnd;
  reel: Reel | null = null;
  doors: LabDoors | null = null;
  /** 'menu': the reel and the words; 'hub': the Institute's rooms */
  mode: 'menu' | 'hub' = 'menu';
  private goal: 'continue' | 'new' = 'continue';
  private wkeys = h('div', 'mr-wkeys');
  private wkeyMap = new Map<string, HTMLElement>();
  research: ResearchLab | null = null;
  archive: CodexArchive | null = null;
  /** round 34: the gate room (built the first time it is entered) */
  gate: GateRoom | null = null;
  private gateBuilding: Promise<GateRoom | null> | null = null;
  /** round 36: the apiary (built the first time it is entered) */
  apiary: ApiaryRoom | null = null;
  private apiaryBuilding: Promise<ApiaryRoom | null> | null = null;
  subject: SubjectView;
  view: View = HOME;
  saves: SaveMeta[] = [];
  nav: FocusNav | null = null;
  overNav: FocusNav | null = null;
  private btns = new Map<string, HTMLButtonElement | GearButton>();
  private feedBtns = new Map<FeedKey, HTMLButtonElement>();
  private gear: GearButton | null = null;
  private cluster: GearCluster | null = null;
  private lastKey = 'new';
  private live = false;
  private moving = false;
  private app = { ...randomAppearance(Math.random), ...randomLooks(Math.random, Math.random() < 0.5) };
  private g: Game;
  private term: Terminal | null = null;
  private hotT = 0;
  private hudCam: HTMLElement | null = null;
  private tcT = 0;

  constructor(g: Game) {
    this.g = g;
    // (round 16: the title is only its menu: no key line or footer under it)
    this.root.append(this.stageHost, this.subjHost, this.menu, this.feedNav, this.hud, this.hotcap, this.over);
    document.body.append(this.root);
    // what the decorator hides while building / shopping
    for (const e of [this.menu, this.feedNav, this.hud, this.hotcap, this.foot]) e.setAttribute('data-deco-hide', '');
    this.fx = new CrtFx(this.root);
    // the subject room first (its frame runs before the stage's each animation frame: the feed copy relies on it)
    this.room = new SubjectRoom(this.subjHost);
    this.room.setAppearance(this.app);
    this.room.setOutfit(unitOutfit(this.app));
    this.subject = new SubjectView(this.room, this.subjHost);
    this.subjHost.addEventListener('pointerup', (e) => this.subjectTap(e));
    this.subjHost.addEventListener('pointermove', (e) => {
      if (this.view !== 'subject' || this.moving || this.root.classList.contains('lit') || this.subject.face) return;
      const h = this.room.pokeAt(e.clientX, e.clientY);
      if (h) this.showHotcap(h.label, h.sub, e.clientX, e.clientY); else this.hotcap.classList.remove('on');
    });
    this.stage = new MenuStage(this.stageHost);
    this.stage.onTick = (dt) => this.tick(dt);
    this.stage.onHot = (hh, x, y) => this.hotCaption(hh, x, y);
    this.stage.onPointer = (x, y) => this.pointer(x, y);
    // a tap on nothing while the research lattice is up steps back out of it
    this.stage.onMiss = () => { if (treeOpen()) (this.research?.lattice as { back?: () => void } | undefined)?.back?.(); else if (this.view === 'research') { if (!this.research?.talent.miss()) this.research?.unfocus(); } };
    this.root.dataset.view = HOME;
    this.root.classList.add('reel');
    this.front = new FrontEnd(this.root);
    listSaves().then((s) => { this.saves = s; this.build(); }).catch(() => this.build());
    this.build();
    window.addEventListener('keydown', this.onKey, true);
    bitReady().then(() => this.buildRooms()).catch(() => this.buildRooms());
    if (import.meta.env.DEV) (window as any).__title = this;
  }

  /** the three stage rooms (after the pixel font is ready: their labels are drawn with it) */
  /** resolves once the rooms are built and warmed (showTitle holds the loading screen until then) */
  private readyRes: () => void = () => {};
  readonly ready = new Promise<void>((r) => { this.readyRes = r; });
  private building = false;
  private async buildRooms() {
    if (this.monitor || this.building) return;
    this.building = true;
    let lab0: ResearchLab | null = null, arc0: CodexArchive | null = null;
    try {
      // round 22 (load time): only the monitor room is built and compiled behind the loading screen; the title
      // comes up on it, and the control room and the archive follow one idle slice at a time (their tubes show
      // snow until their feeds are live). A dive into one before it is up waits for it (go()).
      const mats = facetMats(this.stage.low);
      // round 29: the hub is the control room (eye-level, its sections); the booth and the archive come after it
      lab0 = new ResearchLab(mats); await breath();
      this.research = lab0;
      this.stage.add(lab0); this.stage.show(HOME);
      this.hookHub(lab0, mats);
      this.buildHud();
      await this.stage.warm(breath);
      await breath();
      this.readyRes();
      // (not while the loading screen is still playing out: it gets every frame until it is gone)
      for (let k = 0; k < 200 && isLoading(); k++) await new Promise((r) => setTimeout(r, 100));
      await idleSlice();
      const mon0 = new MonitorRoom(mats); await idleSlice();
      arc0 = new CodexArchive(mats); await idleSlice();
      this.buildRoomsNow(mon0, lab0, arc0);
      // shaders: the rooms off screen are compiled (one per idle slice) before their feeds first draw them
      await this.stage.warm(idleSlice);
      this.liveFeeds();
    } catch (e) { console.warn('title rooms', e); }
    this.building = false;
    this.readyRes();
    this.labRes();
    // round 32: back from the field with a contract done: the lab pays on the tray, then the rooms it opened play in
    void this.debrief().then((shown) => { if (!shown) void this.playReveals(); });
  }
  /** the booth's tubes carry a feed only for rooms that are open (a sealed room's tube is snow) */
  private liveFeeds() {
    const mon = this.monitor;
    if (!mon) return;
    if (facOpen('archive')) mon.setFeedTexture('archive', this.stage.feed('archive', 160, 120, 8), true);
    mon.setFeedTexture('research', this.stage.feed('research', 160, 120, 10), true);
  }
  // ================================================================== round 29: the hub (the control room's sections)
  private hookHub(lab: ResearchLab, mats: ReturnType<typeof facetMats>) {
    // the door wall: the airlock out and the sealed bulkhead (lab/doors.ts)
    const doors = new LabDoors(mats, 2.45, -3.0, !!nextSealed());
    this.doors = doors;
    lab.mountDoors(doors.group, doors.hots);
    if (!nextSealed()) doors.setSealed(false);
    doors.onExit = () => void this.goOut();
    // the sealed door: Dr. Calder says what opens the next room (a quest, or the lattice)
    doors.onSealed = () => {
      if (doors.busy || this.moving) return;
      const n = nextSealed(), c = activeContract();
      sfx('error', 0.35); gameSound('metal_clank', 0.4);
      if (n?.quest) calderNow(c ? `Sealed. Close ${c.title} and I can get it opened.` : 'Sealed. Take a contract and close it, and I can get it opened.');
      else if (n?.node) calderNow('Sealed. That one opens from the facility deck on the lattice. It costs stores.');
      else calderNow('Sealed. Not yet.');
    };
    this.wkeys.dataset.decoHide = '';
    onFac(() => { void this.playReveals(); if (this.view === 'monitor') this.buildFeedButtons(); });
    // keep trying while something is in the way (a panel, the lattice, the creator, the menu)
    setInterval(() => { if (pendingDebrief() || contractProgress().achieved) void this.debrief(); else if (pendingReveal().length) void this.playReveals(); }, 2000);
    installQuestTracker();
    setInterval(() => { try { trackerTick(); } catch { /* not up yet */ } }, 250);
  }
  /** a facility room's key: its full room, its station in the lab, or a look at the door it opened behind */
  private async enterFac(k: FacKey) {
    if (this.moving || this.revealing) return;
    const full = (Object.keys(FAC_OF_VIEW) as View[]).find((v) => FAC_OF_VIEW[v] === k);
    if (full) { await this.go(full); return; }
    sfx('click', 0.6);
    const act = VIA_LAB[k];
    if (act === 'press') { void import('../../game/economy/terminal').then((m) => m.openPressTerminal({ from: 'lab' })); return; }
    if (this.view !== HOME) await this.go(HOME);
    if (act) { this.section('room'); this.research?.actions.find((a) => a.key === act)?.run(); return; }
    this.section(k === 'dock' && this.dock ? 'dock' : 'door');
  }
  /** the control room's sections: the camera turns between the room and the door wall */
  section(k: 'room' | 'door' | 'sealed' | 'dock') {
    const lab = this.research;
    if (!lab || this.view !== HOME) return;
    if (lab.sectionNow === k) return;
    sfx('servo', 0.4);
    lab.section(k);
    this.buildHud();
  }
  /** the airlock: the wheel turns, the door rises, and the run starts (the menu's choice: the last unit, or a new one) */
  private async goOut() {
    const d = this.doors;
    if (!d || d.busy || this.moving || this.busy) return;
    if (this.view !== HOME) await this.go(HOME);
    this.section('door');
    sfx('confirm');
    await d.openExit();
    const last = this.saves[0];
    if (last && this.goal === 'continue') { this.play(last); return; }
    setTimeout(() => d.closeExit(), 2500);
    await this.newGame(true);
  }
  /** rooms opened since the hub last looked: each one is played in at the sealed door (the boards, the lights, her line) */
  private revealing = false;
  // ================================================================== round 32: the debrief (lab/debrief.ts)
  private debriefing = false;
  /** a field contract done: the lab pays it (src/game/contracts.ts settle) and the tray on the dissection table shows
   *  the pay; the rooms it opened play in after. Resolves true when a tray was shown */
  async debrief(): Promise<boolean> {
    const lab = this.research;
    if (this.debriefing || this.revealing || !lab || !this.live || this.mode !== 'hub') return false;
    this.debriefing = true;
    let staged = false, shown = false;
    // (a rare node in the pay uploads after the tray, not over it: ui/bandos/install.ts)
    deferInstall(180000);
    try {
      const pay = settle();
      if (!pay) return false;
      // (after the way in, and never over a panel, the lattice, the tour or a bench)
      const busy = () => isLoading() || this.moving || tourRunning() || panelOpen() || treeOpen() || this.over.classList.contains('on') || ['lit', 'playing', 'benching', 'paneled'].some((c) => this.root.classList.contains(c)) || !!lab.bench || lab.talent.active || lab.sectionNow === 'inward' || !!document.querySelector('.ptm, .ps2');
      for (let k = 0; k < 600 && busy(); k++) await new Promise((r) => setTimeout(r, 200));
      if (busy()) return false;
      if (this.view !== HOME) await this.go(HOME);
      staged = true;
      this.root.classList.add('revealing');
      this.hud.hidden = true;
      await lab.playDebrief(pay, (line) => calderNow(line));
      debriefShown();
      shown = true;
    } catch (e) { console.warn('hub debrief', e); }
    finally {
      this.debriefing = false;
      releaseInstall();
      if (staged) { this.root.classList.remove('revealing'); this.hud.hidden = false; this.buildHud(); }
      // the rooms the contract opened play in now
      if (shown) setTimeout(() => void this.playReveals(), 300);
    }
    return shown;
  }
  private async playReveals() {
    const d = this.doors;
    if (this.revealing || this.debriefing || pendingDebrief() || !d || !this.live || this.mode !== 'hub') return;
    const pend = pendingReveal();
    if (!pend.length) return;
    if (isLoading() || this.moving || tourRunning() || panelOpen() || treeOpen() || this.over.classList.contains('on') || ['lit', 'playing', 'benching', 'paneled'].some((c) => this.root.classList.contains(c)) || this.research?.bench || this.research?.talent.active || document.querySelector('.ptm, .ps2')) return;
    this.revealing = true;
    try {
      if (this.view !== HOME) await this.go(HOME);
      this.root.classList.add('revealing');
      this.hud.hidden = true;
      this.research?.section('sealed');
      for (const k of pend) {
        const more = !!FAC.find((f) => !facOpen(f.key));
        await d.reveal(facDef(k).line, (line) => calderNow(line), more);
        markShown(k);
      }
      // back to the room: the new rooms' keys drop in
      this.research?.section('room');
      this.revealing = false; this.root.classList.remove('revealing');
      this.hud.hidden = false;
      this.buildHud(pend[pend.length - 1]);
    } catch (e) { console.warn('hub reveal', e); }
    finally { if (this.revealing) { this.revealing = false; this.root.classList.remove('revealing'); this.hud.hidden = false; this.buildHud(); } }
  }

  // ================================================================== round 29: the menu and the way in
  /** the main menu: the reel behind the floating words */
  private menuItems() {
    const last = this.saves[0];
    const items: { key: string; label: string; act: () => void }[] = [];
    if (last) items.push({ key: 'continue', label: 'Continue', act: () => void this.enterHub('continue') });
    items.push({ key: 'new', label: 'New Game', act: () => void this.newFromMenu() });
    if (this.saves.length > 1) items.push({ key: 'load', label: 'Load', act: () => this.loads() });
    items.push({ key: 'coop', label: 'Co-op', act: () => this.coop() });
    items.push({ key: 'options', label: 'Options', act: () => this.options() });
    items.push({ key: 'quit', label: 'Quit', act: () => { if (isDesktop()) desktopQuit(); else this.front.powerDown(() => this.front.show(true)); } });
    this.front.setItems(items);
  }
  async showMenu(quick = false) {
    this.mode = 'menu';
    this.root.classList.add('reel');
    this.stage.paused = true; this.room.paused = true;
    this.hud.hidden = true;
    if (!this.reel) {
      const { Reel } = await import('../../game/opening/reel');
      if (this.mode !== 'menu') return;
      this.reel = new Reel();
    } else this.reel.pause(false);
    this.menuItems();
    this.front.show(quick);
  }
  /** the way in: the reel pushes forward into black, and the camera comes in through the airlock into the lab */
  async enterHub(goal: 'continue' | 'new' = 'continue') {
    if (this.mode === 'hub' || this.moving) return;
    this.goal = goal;
    this.moving = true;
    try {
      await this.front.leave();
      await this.reel?.push();
    } finally { this.moving = false; }
    // black held over the swap (the reel off, the lab's first frames in), let go as the camera comes through the airlock
    const veil = document.createElement('div');
    veil.style.cssText = 'position:fixed;inset:0;background:#000;z-index:60;pointer-events:none;transition:opacity .9s ease';
    document.body.append(veil);
    this.reel?.pause(true);
    try { await this.arrive(goal); } finally {
      const raf = () => new Promise((r) => requestAnimationFrame(r));
      await raf(); await raf(); await raf();
      veil.style.opacity = '0';
      setTimeout(() => veil.remove(), 1000);
    }
  }
  /** in: the hub up on the control room, the camera coming in from the airlock to the room */
  async arrive(goal: 'continue' | 'new') {
    await this.labReady;
    this.goal = goal;
    this.mode = 'hub';
    this.front.hide();
    this.reel?.pause(true);
    this.root.classList.remove('reel');
    this.hud.hidden = false;
    this.enter(HOME);
    this.research?.section('room');
    this.research?.arriveIn();
    void this.doors?.admit();
    sfx('hum', 0.5);
    this.buildHud();
    void this.debrief().then((shown) => { if (!shown) void this.playReveals(); });
  }
  /** New Game: the opening (the first time), then in */
  private async newFromMenu() {
    const O = await import('../../game/opening');
    if (O.openingWanted()) {
      await this.front.leave();
      this.reel?.pause(true);
      await this.runOpening();
      await this.arrive('new');
      return;
    }
    await this.enterHub('new');
  }
  /** back out of the hub to the menu */
  private async toMenu() {
    if (this.mode === 'menu' || this.moving || this.revealing) return;
    this.moving = true;
    try {
      sfx('back');
      await this.fx.play('off', 380);
      closePanel(true);
      await this.showMenu(true);
    } finally { this.moving = false; }
  }
  /** the control room and the archive are built (they come after the title is up) */
  private labRes: () => void = () => {};
  readonly labReady = new Promise<void>((r) => { this.labRes = r; });
  /** round 27: the facility upgrades standing in the rooms (lab/upgrades.ts) and the delivery dock (lab/dock.ts) */
  private hub: HubUpgrades[] = [];
  dock: DeliveryDock | null = null;
  /** round 29: the delivery dock (once it is open) stands in the lab by the door wall; a press on it turns the camera to it */
  private mountDock() {
    const lab = this.research;
    if (this.dock || !lab || !facOpen('dock')) return;
    this.dock = new DeliveryDock(facetMats(this.stage.low), lab.hots, { x: -2.05, z: -0.2, ry: -Math.PI / 2 }); // by the left wall's benches, in the room's shot
    lab.scene.add(this.dock.group);
    this.dock.onPress = () => { if (this.view === HOME) this.section('door'); };
  }
  private buildRoomsNow(mon: MonitorRoom, lab: ResearchLab, arc: CodexArchive) {
    this.monitor = mon; this.research = lab; this.archive = arc;
    this.stage.add(mon); this.stage.add(lab); this.stage.add(arc);
    try {
      const mats = facetMats(this.stage.low);
      this.hub = [
        new HubUpgrades({ room: 'research', floor: { x0: -3.5, x1: 3.5, z0: -2.9, z1: 3.2 }, ceil: 3.05, troughs: [[-1.6, -1.2], [1.2, -1.9]] }, lab.scene, mats),
        new HubUpgrades({ room: 'archive', floor: { x0: -3.8, x1: 3.8, z0: -3.5, z1: 3.3 }, ceil: 3.5, troughs: [[-2.2, -0.6], [2.2, -0.6]] }, arc.scene, mats),
        new HubUpgrades({ room: 'monitor', floor: { x0: -2.6, x1: 2.6, z0: -2.0, z1: 2.7 }, ceil: 2.75, troughs: [[-1.4, -0.4], [1.4, -0.4]] }, mon.scene, mats),
        new HubUpgrades({ room: 'subject', floor: { x0: -3.3, x1: 3.3, z0: -2.3, z1: 4.0 }, ceil: 3.6, troughs: [[-1.5, -1.2], [1.5, -1.2]] }, this.room.scene, mats),
      ];
      // round 28: the delivery dock stands in the wing's dock room (once it is open)
      this.mountDock();
    } catch (e) { console.warn('hub upgrades', e); }
    this.stage.show(this.view === 'subject' ? 'wing' : this.view);
    mon.setFeedTexture('subject', this.subject.tex, false);
    mon.onFeed = (k) => { void this.go(k); };
    // round 19: the lab from zero (src/ui/menus/lab): a build site in the control room funds its station
    const calder = (t: string) => { (window as unknown as { __deco?: { guide?: { now?: (t: string) => void } } }).__deco?.guide?.now?.(t); };
    // a station built (or its build site back) changes the room's words
    onLab(() => { if (this.view === 'research') this.buildHud(); });
    lab.onSite = (k, at) => {
      if (this.view !== 'research') return;
      fundTag(k, () => this.stage.project(at), () => { lab.playBuild(k); this.buildHud(); }, calder);
    };
    // the lab's paperwork (research/panel.ts): the codex, an entry, the fridge, the requisition, the Meridian file
    const ph: PanelHost = { root: this.root, onChange: () => lab.refresh(), onClose: () => lab.unfocus(), onProcess: (smp) => { if (this.view === 'research') void lab.process(smp); } };
    lab.onPanel = (w, key) => {
      if (this.view !== 'research' || lab.bench) return;
      sfx('open', 0.6);
      if (w === 'tree') { this.root.classList.add('benching'); this.hud.hidden = true; openTree({ branch: key, onClose: () => { lab.unfocus(); this.root.classList.remove('benching'); this.hud.hidden = false; this.buildHud(); } }); return; }
      if (w === 'codex') openCodex(ph); else if (w === 'entry' && key) openEntry(ph, key); else if (w === 'fridge') openFridge(ph); else if (w === 'req') openReq(ph); else openFile(ph);
    };
    // the archive: its floating words ride the root; it borrows the stage's projection and pointer
    this.root.append(arc.layer);
    arc.project = (p) => this.stage.project(p);
    arc.onFocus = (on) => { this.root.classList.toggle('benching', on); this.hud.hidden = on; this.hotcap.classList.remove('on'); if (!on) this.buildHud(); };
    const cv = this.stage.canvas;
    cv.addEventListener('pointerdown', (e) => { if (this.view === 'archive') arc.drag('down', e.clientX, e.clientY); });
    window.addEventListener('pointermove', (e) => { if (this.view === 'archive') arc.drag('move', e.clientX, e.clientY); });
    window.addEventListener('pointerup', (e) => { if (this.view === 'archive') arc.drag('up', e.clientX, e.clientY); });
    this.stageHost.addEventListener('wheel', (e) => { if (this.view === 'archive' && arc.state === 'holo') { e.preventDefault(); arc.wheel(e.deltaY); } }, { passive: false });
    lab.rayAt = (x, y) => this.stage.rayAt(x, y);
    // the talent bench by the door (rooms/talentBench.ts): its floating tags ride the stage's projection
    lab.talent.project = (p) => this.stage.project(p);
    lab.talent.onFocus = (on) => { this.root.classList.toggle('benching', on); this.hud.hidden = on; this.hotcap.classList.remove('on'); if (!on) this.buildHud(); };
    lab.onBench = (on) => { this.root.classList.toggle('benching', on); this.hud.hidden = on; this.hotcap.classList.remove('on'); if (!on) this.buildHud(); };
    const reg = (id: MenuRoomId, r: { scene: THREE.Scene; cam: THREE.Camera; deco: THREE.Group; floor: any; surfaces: any; guideSpot: any }) =>
      registerMenuRoom({ id, scene: r.scene, camera: r.cam, deco: r.deco, floor: r.floor, surfaces: r.surfaces, guideSpot: r.guideSpot, host: this.stageHost, pick: (x, y) => this.pickFloor(x, y, r.floor.y, r.surfaces) });
    installLabProps();
    reg('monitor', mon); reg('research', lab); reg('archive', arc);
    setActiveMenuRoom(this.view);
    this.buildFeedButtons();
    // the decorator (blueprint mode, collectibles) and the researcher guide; build mode gets a shot of the floor
    // round 18: the corner keys jump straight to the codex, the lattice and the guided tour
    installDecoAndGuide({
      root: this.root,
      jump: {
        codex: () => void this.go('archive'),
        tree: async () => { await this.go('research'); if (this.view === 'research' && !treeOpen()) (lab as unknown as { focus(k: string, cb?: () => void): void }).focus('codex', () => lab.onPanel?.('tree')); },
        tour: () => void this.startTour(),
      },
    });
    // the first visit: Dr. Calder shows the unit round once the booth is up
    const first = setInterval(() => {
      // (round 22: a browser that has not had the lab introduction gets it on its first New unit instead)
      if (tourSeen() || labIntroWanted()) { clearInterval(first); return; }
      if (this.live && this.mode === 'hub' && this.view === HOME && !this.revealing && this.tourReady()) { clearInterval(first); void this.startTour(); }
    }, 1500);
    onBuildMode((id) => { mon.setBuild(id === 'monitor'); lab.setBuild(id === 'research'); arc.setBuild(id === 'archive'); });
  }
  // ================================================================== the guided tour (guide/tour.ts)
  private tourReady() { return !isLoading() && !this.moving && !this.root.classList.contains('lit') && !this.root.classList.contains('playing') && !this.over.classList.contains('on') && !panelOpen() && !treeOpen() && !this.research?.bench && !this.research?.talent.active; }
  /** what the guided tour and the lab introduction drive: the rooms, the camera poses, the stations */
  private tourHost(): TourHost {
    const box = new THREE.Box3(), c = new THREE.Vector3(), q = new THREE.Vector3(), boxes = new Map<string, THREE.Box3>();
    return {
      go: async (r) => {
        if (r === 'wing') { await this.go(HOME); this.research?.section('door'); } else await this.go(r);
        // the tube's warm-up (crtfx) runs past the cut: wait for the picture to settle before she speaks
        const fx = this.fx as unknown as { runs?: unknown[] };
        for (let k = 0; k < 40 && (fx.runs?.length ?? 0) > 0; k++) await new Promise((res) => setTimeout(res, 100));
      },
      aim: (r, pose) => { if (r === 'wing') { this.research?.section('door'); return; } if (r === 'research' && this.research) (this.research as unknown as { pose: string }).pose = pose; else if (r === 'monitor') this.monitor?.leanTo(null); else if (r === 'subject' && (pose === 'prisoner' || pose === 'title')) void this.room.shot(pose, pose === 'title' ? 2200 : 900); },
      spot: (r, key) => {
        // round 22: a monitor's tube (the lab introduction shows an unbuilt archive on its feed)
        if (r === 'monitor' && key.startsWith('feed:') && this.monitor && this.view === 'monitor') {
          const cs = this.monitor.feedCorners(key.slice(5) as FeedKey).map((p) => this.stage.project(p)).filter((p): p is { x: number; y: number } => !!p);
          if (cs.length < 4) return null;
          const xs = cs.map((p) => p.x), ys = cs.map((p) => p.y);
          return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, r: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.55 };
        }
        const room = r === 'research' || r === 'wing' ? this.research : r === 'archive' ? this.archive : null;
        const hot = (room as unknown as { hots?: { key: string; objs: THREE.Object3D[] }[] } | null)?.hots?.find((x) => x.key === key);
        if (!hot || this.view !== r) return null;
        // measured once per stop, before the station moves (a door swinging open must not drag the brackets off)
        const ck = r + ':' + key;
        const kept = boxes.get(ck);
        if (kept) box.copy(kept);
        else {
          box.makeEmpty();
          for (const o of hot.objs) if (!(o as THREE.InstancedMesh).isInstancedMesh) box.expandByObject(o);
          if (box.isEmpty()) return null;
          boxes.set(ck, box.clone());
        }
        box.getCenter(c);
        // a posed stop: the camera is looking at the station, so its middle is the look point
        const lab = this.research as unknown as { pose?: string; camL?: THREE.Vector3 } | null;
        if (r === 'research' && lab?.pose && lab.pose !== 'room' && lab.camL) c.copy(lab.camL);
        const m = this.stage.project(c);
        if (!m) return null;
        const mid = { x: m.x, y: m.y };
        const e = this.stage.project(q.copy(box.max));
        const f = this.stage.project(q.copy(box.min));
        const rad = e && f ? Math.hypot(e.x - f.x, e.y - f.y) / 2 : 60;
        const posed = r === 'research' && !!lab?.pose && lab.pose !== 'room';
        return { x: mid.x, y: mid.y, r: Math.min(150, Math.max(posed ? 110 : 64, rad * 0.6)) };
      },
      act: (r, what) => {
        // the station does its thing while she names it
        if (r === 'monitor' && what.startsWith('lean:')) { this.monitor?.leanTo(what.slice(5) as FeedKey); return; }
        const lab = this.research as unknown as { lattice?: { setBranch(i: number): void; bi?: number }; doorT?: number; hots?: { key: string; press(): void }[] } | null;
        if (r !== 'research' || !lab) return;
        if (what === 'lattice') lab.lattice?.setBranch(((lab.lattice as { bi?: number }).bi ?? 0) === 0 ? 1 : 0);
        else if (what === 'fridge') { lab.doorT = 1; sfx('creak', 0.5); }
        else if (what === 'bench') lab.hots?.find((q) => q.key === 'tb:scale')?.press();
      },
      ready: () => this.tourReady(),
    };
  }
  async startTour() {
    if (tourRunning()) return;
    // the room's own words step back while she talks (her line sits where they do)
    this.root.classList.add('touring'); document.body.classList.add('touring');
    await runTour(this.tourHost()).finally(() => { this.root.classList.remove('touring'); document.body.classList.remove('touring'); });
    if (this.view !== HOME) void this.go(HOME);
    this.research?.section('room');
  }
  /** round 22: THE LAB INTRODUCTION (guide/tour.ts runLabIntro): a new game's first unit wakes in unit room 4 and
   *  Dr. Calder walks the operator round the lab, room by room, before the first link. Resolves with the black lift. */
  private async labIntro(): Promise<() => void> {
    if (tourRunning()) return () => {};
    await this.labReady;
    if (this.view !== HOME && this.view !== 'subject') await this.go(HOME);
    const g = currentGuide();
    const met = flag('guide.met', false);
    const pt = new THREE.Vector3();
    const base = this.tourHost();
    const host: IntroHost = {
      ...base,
      talk: (on) => { if (g) g.voiceOver = on ? () => true : null; },
      point: (r, hot) => {
        if (!g) return;
        if (!hot || r === 'monitor') { g.pointAt = null; return; }
        const room = r === 'research' || r === 'wing' ? this.research : r === 'archive' ? this.archive : null;
        const hh = (room as unknown as { hots?: { key: string; objs: THREE.Object3D[] }[] } | null)?.hots?.find((x) => x.key === hot);
        const bx = new THREE.Box3();
        for (const o of hh?.objs ?? []) if (!(o as THREE.InstancedMesh).isInstancedMesh) bx.expandByObject(o);
        g.pointAt = bx.isEmpty() ? null : bx.getCenter(pt).clone();
      },
      introduced: () => g?.introduced(),
    };
    this.root.classList.add('touring'); document.body.classList.add('touring');
    this.menu.classList.remove('in');
    let lift: () => void = () => {};
    try { lift = await runLabIntro(host, { met }); } finally {
      this.root.classList.remove('touring'); document.body.classList.remove('touring');
      if (g) { g.voiceOver = null; g.pointAt = null; }
    }
    return lift;
  }
  /** a pointer ray onto the room's floor or the highest surface it crosses */
  private pickFloor(x: number, y: number, floorY: number, surfaces: { minX: number; maxX: number; minZ: number; maxZ: number; y: number }[] = []): THREE.Vector3 | null {
    const ray = this.stage.rayAt(x, y);
    if (!ray) return null;
    let best: THREE.Vector3 | null = null, bd = Infinity;
    for (const s of surfaces) {
      const p = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -s.y), new THREE.Vector3());
      if (p && p.x >= s.minX && p.x <= s.maxX && p.z >= s.minZ && p.z <= s.maxZ) { const d = p.distanceTo(ray.origin); if (d < bd) { bd = d; best = p; } }
    }
    if (best) return best;
    return ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -floorY), new THREE.Vector3());
  }

  private portrait() { return window.innerHeight > window.innerWidth * 1.05; }
  /** the room's keys: Esc back, Q / E channel; in the archive's projection ← → turn the pages */
  private navOpts() {
    return {
      onBack: () => this.onBack(), onTab: (d: -1 | 1) => this.channel(d),
      onArrow: (dx: number) => { const A = this.archive; if (this.view === 'archive' && A?.state === 'holo' && dx) { A.flip(dx); return true; } return false; },
    };
  }

  show() {
    this.live = true;
    this.root.classList.add('on');
    this.nav = new FocusNav(this.root, this.navOpts());
    this.focusKey(this.lastKey);
    ambience('room');
    this.menu.classList.add('in');
  }

  // ================================================================== the menu words
  private build() {
    const last = this.saves[0];
    const pt = this.portrait();
    const items: Item[] = [];
    if (last) items.push({ key: 'continue', label: 'Go out', sub: `back in as ${last.character} · day ${Math.floor(last.hours / 24) + 1}`, act: () => this.play(last), size: 'lg' });
    items.push({ key: 'new', label: 'New unit', sub: 'to unit room 4 · the link rig · pay the debt', act: () => this.newGame(true), size: 'lg' });
    items.push({ key: 'free', label: 'Release', sub: 'free survival · no contract · no band', act: () => this.newGame(false), size: pt ? 'md' : 'lg' });
    items.push({ key: 'coop', label: 'Co-op', sub: 'call another cell · host or dial in', act: () => this.coop(), size: pt ? 'sm' : 'md' });
    if (this.saves.length) items.push({ key: 'load', label: 'Case files', sub: `${this.saves.length} unit${this.saves.length === 1 ? '' : 's'} on file`, act: () => this.loads(), size: pt ? 'sm' : 'md' });
    items.push({ key: 'controls', label: 'Controls', sub: 'keys · touch · gamepad', act: () => this.controls(), size: pt ? 'sm' : 'md' });
    items.push({ key: 'about', label: 'About', sub: 'what this place is', act: () => this.about(), size: pt ? 'sm' : 'md' });
    // the desktop build: a clean way back to the desktop (everything is already saved)
    if (isDesktop()) items.push({ key: 'quit', label: 'Quit', sub: 'back to the desktop', act: () => desktopQuit(), size: pt ? 'sm' : 'md' });
    // a rebuild (the saves came in) keeps the console's housing and its little things: only the keys are replaced
    for (const c of [...this.menu.children]) if (!c.matches('.mxf-cv, .mxd, .tt-pro')) c.remove();
    this.menu.classList.add('ft-menu');
    if (!mxOk()) this.menu.append(this.cap);
    this.btns.clear();
    // round 21: the way in stays a worded key; the rest are square keys three to a row, each with its little
    // model turning on the cap and its name floating beside it only while hot
    let row: HTMLElement | null = null;
    const TITLE_3D: Record<string, IconKind> = { free: 'reel', coop: 'walkie', load: 'clipboard', controls: 'joystick', about: 'dossier', quit: 'door' };
    items.forEach((it, i) => {
      if (mxOk() && TITLE_3D[it.key]) {
        const k = iconKey(TITLE_3D[it.key], it.label, () => this.activate(it), { model: pt ? 40 : 46, sound: 'key', cls: 'ft-item tt-ik', aria: `${it.label} — ${it.sub}` });
        k.dataset.k = it.key;
        k.style.setProperty('--ft-i', String(i));
        k.addEventListener('focus', () => { this.lastKey = it.key; this.beacon?.alert(false); });
        if (!row || row.childElementCount >= 3) { row = h('div', 'tt-ikrow'); this.menu.append(row); }
        row.append(k);
        k.style.setProperty('--ik-push', (2 - (row.childElementCount - 1)) * ((pt ? 72 : 76) + 8) + 'px');
        this.btns.set(it.key, k);
        return;
      }
      const b = h('button', `ft-item ft-${it.size ?? 'md'}`, `<span class="ft-ptr" aria-hidden="true"></span><span class="ft-lab">${esc(it.label)}</span>`) as HTMLButtonElement;
      b.type = 'button';
      b.dataset.k = it.key;
      b.style.setProperty('--ft-i', String(i));
      b.setAttribute('aria-label', `${it.label} — ${it.sub}`);
      b.addEventListener('focus', () => { this.lastKey = it.key; if (!mxOk()) this.caption(it, b); });
      b.addEventListener('pointerenter', () => { if (document.activeElement !== b) { b.focus({ preventScroll: true }); sfx('tick', 0.4); } });
      b.addEventListener('click', () => this.activate(it));
      this.menu.append(b);
      this.btns.set(it.key, b);
      // round 16: the words are keys on the observation desk's console, each with its little model
      if (mxOk()) {
        // one size of key (the way in a little bigger), its own little 3D model that sways while the key is hot,
        // the cap sinks with a clunk and the lamp lights (src/ui/machine/kit.ts mxSkinKey)
        const go = it.key === 'new' || it.key === 'continue';
        b.classList.toggle('ft-lg', go); b.classList.toggle('ft-md', !go); b.classList.remove('ft-sm');
        b.style.width = (pt ? (go ? 244 : 228) : (go ? 276 : 248)) + 'px';
        b.style.height = (pt ? (go ? 48 : 44) : (go ? 54 : 48)) + 'px';
        const ic = pixIconEl(TITLE_ICON[it.key] ?? 'gear', pt ? 1.25 : 1.5, b);
        ic.classList.add('ft-pxi', 'mxi-cv');
        b.append(ic);
        mxSkinKey(b, { tone: go ? 'yellow' : 'olive', lamp: go ? 'green' : 'amber', sound: 'key', seed: 40 + i });
        if (go) b.classList.add('ink-d');
        b.addEventListener('focus', () => this.beacon?.alert(go));
      }
    });
    // round 22 (load time): a rebuild keeps the same gear (each new one is a WebGL context of its own: seconds on a slow GPU)
    let gb = this.gear;
    if (!gb) {
      const gi: Item = { key: 'options', label: 'Settings', sub: 'sound · picture · interface', act: () => this.options() };
      const g = gearButton('Settings', () => this.activate(gi), { aria: 'Settings — sound · picture · interface' });
      g.dataset.k = 'options';
      g.classList.add('tt4-gear');
      g.addEventListener('focus', () => { this.lastKey = 'options'; if (!mxOk()) this.caption(gi, g); });
      gb = g;
    }
    this.menu.append(gb);
    this.btns.set('options', gb);
    this.gear = gb;
    if (mxOk()) this.machine(pt);
    if (this.live) { this.menu.classList.add('in'); if (this.mode === 'menu') this.menuItems(); }
  }
  private beacon: MxDecor | null = null;
  private mxf: MxFrame | null = null;
  /** round 16: the menu as a console on the desk: an enamel housing, a beacon on its hood that turns while the
   * way in is lit, a spanner on a peg and the specimen jar beside it, watching the pointer */
  private machine(pt: boolean) {
    this.menu.classList.add('mx');
    if (this.mxf) return; // built once: a rebuild of the keys must not flash the housing
    // no nameplate (the keys say enough): lamps, a vent, the hazard foot, glands and cables
    this.mxf = mxFrame(this.menu, (w, hh) => panelSpec(w, hh, { seed: 71, lamps: ['green', 'amber', 'red'], glands: 2, hazard: true, top: 44, bot: 26, toggles: 2, knobs: 1 }), { pad: 16, grow: pt ? { l: 14, t: 48, r: 14, b: 28 } : { l: 20, t: 50, r: 22, b: 30 } });
    this.beacon = mxMount(this.menu, 'beacon', { right: pt ? 18 : 30, top: pt ? -84 : -92, z: 3 }, { col: 'amber', s: 1.3, alert: this.lastKey === 'new' || this.lastKey === 'continue' });
    // the prologue is the cassette on the console's hood: press it to play the first link again
    const tape = pixSprite('tape', 30);
    if (tape) {
      const pb = h('button', 'tt-pro') as HTMLButtonElement;
      pb.type = 'button';
      pb.setAttribute('aria-label', 'Prologue — the first link, again');
      pb.title = 'Prologue';
      pb.append(tape.cv);
      for (const ev of ['focus', 'pointerenter']) pb.addEventListener(ev, () => { tape.hot(true); if (ev === 'pointerenter') sfx('tick', 0.35); });
      for (const ev of ['blur', 'pointerleave']) pb.addEventListener(ev, () => tape.hot(false));
      pb.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (this.busy || this.room.busy || this.moving) return;
        sfx('key', 0.7);
        import('../../game/prologue').then((m) => m.replayPrologue()).catch((err) => console.warn('prologue', err));
      });
      pb.style.left = (pt ? 4 : 2) + 'px'; pb.style.top = (pt ? -44 : -46) + 'px';
      this.menu.append(pb);
    }
    if (!pt) {
      // (Specimen 07 sits on the booth's desk now: monitor/eyeJar.ts)
      mxMount(this.menu, 'gauge', { right: 10, bottom: 92, z: 3 }, { label: 'LINK' });
    }
  }
  private focusKey(k: string) { requestAnimationFrame(() => (this.btns.get(k) ?? this.feedBtns.get(k as FeedKey))?.focus({ preventScroll: true })); }
  private caption(it: { sub: string }, b: HTMLElement) {
    if (this.cap.parentElement !== this.menu) this.menu.append(this.cap);
    this.cap.innerHTML = `<small>${esc(it.sub)}</small>`;
    const cy = b.offsetHeight / 2;
    this.cap.style.top = this.portrait() ? '' : Math.round(b.offsetTop + cy) + 'px';
    this.cap.style.left = this.portrait() ? '' : Math.round(b.offsetLeft + b.offsetWidth + 34) + 'px';
    this.cap.classList.remove('in'); void this.cap.offsetWidth; this.cap.classList.add('in');
  }
  private busy = false;
  private activate(it: Item) {
    if (this.busy || this.room.busy || this.moving) return;
    this.busy = true;
    // (the machine's keys already clunked on the press: only the way in confirms)
    if (!mxOk() || it.key === 'new' || it.key === 'continue') sfx(it.key === 'new' || it.key === 'continue' ? 'confirm' : 'plate');
    setTimeout(() => { this.busy = false; it.act(); }, 260);
  }

  // ================================================================== the feeds' DOM twins
  private buildFeedButtons() {
    this.feedNav.innerHTML = '';
    FEEDS.forEach((f, i) => {
      if (!facOpen(FAC_OF_VIEW[f.key])) return;
      const b = h('button', 'mr-feed', `<i></i><i></i><i></i><i></i><span class="mr-feed-n">${i + 1}</span>`) as HTMLButtonElement;
      b.type = 'button';
      b.dataset.k = f.key;
      b.setAttribute('aria-label', `${f.label} — ${f.sub} (${i + 1})`);
      b.addEventListener('focus', () => { this.lastKey = f.key; this.monitor?.leanTo(f.key); this.stage.hoverKey('feed:' + f.key); this.feedCaption(f.key); });
      b.addEventListener('blur', () => { this.monitor?.leanTo(null); this.stage.hoverKey(null); this.hotcap.classList.remove('on'); });
      b.addEventListener('pointerenter', () => { if (document.activeElement !== b) b.focus({ preventScroll: true }); });
      b.addEventListener('click', () => { void this.go(f.key); });
      this.feedNav.append(b);
      this.feedBtns.set(f.key, b);
    });
  }
  /** keep the twins over the tubes (the camera drifts) */
  private placeFeedButtons() {
    const mon = this.monitor;
    if (!mon || this.view !== 'monitor') return;
    const r = this.root.getBoundingClientRect();
    for (const f of FEEDS) {
      const b = this.feedBtns.get(f.key);
      if (!b || !b.isConnected) continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const c of mon.feedCorners(f.key)) { const p = this.stage.project(c); if (!p) continue; x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      if (!isFinite(x0)) continue;
      const w = Math.max(44, x1 - x0), hh = Math.max(44, y1 - y0);
      b.style.transform = `translate(${Math.round(x0 - r.left - (w - (x1 - x0)) / 2)}px, ${Math.round(y0 - r.top - (hh - (y1 - y0)) / 2)}px)`;
      b.style.width = Math.round(w) + 'px'; b.style.height = Math.round(hh) + 'px';
    }
  }
  private feedCaption(k: FeedKey) {
    const f = FEEDS.find((q) => q.key === k)!, b = this.feedBtns.get(k);
    if (!b) return;
    const r = b.getBoundingClientRect();
    this.showHotcap(f.label, f.sub, r.left + r.width / 2, r.bottom + 8, true);
  }
  private showHotcap(label: string, sub: string | undefined, x: number, y: number, center = false) {
    const c = this.hotcap;
    // round 21: only the name, as raised letters (the sentence under it is gone; the thing speaks for itself)
    void sub;
    c.innerHTML = `<b>${esc(label)}</b>`;
    c.classList.add('on');
    c.classList.toggle('mid', center);
    const W = window.innerWidth, H = window.innerHeight;
    const cw = c.offsetWidth || 200, ch = c.offsetHeight || 40;
    const px = center ? Math.max(8, Math.min(W - cw - 8, x - cw / 2)) : Math.max(8, Math.min(W - cw - 8, x + 18));
    const py = Math.max(8, Math.min(H - ch - 8, y + (center ? 0 : 18)));
    c.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
  }
  private hotCaption(hh: Hot | null, x: number, y: number) {
    if (!hh) { if (!(document.activeElement as HTMLElement)?.classList?.contains('mr-feed')) this.hotcap.classList.remove('on'); return; }
    if (x < 0) return;
    // props that speak for themselves in the scene (the research lattice's sockets) carry no caption
    if (!hh.label) { this.hotcap.classList.remove('on'); return; }
    this.showHotcap(hh.label, hh.sub, x, y);
    this.hotT = 2.5;
  }
  private pointer(x: number, y: number) {
    const nx = (x / window.innerWidth) * 2 - 1, ny = (y / window.innerHeight) * 2 - 1;
    const r = this.roomOf(this.view);
    if (this.view === 'monitor') this.monitor?.pointer(nx, ny);
    else (r as Acting | null)?.pointer(nx, ny);
  }
  private roomOf(v: View) { return v === 'monitor' ? this.monitor : v === 'research' ? this.research : v === 'archive' ? this.archive : v === 'gate' ? this.gate : v === 'apiary' ? this.apiary : null; }

  // ================================================================== frame hook
  private tick(dt: number) {
    this.subject.tick(dt);
    for (const u of this.hub) u.update(dt);
    this.doors?.update(dt);
    if (this.dock) { this.dock.update(dt, performance.now() / 1000); if (this.view === HOME && this.research?.sectionNow === 'door' && !this.moving && this.dock.waiting && !this.dock.busy) this.dock.arrive(); }
    else if (facOpen('dock')) this.mountDock();
    this.placeFeedButtons();
    if (this.hotT > 0) { this.hotT -= dt; if (this.hotT <= 0 && !this.stage.hovered && !(document.activeElement as HTMLElement)?.classList?.contains('mr-feed')) this.hotcap.classList.remove('on'); }
    this.tcT -= dt;
    if (this.tcT <= 0 && this.hudCam) {
      this.tcT = 0.5;
      const n = new Date();
      const tc = this.hudCam.querySelector('.tc');
      if (tc) tc.textContent = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
      this.hudCam.classList.toggle('blink');
    }
  }

  // ================================================================== moving between rooms
  /** a whip of the camera: the picture slides off one way smeared, the next room slides in from the other */
  private async whip(d: 1 | -1, swap: () => void) {
    this.root.style.setProperty('--whip', String(d));
    this.root.classList.add('whip-out');
    gameSound('whoosh', 0.35);
    await new Promise((r) => setTimeout(r, 300));
    this.root.classList.remove('whip-out');
    this.root.classList.add('whip-in');
    swap();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    this.root.classList.remove('whip-in');
    await new Promise((r) => setTimeout(r, 340));
  }
  /** into a room: the camera whips across to it (or dives into its tube from the monitors) */
  async go(k: View) {
    if (this.moving || this.view === k) return;
    // round 22: the control room and the archive are built after the title is up; a dive waits for them
    if (k !== 'subject' && !this.research) { this.moving = true; try { await this.labReady; } finally { this.moving = false; } if (this.view === k) return; }
    // round 28: a sealed room has no way in (src/game/labUnlocks.ts)
    if (!facOpen(FAC_OF_VIEW[k]) || (k === 'monitor' && !this.monitor)) { sfx('error', 0.4); return; }
    // round 34: the gate room is built the first time it is entered
    if (k === 'gate' && !this.gate) { this.moving = true; try { await this.buildGate(); } finally { this.moving = false; } if (!this.gate) { sfx('error', 0.4); return; } }
    if (k === 'apiary' && !this.apiary) { this.moving = true; try { await this.buildApiary(); } finally { this.moving = false; } if (!this.apiary) { sfx('error', 0.4); return; } }
    if (this.over.classList.contains('on')) this.closeOver();
    this.moving = true;
    this.hotcap.classList.remove('on');
    const mon = this.monitor;
    try {
      if (this.view === 'monitor' && mon && k !== 'monitor' && k !== 'gate' && k !== 'apiary') {
        sfx('confirm');
        (document.activeElement as HTMLElement | null)?.blur?.();
        this.root.classList.add('diving');
        await mon.dive(k);
        await this.whip(1, () => this.enter(k));
      } else {
        sfx('relay', 0.6);
        const C = chans(), d = C.indexOf(k) >= C.indexOf(this.view) ? 1 : -1;
        await this.whip(d as 1 | -1, () => this.enter(k));
      }
      if (k === 'monitor' && mon) void mon.back('research', 800);
    } finally {
      this.moving = false;
      this.root.classList.remove('diving');
    }
  }
  private enter(k: View) {
    closePanel(true);
    if (treeOpen()) closeTree();
    if (k !== 'archive') this.archive?.leave();
    if (k !== 'gate') this.gate?.leave();
    if (k !== 'apiary') this.apiary?.leave();
    this.view = k;
    this.root.dataset.view = k;
    if (k === 'subject') {
      this.subject.setMode('full');
      this.stage.paused = true;
      this.room.paused = false;
      this.room.setFraming(0, this.portrait() ? 0.18 : 0.02);
      this.room.shot('title', 0);
      // after a breath on the room, the camera goes in on him (round 30: to the held close-up, his furnished room round
      // him; the Face key goes all the way in)
      setTimeout(() => { if (this.view === 'subject' && !this.root.classList.contains('lit') && !this.subject.face) { this.roomK(HUB_HOLD); this.subject.faceZoom(true, 2200); this.buildHud(); } }, 1400);
    } else {
      this.subject.setMode('feed');
      this.stage.paused = false;
      this.room.paused = false;
      this.stage.show(k);
    }
    if (k === 'monitor') this.buildFeedButtons();
    if (k === HOME) this.doors?.closeExit();
    setActiveMenuRoom(k);
    this.buildHud();
  }
  /** back toward the hub's home: from a room to the control room, from the door wall to the room, from there to the menu */
  async back() {
    if (this.moving) return;
    if (this.view !== HOME) { await this.go(HOME); return; }
    if (this.research?.sectionNow === 'door') { this.section('room'); return; }
    await this.toMenu();
  }
  /** Q / E: the next room */
  private channel(d: -1 | 1) {
    if (this.mode !== 'hub' || this.root.classList.contains('lit') || this.research?.bench || this.research?.talent.active || treeOpen()) return;
    // in the archive Q / E run along the drawers, or along the files in the projection
    const A = this.archive;
    if (this.view === 'archive' && A && A.state !== 'room') { if (A.state === 'holo') A.nextFile(d); else A.nextDrawer(d); return; }
    const C = chans(), i = C.indexOf(this.view);
    if (C.length > 1) void this.go(C[(i + d + C.length) % C.length]);
  }
  private onBack() {
    if (this.mode !== 'hub') return;
    if (this.over.classList.contains('on')) { this.closeOver(); return; }
    const fan = this.hud.querySelector('.mr-cams.on');
    if (fan) { fan.classList.remove('on'); this.hud.querySelector('.cams')?.classList.remove('on'); sfx('click', 0.5); return; }
    if (this.view === 'archive' && this.archive?.back()) return;
    if (this.view === 'gate' && this.gate?.back()) { this.buildHud(); return; }
    if (this.view === 'apiary' && this.apiary?.back()) { this.buildHud(); return; }
    if (this.view === 'subject' && this.subject.face) { this.subject.faceZoom(false); this.buildHud(); return; }
    if (this.research?.bench) return;
    if (this.view === HOME && this.research && this.research.sectionNow !== 'room' && this.research.sectionNow !== 'door') { this.research.unfocus(); this.buildHud(); return; }
    void this.back();
  }
  private onKey = (e: KeyboardEvent) => {
    if (!this.live || this.mode !== 'hub' || tourRunning() || this.revealing || this.root.classList.contains('lit') || this.root.classList.contains('playing') || this.over.classList.contains('on') || panelOpen() || treeOpen() || this.research?.bench || this.research?.talent.active) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (this.view === 'archive' && this.archive && this.archive.state !== 'room') { if (this.archive.key(e)) { e.preventDefault(); e.stopPropagation(); } return; }
    if (this.view === 'gate' && this.gate && this.gate.sec !== 'room' && this.gate.key(e)) { e.preventDefault(); e.stopPropagation(); return; }
    if (this.view === 'apiary' && this.apiary && this.apiary.sec !== 'room' && this.apiary.key(e)) { e.preventDefault(); e.stopPropagation(); return; }
    const C = chans();
    if (e.key >= '1' && e.key <= String(C.length)) { e.preventDefault(); void this.go(C[Number(e.key) - 1]); }
    else if (e.key === '0' && this.view !== HOME) { e.preventDefault(); void this.go(HOME); }
  };

  // ================================================================== the room HUD
  /** round 29: the hub's floating keys: the room's own actions over it, the ways to the other sections under it */
  private roomK(k: number) { (this.room as unknown as { prisonerK: number }).prisonerK = k; }
  private buildHud(fresh?: FacKey) {
    const hud = this.hud;
    hud.innerHTML = '';
    // round 30: the unit room in the hub is a furnished room: its shot holds at a medium one (Face goes in to his face)
    (this.room as unknown as { titleHold: number }).titleHold = this.mode === 'hub' ? HUB_HOLD : 1;
    this.hudCam = null;
    this.feedNav.hidden = this.view !== 'monitor';
    if (this.mode !== 'hub') return;
    const k = this.view;
    const pt = this.portrait();
    const KW = pt ? 40 : 50;
    const bar = h('div', 'mr-bar ikk-row');
    const key = (kind: IconKind, label: string, cls: string, fn: () => void, o: { hint?: string; tone?: 'olive' | 'yellow' | 'dark'; id?: string } = {}) => {
      const b = iconKey(kind, label, () => { if (!this.moving && !this.revealing) fn(); }, { model: KW, cls: 'mr-ik ' + cls + (o.tone === 'yellow' ? ' warm' : ''), hint: o.hint });
      b.style.setProperty('--ik-i', String(bar.childElementCount));
      if (o.id) { b.dataset.k = o.id; this.btns.set(o.id, b as unknown as HTMLButtonElement); if (o.id === 'fac:' + fresh) b.classList.add('fresh'); }
      return b;
    };
    if (k !== 'monitor') {
      const f = FEEDS.find((q) => q.key === k) ?? (k === 'apiary' ? { cam: 'CAM 6', name: 'APIARY A-1' } : { cam: 'CAM 5', name: 'GATE ROOM G-1' });
      // the camera's own overlay: its number, the record lamp, the clock (the room's name is on the hover of its key)
      const cam = h('div', 'mr-cam', `<b>${esc(f.cam)}</b><span class="rec" aria-label="recording"></span><span class="tc"></span>`);
      cam.setAttribute('aria-label', f.name);
      hud.append(cam);
      this.hudCam = cam;
      this.tcT = 0;
    }
    const lab = this.research;
    const atDoor = k === HOME && (lab?.sectionNow === 'door' || lab?.sectionNow === 'sealed');
    // the room's own words (none at the door wall: the doors themselves are pressed)
    const roomActs: { key: string; label: string; run: () => void }[] = k === 'subject'
      ? [{ key: 'face', label: this.subject.face ? 'Whole room' : 'The face', run: () => { this.roomK(1); this.subject.faceZoom(!this.subject.face); sfx('servo', 0.5); this.buildHud(); } }]
      : k === 'monitor' || atDoor ? [] : ((this.roomOf(k) as Acting | null)?.actions ?? []);
    // round 30: ONE row of at most seven keys (it fits 960 to 1920 wide): the way home (the lab, or its airlock), the
    // rooms either side of this one, the room's own keys between them, and when more is open than fits, the camera key:
    // every other way round the hub floats up over it, by camera, while it is held open
    type Way = { kind: IconKind; label: string; run: () => void; tone?: 'olive' | 'yellow' | 'dark'; hint?: string; id?: string; cls: string };
    const facWay = (v: View): Way => ({ kind: facDef(FAC_OF_VIEW[v]).icon, label: facDef(FAC_OF_VIEW[v]).name, run: () => void this.go(v), tone: 'dark', id: 'fac:' + FAC_OF_VIEW[v], cls: 'nav' });
    const home: Way[] = [];
    if (k === HOME) {
      if (atDoor) {
        home.push({ kind: 'door', label: 'Go out', run: () => void this.goOut(), tone: 'yellow', id: 'exit', cls: 'nav' });
        home.push({ kind: 'lattice', label: 'Lab', run: () => this.section('room'), tone: 'dark', hint: 'Esc', id: 'sec:room', cls: 'nav' });
      } else {
        home.push({ kind: 'door', label: 'Airlock', run: () => this.section('door'), tone: 'dark', id: 'sec:door', cls: 'nav' });
        if (lab?.sectionNow === 'dock') home.push({ kind: 'lattice', label: 'Lab', run: () => this.section('room'), tone: 'dark', hint: 'Esc', id: 'sec:room', cls: 'nav' });
      }
    } else home.push({ kind: 'lattice', label: 'Lab', run: () => void this.go(HOME), tone: 'dark', hint: 'Esc', id: 'fac:lab', cls: 'nav' });
    // the rooms either side (the lab itself is the home key)
    const C = chans(), ci = C.indexOf(k), near: View[] = [];
    if (ci >= 0) for (const d of [-1, 1]) { const v = C[(ci + d + C.length) % C.length]; if (v !== k && v !== HOME && !near.includes(v)) near.push(v); }
    else for (const v of C) if (v !== HOME && near.length < 2) near.push(v);
    // the room's own keys (a facility room the room's key opens takes that key's place: one key, not two)
    const viaAct = (a: string) => (Object.keys(VIA_LAB) as FacKey[]).find((f) => VIA_LAB[f] === a && facOpen(f));
    const acts: Way[] = roomActs.map((a) => {
      const f = viaAct(a.key);
      return { kind: a.key === 'face' ? (this.subject.face ? 'door' : 'lens') : ACT_ICON[a.key] ?? 'gear', label: a.key === 'face' ? (this.subject.face ? 'Room' : 'Face') : SHORT[a.key] ?? a.label, run: () => { sfx('click', 0.8); a.run(); }, tone: 'olive', id: f ? 'fac:' + f : undefined, cls: 'act' };
    });
    const rest: Way[] = [];
    for (const v of C) if (v !== k && v !== HOME && !near.includes(v)) rest.push(facWay(v));
    for (const r of openRooms()) {
      if ((Object.values(FAC_OF_VIEW) as FacKey[]).includes(r) || acts.some((w) => w.id === 'fac:' + r)) continue;
      const d = facDef(r);
      rest.push({ kind: d.icon, label: d.name, run: () => void this.enterFac(r), tone: 'dark', id: 'fac:' + r, cls: 'nav' });
    }
    const CAP = 7, all = home.length + near.length + acts.length + rest.length;
    let shown = acts, extra = rest;
    if (all > CAP) {
      const room = Math.max(0, CAP - 1 - home.length - near.length);
      // a key just opened by the lattice or a quest is never hidden behind the camera key
      const pool = [...acts, ...rest], fr = pool.findIndex((w) => w.id === 'fac:' + fresh);
      if (fr >= room) pool.unshift(...pool.splice(fr, 1));
      shown = pool.slice(0, room); extra = pool.slice(room);
    }
    const mk = (w: Way) => key(w.kind, w.label, w.cls, w.run, { tone: w.tone, hint: w.hint, id: w.id });
    for (const w of home) bar.append(mk(w));
    if (near[0]) bar.append(mk(facWay(near[0])));
    for (const w of shown) bar.append(mk(w));
    if (near[1]) bar.append(mk(facWay(near[1])));
    if (all <= CAP) for (const w of extra) bar.append(mk(w));
    else {
      // the camera key and its fan: the other ways, floating up over the row while it is open (Esc or a second press shuts it)
      const fan = h('div', 'mr-cams');
      for (const w of extra) fan.append(mk(w));
      const cams = key('crt', 'Cameras', 'nav cams', () => { const on = !fan.classList.contains('on'); fan.classList.toggle('on', on); cams.classList.toggle('on', on); sfx(on ? 'servo' : 'click', 0.5); if (on) (fan.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true }); }, { tone: 'dark' });
      fan.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) { fan.classList.remove('on'); cams.classList.remove('on'); } });
      bar.append(cams, fan);
    }
    hud.append(bar);
    requestAnimationFrame(() => (bar.querySelector('.act') as HTMLElement | null ?? bar.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true }));
  }
  /** the lattice from a room of the wing: through the lab, up to the rig */
  private async openLattice() {
    await this.go('research');
    if (this.view === 'research' && !treeOpen()) (this.research as unknown as { focus(k: string, cb?: () => void): void }).focus('codex', () => this.research?.onPanel?.('tree'));
  }
  /** a tap on a part of the unit: the lights come on and the creator starts at that part */
  private subjectTap(e: PointerEvent) {
    if (this.view !== 'subject' || this.moving || this.root.classList.contains('lit')) return;
    const part = this.room.partAt(e.clientX, e.clientY);
    if (part) { sfx('servo', 0.5); void this.newGame(true, part); }
    // not the unit: a prop round the room (the gauges, the clock, the cabinet, the locks) answers instead
    else if (!this.subject.face) this.room.pokeAt(e.clientX, e.clientY, true);
  }

  // ================================================================== panels: the terminal
  private openOver(el: HTMLElement, title: string, sub: string, onTab?: (d: -1 | 1) => void, side?: HTMLElement) {
    this.overNav?.destroy();
    this.cluster?.dispose(); this.cluster = null;
    this.over.innerHTML = '';
    this.over.className = 'nx-over on' + (side ? ' with-side' : '');
    const t = terminal({ title, sub, cls: 'tt3-term' });
    t.body.append(el);
    const back = mxOk() ? iconKey('door', 'Back', () => this.closeOver(), { w: 76, h: 56, tone: 'olive', lamp: 'amber', sound: 'back', hint: 'Esc', nameAt: 'left' }) : plateBtn('Back', () => this.closeOver(), { finish: 'cream', size: 'md', shape: 'arrowL', lamp: false, sound: 'back', aria: 'Back (Esc)' });
    t.keys.append(back);
    if (side) this.over.append(side);
    this.over.append(t.el);
    this.term = t;
    this.over.onpointerdown = (e) => { if (e.target === this.over) this.closeOver(); };
    this.root.classList.add('paneled');
    sfx('open', 0.7);
    this.overNav = new FocusNav(this.over, { onBack: () => this.closeOver(), autofocus: true, onTab });
  }
  private closeOver() {
    if (!this.over.classList.contains('on')) return;
    this.overNav?.destroy(); this.overNav = null;
    this.cluster?.dispose(); this.cluster = null;
    this.over.className = 'nx-over';
    this.over.innerHTML = '';
    this.term = null;
    this.root.classList.remove('paneled');
    sfx('back');
    this.focusKey(this.lastKey);
  }

  /** settings: the pages hang on a gear train; turn a gear (click, Q / E) to change page */
  options() {
    let api: OptionsApi | null = null;
    const panel = optionsPanel({ hideTabs: true, onApi: (a) => { api = a; } });
    const a = api as OptionsApi | null;
    const cl = gearCluster(a ? a.pages.map((p) => p[0] + p.slice(1).toLowerCase()) : ['Sound', 'Picture', 'Interface'], (i) => { if (a && a.index !== i) a.select(i); }, a ? a.index : 0);
    a?.onChange((i) => { if (cl.index !== i) cl.select(i, true); });
    const side = document.createElement('div'); side.className = 'tt4-gears';
    side.append(cl.el);
    // round 29: the opening film, again: the cassette under the gears
    const tape = pixSprite('tape', 30);
    if (tape) {
      const ob = h('button', 'tt-op', '<span>Opening</span>') as HTMLButtonElement;
      ob.type = 'button';
      ob.prepend(tape.cv);
      for (const ev of ['focus', 'pointerenter']) ob.addEventListener(ev, () => tape.hot(true));
      for (const ev of ['blur', 'pointerleave']) ob.addEventListener(ev, () => tape.hot(false));
      ob.addEventListener('click', () => { sfx('key', 0.7); import('../../game/opening').then((m) => m.replayOpening()).catch((e) => console.warn('opening', e)); });
      side.append(ob);
    }
    this.openOver(panel, 'Settings', '', (d) => cl.turn(d), side);
    this.cluster = cl;
    requestAnimationFrame(() => cl.layout(this.portrait() ? 'h' : 'v'));
  }
  controls() { this.openOver(controlsPanel(), 'Controls', ''); }
  about() {
    const note = creditsPanel();
    this.openOver(note, 'About', '');
  }

  private play(s: SaveMeta) {
    sfx('confirm');
    this.root.classList.add('playing');
    setTimeout(() => setLaunch({ mode: 'load', id: s.id }), 650);
  }

  /** lights on in subject room 4: the room becomes the creator */
  private async runIntake(opts: Parameters<typeof intakeForm>[0]) {
    if (this.view !== 'subject') await this.go('subject');
    if (this.subject.face) { this.subject.faceZoom(false, 500); await new Promise((r) => setTimeout(r, 520)); }
    this.root.classList.add('lit');
    this.nav?.destroy(); this.nav = null;
    const r = await intakeForm({ ...opts, room: this.room, app: this.app });
    this.root.classList.remove('lit');
    this.nav = new FocusNav(this.root, this.navOpts());
    this.build();
    if (!r) { this.room.setFraming(0, this.portrait() ? 0.18 : 0.02); this.room.shot('title', 900); this.buildHud(); }
    return r;
  }
  /** round 29: the opening film over the title (every room paused under it), then the lab */
  async runOpening() {
    if (this.root.classList.contains('playing')) return;
    const O = await import('../../game/opening');
    this.root.classList.add('playing');
    const keep = [this.stage.paused, this.room.paused];
    this.stage.paused = true; this.room.paused = true;
    // the film's last act wakes the unit on Dr. Calder's table: the control room is lent to it, nothing else of the hub shows
    const lab = this.research, hadReel = this.root.classList.contains('reel');
    const wake: import('../../game/opening/film').WakeLab | undefined = lab ? {
      scene: lab.scene, table: lab.tableTop, canvas: this.stage.canvas,
      enter: () => {
        if (this.view !== HOME) return false;
        this.stage.paused = false;
        this.root.classList.remove('playing', 'reel'); this.root.classList.add('opwake');
        document.body.classList.add('op-lab');
        lab.setTrayProps(false); lab.section('room');
        currentGuide()?.aside(new THREE.Vector3(0, 0, 12));
        return true;
      },
      cam: (pos, look, fov, roll) => { lab.filmCam = { pos, look, fov, roll }; },
      leave: () => {
        lab.filmCam = null; lab.setTrayProps(true);
        this.root.classList.remove('opwake'); this.root.classList.add('playing'); if (hadReel) this.root.classList.add('reel');
        document.body.classList.remove('op-lab');
        this.stage.paused = true;
        const g = currentGuide(); if (g) { g.aside(lab.guideSpot.pos.clone()); g.aside(null); }
      },
    } : undefined;
    try { await O.playOpening(wake); } finally {
      this.root.classList.remove('playing');
      this.stage.paused = keep[0]; this.room.paused = keep[1];
    }
  }
  private async newGame(directives: boolean, part?: string) {
    // round 29: the first New Game on this browser opens with the film (src/game/opening)
    if (directives && !part) { const O = await import('../../game/opening'); if (O.openingWanted()) { sfx('confirm'); await this.runOpening(); } }
    // round 22: a new game's first unit wakes in unit room 4 and Dr. Calder walks the operator round the lab first
    let lift: (() => void) | null = null;
    if (directives && !part && labIntroWanted()) { sfx('confirm'); lift = await this.labIntro(); }
    // the very first unit: the prologue (the link, the intake drag, the wake and Dr. Calder's lesson)
    if (directives && !part && !navigator.webdriver) {
      const P = await import('../../game/prologue');
      if (!P.prologueSeen()) { sfx('confirm'); P.replayPrologue(); return; }
    }
    lift?.();
    this.menu.classList.add('in');
    const r = await this.runIntake({ directives, part: part as any });
    if (!r) return;
    // the talent bench in the control room weighs the unit before it is linked (null: backed out)
    const tal = await this.talentStep();
    if (tal) setLaunch({ mode: 'new', ...r, traits: [...r.traits, ...talentTraits(tal)] });
  }
  /** a new unit's last stop: the control room's talent bench (scripted browsers skip it unless ?talent) */
  private async talentStep(): Promise<string[] | null> {
    // (round 28: no talent bench until its room is open, src/game/labUnlocks.ts)
    if (!this.research || !facOpen('talents') || (navigator.webdriver && !/[?&]talent/.test(location.search))) return talentLoadout();
    await this.go('research');
    return this.research.talent.open({ intake: true });
  }

  /** the case files: one per save */
  loads() {
    const list = h('div', 'tt3-cases');
    const draw = () => {
      list.innerHTML = '';
      if (!this.saves.length) list.append(h('p', 'ct-dim', 'No units on file.'));
      this.saves.forEach((s, i) => {
        const d = new Date(s.savedAt);
        const f = h('div', 'tt3-case', `<span class="n">${String(i + 1).padStart(3, '0')}</span><span class="t"><b>${esc(s.character)}</b><small>day ${Math.floor(s.hours / 24) + 1} · ${esc(s.zone)} · ${d.toLocaleDateString()} ${d.toLocaleTimeString().slice(0, 5)}</small></span>`);
        const acts = h('span', 'a');
        acts.append(crtAct('Resume', () => { sfx('confirm'); f.classList.add('go'); setTimeout(() => setLaunch({ mode: 'load', id: s.id }), 450); }, { icon: 'play' }));
        // round 15: the last checkpoint held on this world -> a new file on the old world (src/game/checkpoint.ts)
        if (s.cp) { const cp = s.cp; acts.append(crtAct('Re-enter', () => { sfx('confirm'); f.classList.add('go'); setTimeout(() => setLaunch({ mode: 'reenter', cp: cp.id }), 450); }, { icon: 'tape' })); }
        acts.append(crtAct('Delete', async () => {
          const ok = await confirmDialog({ title: 'Delete case file', body: `Delete ${s.character}'s file? This world and everything in it will be gone for good.`, ok: 'Delete', cancel: 'Keep', danger: true });
          if (!ok) return;
          await deleteSave(s.id);
          this.saves = this.saves.filter((q) => q !== s);
          f.classList.add('gone');
          setTimeout(() => { draw(); this.build(); (list.querySelector('button') as HTMLElement | null)?.focus(); }, 380);
        }, { danger: true, icon: 'skull' }));
        f.append(acts);
        list.append(f);
      });
    };
    draw();
    this.openOver(list, 'Case files', String(this.saves.length));
  }

  // ================================================================== round 34: the gate room
  /** build the gate room (once): its machines, its floating words, its pointer, the host / join hand-offs */
  private buildGate(): Promise<GateRoom | null> {
    if (this.gate) return Promise.resolve(this.gate);
    return this.gateBuilding ??= (async () => {
      try {
        const [{ GateRoom }, L] = await Promise.all([import('./rooms/gateRoom'), import('../../net/lobby')]);
        const G = new GateRoom(facetMats(this.stage.low));
        this.stage.add(G);
        this.root.append(G.layer);
        G.project = (p) => this.stage.project(p);
        G.rayAt = (x, y) => this.stage.rayAt(x, y);
        const cv = this.stage.canvas;
        cv.addEventListener('pointerdown', (e) => { if (this.view === 'gate') G.drag('down', e.clientX, e.clientY); });
        window.addEventListener('pointermove', (e) => { if (this.view === 'gate') G.drag('move', e.clientX, e.clientY); });
        window.addEventListener('pointerup', (e) => { if (this.view === 'gate') G.drag('up', e.clientX, e.clientY); });
        const traits = (t: string[]) => [...t, ...talentTraits(talentLoadout())];
        G.onHost = async (pub) => {
          const r = await this.runIntake({ title: 'UNIT INTAKE · HOST' });
          if (!r) return;
          setLaunch({ mode: 'host', server: L.relayUrl(), roomName: r.name, public: pub, pass: '', ...r, traits: traits(r.traits) });
        };
        G.onJoin = async (line) => {
          const r = await this.runIntake({ title: 'UNIT INTAKE · JOIN', sandbox: false, submit: 'JOIN TEAM' });
          if (!r) return;
          setLaunch({ mode: 'join', server: line.server || L.relayUrl(), room: line.room, pass: '', name: r.name, app: r.app, occupation: r.occupation, traits: traits(r.traits) });
        };
        registerMenuRoom({ id: 'gate', scene: G.scene, camera: G.cam, deco: G.deco, floor: G.floor, surfaces: G.surfaces, guideSpot: G.guideSpot, host: this.stageHost, pick: (x, y) => this.pickFloor(x, y, G.floor.y, G.surfaces) });
        this.gate = G;
        if (import.meta.env.DEV) (window as unknown as { __gate?: GateRoom }).__gate = G;
        return G;
      } catch (e) { console.warn('gate room', e); this.gateBuilding = null; return null; }
    })();
  }

  // ================================================================== round 36: the apiary
  /** build the apiary (once): the hive, the bench, the bed, its pointer drags */
  private buildApiary(): Promise<ApiaryRoom | null> {
    if (this.apiary) return Promise.resolve(this.apiary);
    return this.apiaryBuilding ??= (async () => {
      try {
        const { ApiaryRoom } = await import('./rooms/apiary');
        const A = new ApiaryRoom(facetMats(this.stage.low));
        this.stage.add(A);
        this.root.append(A.layer);
        A.project = (p) => this.stage.project(p);
        A.rayAt = (x, y) => this.stage.rayAt(x, y);
        const cv = this.stage.canvas;
        cv.addEventListener('pointerdown', (e) => { if (this.view === 'apiary') A.drag('down', e.clientX, e.clientY); });
        window.addEventListener('pointermove', (e) => { if (this.view === 'apiary') A.drag('move', e.clientX, e.clientY); });
        window.addEventListener('pointerup', (e) => { if (this.view === 'apiary') A.drag('up', e.clientX, e.clientY); });
        registerMenuRoom({ id: 'apiary', scene: A.scene, camera: A.cam, deco: A.deco, floor: A.floor, surfaces: A.surfaces, guideSpot: A.guideSpot, host: this.stageHost, pick: (x, y) => this.pickFloor(x, y, A.floor.y, A.surfaces) });
        this.apiary = A;
        if (import.meta.env.DEV) (window as unknown as { __apiary?: ApiaryRoom }).__apiary = A;
        return A;
      } catch (e) { console.warn('apiary', e); this.apiaryBuilding = null; return null; }
    })();
  }

  /** the handset: host a room or dial into one */
  coop() {
    const box = h('div', 'tt3-coop');
    const field = (ph: string, aria: string) => { const i = h('input', 'tt3-field') as HTMLInputElement; i.placeholder = ph; i.spellcheck = false; i.setAttribute('aria-label', aria); return i; };
    const srv = field('ws://host:8787', 'Relay server');
    let saved = ''; try { saved = localStorage.getItem('noclip.server') || ''; } catch { /* storage blocked */ }
    srv.value = saved || defaultServerUrl();
    const remember = () => { try { localStorage.setItem('noclip.server', srv.value.trim()); } catch { /* ignore */ } };
    const lbl = (t: string) => h('div', 'tt3-lbl', esc(t));
    box.append(lbl('Exchange (relay server)'), srv);
    if (!import.meta.env.VITE_DESKTOP) box.append(h('p', 'ct-dim tt3-small', 'Co-op runs through a relay (<code>npm start</code> in the project folder serves the game and the relay on port 8787). Everyone dials the same exchange. Up to 8 units.'));
    if (import.meta.env.VITE_DESKTOP) box.append(h('p', 'ct-dim tt3-small', 'Co-op is the only part of the game that uses the network: it connects to the relay you type here and nothing else. Single player never goes online.'));
    if (import.meta.env.VITE_SANDBOXED) box.append(h('p', 'ct-warn tt3-small', 'This copy runs in a sandboxed page that cannot open network connections, so co-op is unavailable here. Run the project with <code>npm start</code> to play together.'));
    const cols = h('div', 'tt3-cols');
    const hostBox = h('div', 'tt3-col', '<h4>Open a line · host</h4>');
    const rn = field('room name (optional)', 'Room name');
    const pw = field('password (optional)', 'Password');
    hostBox.append(rn, pw);
    hostBox.append(crtAct('Host a new world', async () => {
      remember();
      const server = srv.value.trim(), roomName = rn.value.trim(), pass = pw.value;
      this.closeOver();
      const r = await this.runIntake({ title: 'UNIT INTAKE · HOST' });
      if (!r) return;
      setLaunch({ mode: 'host', server, roomName: roomName || r.name, public: !pass, pass, ...r, traits: [...r.traits, ...talentTraits(talentLoadout())] });
    }, { icon: 'radio' }));
    if (this.saves.length) hostBox.append(crtAct('Host a saved world', () => {
      remember();
      const s = this.saves[0];
      setLaunch({ mode: 'host', server: srv.value.trim(), roomName: rn.value.trim() || s.character, public: !pw.value, pass: pw.value, saveId: s.id, name: s.character, app: null as any, occupation: '', traits: [], sandbox: {}, seed: 0, directives: true });
    }, { sub: this.saves[0].character, icon: 'tape' }));
    const joinBox = h('div', 'tt3-col', '<h4>Dial in · join</h4>');
    const code = field('CODE', 'Room code'); code.maxLength = 5; code.classList.add('tt3-code');
    const jpw = field('password (if any)', 'Password');
    joinBox.append(code, jpw);
    const rooms = h('div', 'tt3-rooms');
    joinBox.append(crtAct('Join', async () => {
      if (code.value.trim().length < 4) { code.focus(); sfx('error'); return; }
      remember();
      const server = srv.value.trim(), room = code.value.trim(), pass = jpw.value;
      this.closeOver();
      const r = await this.runIntake({ title: 'UNIT INTAKE · JOIN', sandbox: false, submit: 'JOIN TEAM' });
      if (!r) return;
      setLaunch({ mode: 'join', server, room, pass, name: r.name, app: r.app, occupation: r.occupation, traits: [...r.traits, ...talentTraits(talentLoadout())] });
    }, { icon: 'walkie' }));
    joinBox.append(crtAct('List open lines', async () => {
      rooms.textContent = 'ringing…';
      try {
        const u = new URL(srv.value.trim().replace(/^ws/, 'http'));
        u.pathname = '/rooms';
        const list: any[] = await (await fetch(u.toString())).json();
        rooms.innerHTML = list.length ? '' : 'No open lines.';
        for (const r of list) rooms.append(crtAct(`${r.room} · ${r.name} · ${r.players}/${r.max}${r.locked ? ' · locked' : ''}`, () => { code.value = r.room; }));
      } catch { rooms.textContent = 'Nobody picked up (could not reach the relay).'; }
    }, { icon: 'phone' }));
    joinBox.append(rooms);
    cols.append(hostBox, joinBox);
    box.append(cols);
    for (const i of [srv, rn, pw, code, jpw]) { i.addEventListener('focus', () => { if (this.g.input) this.g.input.textFocus = true; }); i.addEventListener('blur', () => { if (this.g.input) this.g.input.textFocus = false; }); }
    this.openOver(box, 'Co-op', '');
  }
}
export type { RoomCam };
