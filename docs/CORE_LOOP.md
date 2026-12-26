# Core loop and the Archive (design, round 40 on)

The user's brief: simple loop, rewarding, risky, always unlocking something; "remove the overcomplicated stuff".
Every system below serves this loop. If a mechanic does not, it is hidden or removed.

## The loop
1. **Go in.** 2. **Do things:** loot valuables, photograph inhabitants, finish quests, build a base.
3. **Get out, or die.** 4. **Cash in:** valuables pay money, discoveries and quests pay research points.
5. **Spend:** research points open nodes in the skill tree. 6. **Go deeper** with the new thing.

## Two numbers only
- **Money ($):** things (print, shop, clone). Earned by selling and by quests.
- **Research points (RP):** upgrades. Earned by quests, photographs, discoveries, and the pay slip at the end of a run.
- An Archive cell costs RP and nothing else. No matter, freight, trade level or requirement quest on top of a price.
- Trades still level by doing, quietly, as a small passive bonus. They never gate anything. Scan DATA is never shown.
- One list of goals: quest cells. Contracts and requirement quests become quest cells; no parallel tracks on screen.

## Death
- You lose everything you carried. Your body stays where it fell, holding all of it.
- The world stays: same seed, same bases, same doors. The next unit wakes at your base's bed, else the last checkpoint,
  else the entrance. Checkpoints are wake-up points, not rewinds.
- The map marks every body and every base. Walk back, kneel, take it all. Up to three bodies are kept.
- Something may be waiting at the body: the longer you leave it, the likelier.

## The skill tree
The user, 2026-12-26: "make it like real skill tree ... but way way more cool and detailed", with a picture of a classic
action RPG's tree; "background show cinematic backroom levels ... it's just a background; the showing that action have screen
show you doing or 3d hologram instead".
- **The tree fills the screen.** Each family of skills is a named row running left to right; a row branches off the node in
  another row that leads to it, by straight pipes that turn at right angles and carry light where they are open. Behind it
  a huge faint machine or emblem of the Institute turns slowly.
- **A node is an ornate socket**: an industrial frame of worn steel and brass with a lamp on top and a small plate below (its
  price, a quest's count, a creature's photographs), holding ONE finished object in the style of docs/style/ui-style.png,
  lit in its branch's colour when open, grey when not, chained and padlocked when out of reach. Opening it breaks the chain.
- **The background is a Backrooms level**, live, slow and cinematic (the lobby, the pools, the street, the tunnels ...),
  bright enough to be beautiful and quiet enough to read the tree over. It changes with the branch.
- **What a skill does plays on a device beside the tree**: an old screen or a hologram projector, showing the unit doing it (the
  acted scenes of round 43), with the name, one plain sentence, the numbers before and after, and the price.
- **Branches:** Unit, Combat, Building, Crafting, Lab, Quests, and **the Archive**: the inhabitants' files, one node per
  creature, opened by meeting it and by three photographs.
- **The chosen node** is opened by holding: the chain breaks, the current runs on, its neighbours wake.
- A node opens when ANY linked neighbour is open. Upgrades cost RP; quests are deeds, claimed here for money, RP and
  what lies behind; creature files take three photographs (what it is; its rule; its weakness, a perk and RP).

## Progression
The user, 2026-12-26: "make progression feel more fair and exciting, unlock new functions, crafting recipes, very cool
progression, unlock new things, cool stuff".
- **Every node hands over something new to do**: a tool, a move, a recipe, a piece, a table, a room, a way to a new place. A bare
  percentage is never a node; where a number belongs, it comes along with the thing.
- **Each row climbs to a prize** worth walking towards, visible from the first day behind its chain: a function that changes how
  the game is played.
