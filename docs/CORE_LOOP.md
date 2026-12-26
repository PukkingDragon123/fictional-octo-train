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
The user: "Archive is part of the skill tree. Skill tree is like a cool whole scene with nodes on the right."
- **The screen is one live scene.** The chosen node's room fills the screen, acted out in 3D in the game's pixel look:
  a unit suturing, a press stamping, a turret firing, a creature pacing. Choosing another node flies the camera through
  the great building of rooms to that node's room. No wall-of-rooms map to steer around; the building is the journey.
- **The tree stands on the right**, over the scene, and reads like a real game's skill tree: one branch at a time, from the
  top down in rows, straight steel pipes from node to node, current running in the open ones. Each node is ONE finished
  object (tools/blender/tree/node.py, from CC0 models), never shapes put together, in a turned steel ring that fills with
  light: held to open, a quest's count, a creature's three photographs. No boxes, padlocks, dots or label spam.
- **Everything on the screen is 3D**: letters cut from metal, the two counters, the way out, the pages. No flat overlay.
- **Branches:** Unit, Combat, Building, Crafting, Lab, Quests, and **the Archive**: the inhabitants' files, one node per
  creature, opened by meeting it and by three photographs.
- **The chosen node** says its name, plainly what it does, its price, and is opened by holding: the scene erupts.
- A node opens when ANY linked neighbour is open. Upgrades cost RP; quests are deeds, claimed here for money, RP and
  what lies behind; creature files take three photographs (what it is; its rule; its weakness, a perk and RP).

## Building
- **The blueprint** (B): the world turns to drafting paper; pieces float as 3D models by category. The chosen piece shows
  a detailed drawing of itself, what it does, and what it needs.
- **You bring the materials to it.** Placing a piece only draws it on the floor. It stays there as a site, showing what
  it still needs; carry the materials over and put them in, in as many trips as it takes. Nothing teleports from storage.
- **Then you build it by hand:** a short skill check in the piece's own trade (hammer on the beat, run the weld along the
  seam, turn the bolt home, land the wire). Good hands: faster and sturdier. Bad hands: slower, never lost materials.

## Look
Props, creatures and UI objects are built in Blender (tools/blender), low poly with pixel-art textures.
