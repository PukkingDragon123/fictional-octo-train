# Core loop and the Archive (design, round 40 on)

The user's brief: simple loop, rewarding, risky, always unlocking something; "remove the overcomplicated stuff".
Every system below serves this loop. If a mechanic does not, it is hidden or removed.

## The loop
1. **Go in.** 2. **Do things:** loot valuables, photograph inhabitants, finish quests, build a base.
3. **Get out, or die.** 4. **Cash in:** valuables pay money, discoveries and quests pay research points.
5. **Spend:** research points open cells in the Archive. 6. **Go deeper** with the new thing.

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

## The Archive (the skill tree)
A mega archive: an endless wall of small lit backrooms rooms, seen eye level from the front like a doll's house
(never an isometric cutaway), running off in every direction into fluorescent haze: yellow wallpaper, carpet, humming
troughs, pipes, ladders, vents and doorways linking room to room. The first room is in the middle. The player flies
along it (drag, wheel, WASD, inertia) and dives into a room. **Each cell is an animated scene of what it is**, in 3D,
in the game's pixel look: a unit suturing, a press stamping, a creature pacing behind glass.
- **Not linear.** A web, not rows: a cell opens when ANY linked neighbour is open. Loops and shortcuts between wings.
- **Upgrade cells:** pay RP. The old nodes are bundled: one cell opens a set of old node keys (`hasUnlock` still works).
- **Quest cells:** a deed, not a price ("Build a powered camp"). Progress counts by itself in the field; when done the
  room's light turns and the player claims it here: money, RP, and whatever is behind the door.
- **Creature cells (the codex):** a dark room until the inhabitant is met. Three photographs develop its file:
  1 the name and what it is, 2 its rule and what it does, 3 its weakness, a perk against it, and RP. The live creature
  moves in its room; every photo the player took hangs on the wall.
- States read by light alone: open = lit and moving; reachable = flickering, half lit; unreachable = dark shape; ready to
  claim = the light swells and the door knocks. No text labels on the wall; a name floats up on the cell in focus.

## Look
Props, creatures and UI objects are built in Blender (tools/blender), low poly with pixel-art textures.
