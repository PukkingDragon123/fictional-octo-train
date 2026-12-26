# Limbo Phobia: notes for Claude sessions

## Every session
- At the start of every session, invoke the `/token-saver:token-saver` skill and keep it active for the whole session
  (compact output level 2, a one-line topic at the top of replies, layered snapshots when the conversation gets long,
  Q&A archived by concept). Data lives in `~/.claude/token-saver/` (config `~/.token-saver/config.json`).

## Project
- Isometric pixel-art survival horror for the browser: Vite 8, TypeScript, three r186.
- Checks: `npx tsc --noEmit -p .`, `node scripts/zonecheck.mjs`, `node scripts/walkthrough.mjs http://127.0.0.1:5199`
  (dev server: `NOHMR=1 npx vite --host 127.0.0.1 --port 5199`).
- Builds: `node scripts/itch.mjs` (itch.io zip), `VITE_SANDBOXED=1 npx vite build && node scripts/artifact.mjs` (artifact page).

## The user's UI quality bar (apply to every screen, no reminders needed)
- Highly textured, polished, detailed, and always in the game's own look (its pixel pipeline, lab lighting, the green/yellow
  machine kit, the CRT skin). Never a generic smooth 3D render, never low-res mush or placeholder-flat.
- Real 3D objects with rich materials (worn metal, glass, enamel, paper, brass), well lit, bright, never murky.
- Interactive and physical: grab, drag, drop, press, pull; things react with motion, sound and physics.
- Minimal text: icons and numbers; no hint lines, sign plates or label spam. Menu buttons are floating icons with their
  short name as floating styled text under them (the map menu has no text at all). Never put menu icons in boxed
  keys, tiles or button frames (the green machine-kit icon keys were rejected); the icon and its text float free.
- Never use the eye icon anywhere (rejected); monitors use the CRT set, scanning uses the lens.
- The main menu is floating styled text choices (no panels, frames or boxes; no game title or logo on any menu screen)
  over the lab rooms, which are highly detailed eye-level 3D rooms (never an isometric cutaway). Professional, calm,
  uncluttered: never messy. Facility upgrades are opened in the Archive for research points, not built freely.
- Keep it simple at the start: a new game opens with only a small lab, the unit room and the exit door. Every other room
  and facility is hidden until unlocked through the Archive or a quest, and appears as a real room you can see and use.
- Never use a row of progress dots/pips (tutorial or tour step dots, hold-to-skip dots); rejected everywhere.
- No plain "UI blocks": no flat rectangles of colour holding text or buttons. Every element is a designed object
  (detailed pixel art, a 3D prop, or something in the scene). Choices and prompts float as styled, slightly 3D text.
- Before showing the user anything, compare its screenshot against this list; if it fails any point, it is not done.

## Fixed rules from the user
- Never use an angled or rotated red "stamp" effect anywhere.
- No rounded UI, no speech bubbles (lines go to the subtitle strip), minimal on-screen text, Alagard font.
- Every human face, head, body or hand is built from HumanRig (`src/entities/humanRig.ts`); never hand-draw a 2D face.
- Recorded CC0 sound effects only. Bright, realistic lighting.
- Never replace a system the user likes with a new design unless asked (the HUD body console and the green/yellow
  machine UI stay). The skill tree is a full live scene with the nodes on the right, not the old lattice and not a wall
  of rooms; the Archive (creature files) is one branch of it. The nodes are a straight tree in rows, like a real
  game's skill tree, one branch at a time, and everything on the screen is 3D, never a flat overlay. An icon or node is one
  finished Blender model, never a bunch of shapes put together. docs/CORE_LOOP.md is the design of the core loop, death,
  the skill tree and building; read it before touching progression, quests, codex, building or death.
- Models are built in Blender (tools/blender), low poly with pixel-art textures in the game's palette, never smooth.
- Say "unit", never "subject". Monsters are "inhabitants". The facility is the Meridian Institute of Liminality.
- The hotbar is the user's: never redesign it. The backpack scene follows the user's design: only the backpack is 3D;
  ground items, hotbar interactions and the rest are 2D on screen. Change either only when the user asks.
