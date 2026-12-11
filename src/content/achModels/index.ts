// THE ACHIEVEMENT MODELS (round 34): one bespoke 3D model per Steam achievement (src/platform/achievementDefs.ts),
// built from the kit (kit.ts), never from the game's item, hub or node meshes; rendered and finished as pixel art
// by the studio (studio.ts, pixel.ts) into steam/icons/ (scripts/steam-ach.mjs --icons). They are Steam's alone:
// the game shows no achievement anywhere.
import type { AchModel } from './kit';
import { CRAFT } from './craft';
import { INHAB } from './inhab';
import { GATE } from './gate';
import { HOTEL } from './hotel';
import { UNIT } from './unit';
import { LAB } from './lab';
import { FIELD } from './field';
import { PRESS } from './press';
import { SECRET } from './secret';

export const ACH_MODELS: Record<string, AchModel> = { ...CRAFT, ...INHAB, ...GATE, ...HOTEL, ...UNIT, ...LAB, ...FIELD, ...PRESS, ...SECRET };
export const achModel = (api: string): AchModel | undefined => ACH_MODELS[api];
