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
- **The hologram map and settings cabinet of 2026-12-26 are liked** (docs/style/ui-map.png, ui-settings.png): keep their design.
  **An icon belongs to the thing that shows it**: on the hologram map markers are holograms themselves (solid light, scan lines,
  floating over a beam, turning), on a metal device they are lit keys in framed sockets (docs/style/ui-tree.png).
- **The watch is an old office computer** (src/ui/bandos, docs/style/ui-watch.png; the user, 2026-12-26: "make it kinda like window
  nostalgic computer", "more green like fallout", "have text"): grey bevelled windows, title bars, desktop icons, a bar with the
  hour, green light on black glass for whatever is measured. Five programs: Status, Map, Tasks, Mail, Settings. **No shop and no
  skill tree on it** ("why there's 2 skill trees"): one place for each thing, no useless functions.
- **The organ machine is the health display, at the TOP LEFT** (src/ui/bars, docs/style/ui-bars.png): brain, caged heart, lungs in a
  press, stomach, kidneys on a tank, the backpack; under each its name, number and bar; what ails the unit shows in shuttered
  hatches built into it, never floating. The smooth fluid life bars at the bottom left were rejected outright ("cartoony bullshit,
  use the old og one on top, just make it look better").
- **UI icons are drawn, not shrunk photographs** (docs/style/ui-icons.png; the user, 2026-12-27: "make sure all is stylized, not lazy
  pixel art, and fit the window theme too"). A model is the drawing's bones only: tools/blender/ui/stylepass.py sorts it into a few
  flat paints with five clean tones each, no grain, no specks, one firm dark line, readable at 16 pixels. On the watch the programs
  are old office computer icons (a beige machine, a folded plan, a steno pad, an open envelope; Settings keeps its old one, the user: "setting old one is pretty solid"). An icon of
  something that is an item IS that item's model; actions are the real unit doing them (scripts/iconPoses.mjs); wounds are wounds.
  Larger pieces (the organ machine) go through itempass.py. No smooth renders, no gradients, whole screen pixels, no gilt.
- **The unit looks the same everywhere**: any menu that shows it uses the rig with the world's own paint (no `hd`), so its clothes
  match the game.
- **IT IS A PIXEL-ART GAME. EVERYTHING STAYS IN THE GAME'S OWN OLD STYLE** (the user, 2026-12-27, on a workbench rebuilt from photographed
  textures with baked light: "we have lost the plot, is this still the same game", "make it like the old game style, everything,
  polish, don't give me any more bs"). Painted pixel textures in the game's palette, crisp pixels, the dark line, the game's colours.
  "Realistic lighting" means a lamp that makes a warm pool, soft fall-off and shadows WITHIN that style, never a photo look, never
  photographed textures shown raw, never native-resolution smooth 3D. This rule beats every other line here. Before showing anything:
  put its screenshot next to one of the level (docs/style/game.png) and ask whether it is one game. Polish what exists; do not replace it.
  And not over-pixelated either (the user, same day: "don't pixelate that much, just make sure everything is good and stylized"): the level's own fine
  pixel size, clean painted tones, a firm dark line. The menu hall uses `drawn` in its Grade (src/ui/menus/scene/post.ts, uPaint).
- **Crafting tables** (docs/style/ui-workbench.png): the painted benches (tools/blender/ui/cr_*.py) through the close-up pixel pass, a
  cool key and a warm desk lamp; no backpack; the unit's own blocky gloves and plain yellow sleeve.
  Metal is one clean tone with worn edges (tools/blender/ui/unblotch.py), never patches.
- **The health check is a small window over the live game, like Project Zomboid's** (src/ui/body/healthPanel.ts, docs/style/ui-health.png; the user, 2026-12-27, on
  a painted exam room: "what is hospital room or something, remove that bs, make game feel more like zomboid, realistic"). It is also in the
  watch's Status program, the same view (HealthView); the window is the quick way. Never a
  separate room or camera for a routine thing: the world goes on, the unit does the work where it stands as a timed action. The
  body with its real wounds, the hurt parts and how they stand, what can be done and with what. Wounds go through bleeding,
  dressed, soaked, stitched, scar (src/survival/wounds.ts). Close-up surfaces (src/craft/fpTex.ts) are one even coat, no patches.
- **First-person hands are the unit's own blocky hands** (src/fp/handRig.ts, glovePaint.ts; the user, 2026-12-27, on a scanned smooth
  glove: "hands make it the same blocky hands bro"): faceted fingers, the glove it wears in the level, painted in pixels, one even
  coat, under the same stepped light as the table. Never a scan, never smooth, never other gloves put on for a job.
- **The inventory is a 2D pixel-art window over the live game** (src/ui/inventory.ts, src/ui/pack/packWindow.ts, docs/style/ui-pack.png; the user, 2026-12-27:
  "no have more 2d ui, 2d pixel art detailed stylized"): worn gunmetal cabinets with bolted octagonal sockets, black bays and brass ends, out of the organ
  machine's own kit (tools/blender/ui/packui.py). Never a tile grid, never a first-person bag, never olive green panels.
- **Never model a backpack, or any soft or complex thing, from boxes and tubes.** Four in a row were rejected ("ass", "ugly ass style"). Take a real finished
  model with a free licence (CC0 or CC BY, credited in CREDITS.md and src/ui/menus/credits.ts), dye it, render its bare paint with no light
  (tools/blender/ui/packreal.py) and let the icons' drawn finish (stylepass.py) light it: flat tones, crisp pixels, one dark line ("make it more pixel art,
  the model is good now"). **Then it is painted with texture** (texpass.py; the user, same day, on flat clean
  steel and a pale grey pack: "make the ui textured pixel art, the salt white back looks so ass"): gunmetal in nine tones with a dithered grain, a pressed
  seam, dirt run down from the bolts, small torn rust chips, a ribbed dark mat in the bays, like the hotbar's metal; canvas dark with a weave. Never flat
  vector grey, never pale or white. The same pack, cut to low poly, is what the unit wears on its
  back (tools/blender/item_iron_cube.py, src/entities/wornPack.ts): a plain pale box on its back was the "salt white" thing. Hand painted pictures (a glove, a rucksack) were rejected too. For a new icon, look first among what already passed.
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
- The hotbar is the user's: never redesign it. The backpack is the 2D window described above. Change either only when the user asks.
