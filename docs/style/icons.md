# Icons: no stock pictures

The user, 2026-12-26: "the compass, never ever use the default compass, make it like a camping / industrial compass. That's a
common AI mistake, with these stupid icons that don't fit the game. Recheck for these."

**The test:** if the picture could sit in any mobile game's icon pack, it is wrong. An icon is a particular object somebody at
the Institute, or a unit in the Backrooms, would hold: used, made of real steel, bakelite, canvas, paper, glass, with the wear of
its use. No gold trim, cartoon arrows, stars, hearts, gems, $ signs, treasure boxes, checks or speckles in the texture.
An icon no code uses is deleted, not remade.

## How they are made (2026-12-27, all 121 drawn anew; docs/style/ui-icons.png)
1. `tools/blender/ui/itemicons.py` renders each thing's paint under plain white light, which way it faces and its parts, to
   `$OUT/raw`. `ITEM`: which in-game item an icon is; `RIG`: the real unit, photographed by `scripts/iconPoses.mjs`; the wounds are
   modelled there; `iconset4.py` holds the watch's programs and what used to be gilt; `THIN` thickens long tools.
2. `itemicons_pack.py` draws them (`stylepass.py`: a few materials, a five tone ramp each, a pixel is whatever fills most of it, lone
   specks removed, one dark line) and writes the sheets: 16, 20, 32, 48, 72, and 108 for the cabinet.
3. `BLENDER_PY=... node scripts/uiModels.mjs -` refreshes the hashes. `src/ui/kit/ails.ts` says which icon stands for which complaint.
To change the look, edit stylepass.py and run step 2 only.