- **Fair**: every run moves you on. What you learned (photographs, scans, deeds, finds taken apart) is paid even when you die;
  only what you carried is lost. The first run buys two nodes, a usual run after it about two, the first prize comes in run
  3 or 4 and one more about every third run, the whole tree in about fifty.
  No wall of luck: what a node or recipe needs can be found at the depth you can already reach, and a run of bad luck ends.
- **Three ways to a recipe**: a node, a find taken apart at the research table, a sheet found in the world. The book shows the
  shape of what is missing and which of the three will give it.
- **An unlock is an event**: the thing itself comes out in front of you, it can be tried soon, and the next goal is set.

As built (round 50):
- **What a node gives** is one table, `src/game/archive/gives.ts`: recipes, pieces, a tool, or a function (`fn`), and the
  sentence that says it. A function asks `hasNode('<cell>')`; a fitted limb asks `limbDoes(p, '<part>')`. The functions
  themselves: `src/game/fn`, `src/game/depart.ts` (the questions before the door), `src/survival/limbDo.ts`.
- **`soon`** marks a node whose function is not built: dark, shut, and it says so. Twelve now. Never promise in its place.
- 90 upgrades cost 1562 RP together, 8 to 16 along a row, 32 to 50 for the prize at its end.
- **The pay slip** (`src/game/payslip.ts`) is paid for every run, dead or alive: rooms, money sold, nights, a level never
  walked before (2), home (6), and a floor of 8 for the first run and for any that lasted ten minutes. Besides it only
  photographs, quest cells, the first scan and the first sample of a kind and a find of a new kind pay RP.
- **The book** (`src/game/book.ts`) belongs to the profile, not the unit. 17 recipes are known from the start, 96 are plain
  handwork, 104 wait in nodes, 27 in finds, 9 on sheets.
- **No bad luck**: a sheet or tube always has a page that is missing (`src/craft/pages.ts`), the first level below the Lobby
  has one for certain in every run, and every third find with nothing left to teach gives a page after all.
- **The gate** dials a level a unit came home from alive, or walked into three times.
- **One list of goals**: 48 quest cells. The old field quests are gone; the story's own chains are not.
- `scripts/archivecheck.mjs` refuses a node with only a number, a function asked for nowhere, a recipe or a piece without a
  source, and a source deeper than its node's reach. `scripts/walkProgress.mjs` tries every function in the game.

## Building
- **The blueprint** (B): the world turns to drafting paper; pieces float as 3D models by category. The chosen piece shows
  a detailed drawing of itself, what it does, and what it needs.
- **You bring the materials to it.** Placing a piece only draws it on the floor. It stays there as a site, showing what
  it still needs; carry the materials over and put them in, in as many trips as it takes. Nothing teleports from storage.
- **Then you build it by hand:** a short skill check in the piece's own trade (hammer on the beat, run the weld along the
  seam, turn the bolt home, land the wire). Good hands: faster and sturdier. Bad hands: slower, never lost materials.

## Crafting by hand
- Every table is first person and close: the work fills the view, the hands are in it, the camera leans in for each step.
- Every step is a small game of its own with its own designed 3D gauge or tool on the screen (the nail and the hammer, the
  seam and the iron, the thread and the needle, the pour and the line on the glass), different from table to table, readable
  without a word of help, and rewarding: a better result for good hands, never lost materials.

## Wounds

The health check (src/ui/body/health3d.ts), which the life bars' monitor opens, still has the rejected green tiled room with
camouflage blotches: it is rebuilt in this round, lit like the control hall.
- An injury is a real wound on the real rig: where it landed, what made it, how deep, and what it is doing now (bleeding,
  clotting, swollen, dirty, infected, stitched, scarred). It shows on the unit in the world, on the watch and at the table.
- It changes how the unit moves and works: a bad leg limps, a bad hand fumbles, blood loss greys the view.
- Treatment is physical and in order (stop the bleeding, clean, close, cover, rest), and a treated wound heals over days.

## Look
Props, creatures and UI objects are built in Blender (tools/blender), low poly with pixel-art textures.
