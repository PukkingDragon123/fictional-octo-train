# Icons: no stock pictures

The user, 2026-12-26: "the compass, never ever use the default compass, make it like a camping / industrial compass. That's a
common AI mistake, with these stupid icons that don't fit the game. Recheck for these."

**The test:** if the picture could sit in any mobile game's icon pack, it is wrong. An icon is a particular object somebody at
the Institute, or a unit in the Backrooms, would hold: used, made of real steel, bakelite, canvas, paper, glass, with the wear of
its use. No gold trim, cartoon arrows, stars, hearts, gems, $ signs, treasure boxes, checks or speckles in the texture.
An icon no code uses is deleted, not remade.

## How they are made (2026-12-26, all 116 redone; the first set, separate smooth objects, was rejected)
`tools/blender/ui/itemicons.py`: `ITEM` says which in-game item an icon is (its own model, public/models/bl); `RIG` are the unit doing
the thing, photographed in the game by `scripts/iconPoses.mjs`; the wounds are modelled there as a torn hole in the yellow suit;
the rest still comes from iconset*.py. All of it is lit like the crafted items and goes through `itempass.py`.
`itemicons_pack.py` writes the sheets (16, 20, 32, 48, 72, and 108 for the cabinet), then `node scripts/uiModels.mjs -` the hashes.
`src/ui/kit/ails.ts` is the one list of which icon stands for which complaint.

## Still to be redone as a real item (they come from the older set)
play, key, scale, credit, gauge, lens (gilt or generic); blueprint (a scroll); siren, plug and joystick are fine.
