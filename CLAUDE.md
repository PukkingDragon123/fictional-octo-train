# Limbo Phobia: notes for Claude sessions

## Every session
- At the start of every session, invoke the `/token-saver:token-saver` skill and keep it active for the whole session
  (compact output level 2, a one-line topic at the top of replies, layered snapshots when the conversation gets long,
  Q&A archived by concept). Data lives in `~/.claude/token-saver/` (config `~/.token-saver/config.json`).

- **One sub-agent at a time, and only when it is worth its cost** (the user, 2026-12-26: "chill on sub agent dude why u so waste
  full and shit work"). Small things are done directly. Finish one thing to a standard the user would like, show it, then start
  the next.

## Project
- Isometric pixel-art survival horror for the browser: Vite 8, TypeScript, three r186.
- Checks: `npx tsc --noEmit -p .`, `node scripts/zonecheck.mjs`, `node scripts/walkthrough.mjs http://127.0.0.1:5199`
  (dev server: `NOHMR=1 npx vite --host 127.0.0.1 --port 5199`).
- Builds: `node scripts/itch.mjs` (itch.io zip), `VITE_SANDBOXED=1 npx vite build && node scripts/artifact.mjs` (artifact page).

## The user's UI quality bar (apply to every screen, no reminders needed)
- **The style is docs/style/ui-style.png** (the crafted-item icons; the user: "absolutely beautiful, make sure all stuff look
  like that"). Every icon, button, panel, frame, dial and prompt in the game looks like that sheet: a finished, detailed
  Blender model, richly textured, put through the pixel pass with its black outline. 2D on the screen is fine when it is
  drawn from 3D this way.
- **Realistic colours.** Steel, grey enamel, rubber, glass, brass, paper, worn paint, dark CRT glass. The bright green and
  yellow camouflage look of the 2026-12-26 screens (settings bench, co-op switchboard, tape deck, map table, watch case)
  was rejected outright: "straight ass", "stupid ass colour". Never again.
- **The main menu is one big industrial room** of a rich corporate institute, ultra detailed and realistic, with a huge screen
  that everything is reached through (new game, saves, co-op, settings, credits), its other furniture and equipment, and Dr.
  Calder at work. Cinematic: left alone, the camera sinks slowly through the floor into an identical room underneath where
  something is wrong (furniture grown into the walls, liminal, like the Backrooms film), and on down. The old menu scenes,
  the corridor film, the old lab icons and the old wrist device are to be removed once their replacements work: the user
  finds them ugly. The unit creator and the opening film get the same industrial, realistic standard.
- **The watch, hologram map and settings cabinet of 2026-12-26 are liked** (docs/style/ui-watch.png, ui-map.png, ui-settings.png):
  keep their design. **Icons on them are at the level of the skill tree's** (docs/style/ui-tree.png): one rich finished object in
  a framed socket with coloured light behind it, never a small pale picture on a grey key. **An icon belongs to the thing that
  shows it**: on the hologram map markers are holograms themselves (solid light, scan lines, floating over a beam, turning), on
  a CRT they glow like its picture, on a metal device they are lit keys.
- **The life bars** (src/ui/bars, docs/style/ui-bars.png) replaced the brain and heart machine on 2026-12-26 ("do better, real game
  bars on bottom left ... a game called Stone got good UI"). The measure is Stoneshard: one solid housing at the bottom left, two
  thick bars with their numbers, small ones under them, status icons over them; ours is industrial, a Blender model with fluid in
  glass. Take ideas from that game, never its art.
- **No stock icons** (the brass compass, gold $ coin, skull, snowflake, crystal, arrows on a treasure box: "that dont fit the
  game"). docs/style/icons.md has the test and what each one becomes. Every new icon passes that test first.
- **Every 3D scene is lit like the control hall** (src/ui/menus/hall, the menu the standard is taken from): light worked out in
  Blender (Cycles bakes) or its equal, lamps that make pools and fall off, soft shadows that touch what casts them, dark in the
  corners, true reflections on metal, glass and lacquer. First-person scenes, crafting tables, the watch, the unit room and the
  levels alike. Flat, even light, hard cut-out shadows and a cartoon ink outline over a scene were rejected on 2026-12-26
  ("lighting aint like that, make lighting realistic"). The black outline is for icons and 2D pieces only.
- **No camouflage or blotch pattern on anything**: gloves, sleeves, backpack, metal, concrete, cloth. Wear follows use: edges,
  folds, grips, drips. No backpack leaning at a crafting table.
- **Sound is always a real recording** (CC0, found on the web, credited), never synthesised, in every part of the game.
- Always in the game's own look (its pixel pipeline, lab lighting, the CRT skin). Never a generic smooth 3D render, never
  low-res mush, placeholder-flat, or simple shapes put together. This goes for furniture, props and first-person scenes too.
- Real 3D objects with rich materials, well lit, bright, never murky.
- Interactive and physical: grab, drag, drop, press, pull; things react with motion, sound and physics.
- Minimal text: icons and numbers; no hint lines, sign plates or label spam. Menu buttons are floating icons with their
  short name as floating styled text under them (the map menu has no text at all). Never the
  green machine-kit keys (rejected). On a device (the watch) the icons are proper buttons inside it: nothing loose stuck on
  round the outside of the screen. In the skill tree they sit
  in ornate framed sockets.
- Never use the eye icon anywhere (rejected); monitors use the CRT set, scanning uses the lens.
- No game title or logo on any menu screen. Rooms are highly detailed eye-level 3D rooms (never an isometric cutaway).
  Professional, uncluttered: never messy. Facility upgrades are opened in the skill tree for research points, not built freely.
- Keep it simple at the start: a new game opens with only a small lab, the unit room and the exit door. Every other room
  and facility is hidden until unlocked through the Archive or a quest, and appears as a real room you can see and use.
- Never use a row of progress dots/pips (tutorial or tour step dots, hold-to-skip dots); rejected everywhere.
- No plain "UI blocks": no flat rectangles of colour holding text or buttons. Every element is a designed object
  (detailed pixel art, a 3D prop, or something in the scene). Choices and prompts float as styled, slightly 3D text.
- Before showing the user anything, compare its screenshot against this list; if it fails any point, it is not done.

## Fixed rules from the user
- Never use an angled or rotated red "stamp" effect anywhere.
- No rounded UI, no speech bubbles (lines go to the subtitle strip), minimal on-screen text, Alagard font.
- Every human face, head, body or hand is built from HumanRig (`src/entities/humanRig.ts`); never hand-draw a 2D face or a
  body outline. Wherever a menu shows the unit, it is the real rig with its real clothes and wounds.
- Recorded CC0 sound effects only. Bright, realistic lighting.
- Never replace a system the user likes with a new design unless asked (the hotbar stays). The skill
  tree fills the screen like a real game's: straight rows of framed sockets joined by pipes, chains on the locked ones, over
  a cinematic live view of a Backrooms level, which is only a background; what a skill does plays on an old screen or a
  hologram beside it. The Archive (creature files) is one branch of it. An icon or node is one finished Blender model, never a
  bunch of shapes put together. docs/CORE_LOOP.md is the design of the core loop, death,
  the skill tree and building; read it before touching progression, quests, codex, building or death.
- Models are built in Blender (tools/blender), low poly with pixel-art textures in the game's palette, never smooth.
- Say "unit", never "subject". Monsters are "inhabitants". The facility is the Meridian Institute of Liminality.
- The hotbar is the user's: never redesign it. The backpack scene follows the user's design: only the backpack is 3D;
  ground items, hotbar interactions and the rest are 2D on screen. Change either only when the user asks.
