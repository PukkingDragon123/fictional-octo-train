# Core loop and the Archive (design, round 40 on)

The user's brief: simple loop, rewarding, risky, always unlocking something; "remove the overcomplicated stuff".
Every system below serves this loop. If a mechanic does not, it is hidden or removed.

## The loop
1. **Go in.** 2. **Do things:** loot valuables, photograph inhabitants, finish quests, build a base.
3. **Get out, or die.** 4. **Cash in:** valuables pay money, discoveries and quests pay research points.
5. **Spend:** research points open nodes in the skill tree. 6. **Go deeper** with the new thing.

## Two numbers only
- **Money ($):** things (print, shop, clone). Earned by selling and by quests.
- **Research points (RP):** upgrades. Earned by quests, photographs, discoveries, getting home alive.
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
  only what you carried is lost. The first run buys a node, a usual run after it about one more, a prize about three runs.
  No wall of luck: what a node or recipe needs can be found at the depth you can already reach, and a run of bad luck ends.
- **Three ways to a recipe**: a node, a find taken apart at the research table, a sheet found in the world. The book shows the
  shape of what is missing and which of the three will give it.
- **An unlock is an event**: the thing itself comes out in front of you, it can be tried soon, and the next goal is set.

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
- An injury is a real wound on the real rig: where it landed, what made it, how deep, and what it is doing now (bleeding,
  clotting, swollen, dirty, infected, stitched, scarred). It shows on the unit in the world, on the watch and at the table.
- It changes how the unit moves and works: a bad leg limps, a bad hand fumbles, blood loss greys the view.
- Treatment is physical and in order (stop the bleeding, clean, close, cover, rest), and a treated wound heals over days.

## Look
Props, creatures and UI objects are built in Blender (tools/blender), low poly with pixel-art textures.
