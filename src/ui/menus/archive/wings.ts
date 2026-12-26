// THE ARCHIVE'S DISTRICTS (round 41): what each wing is built of and how it is lit. Data only.
import type { Wing } from '../../../game/archive/cells';
import type { Skin } from './skins';
/** a wing's light: its tubes, the air, what falls from behind, a lamp of its own */
export interface RoomLook { tube: number; tubeK: number; amb: number; ambK: number; back: number; prac?: { at: [number, number, number]; color: number; k: number; r: number } }

export interface WingLook {
  /** wall bands from the floor up: [height, surface, tint] */
  wall: [number, Skin, number][];
  floor: [Skin, number]; ceil: [Skin, number];
  /** the cut through its walls and slabs, the bright edge round its rooms */
  cut: [Skin, number]; trim: number;
  lamp: 'troffer' | 'strip' | 'pendant' | 'cage';
  light: RoomLook;
  back: ('hall' | 'window' | 'vent' | 'none')[];
}
const L = (tube: number, tubeK: number, amb: number, ambK: number, back = 1): RoomLook => ({ tube, tubeK: tubeK * 0.36, amb, ambK: ambK * 0.42, back });
export const WING: Record<Wing, WingLook> = {
  core: { wall: [[0, 'wallpaper', 0xffffff]], floor: ['carpet', 0xffffff], ceil: ['ceiling', 0xffffff], cut: ['core', 0xffffff], trim: 0xe8cc70, lamp: 'troffer', light: L(0xfff3d6, 1.15, 0xf0dca4, 0.34), back: ['hall', 'window', 'hall'] },
  field: { wall: [[0, 'wallpaper', 0xf4e8c8], [1.0, 'wallpaper2', 0xffffff]], floor: ['carpet', 0xe8dcb8], ceil: ['ceiling', 0xf4ecd0], cut: ['core', 0xe8dcc0], trim: 0xd8b85a, lamp: 'troffer', light: L(0xfff2d0, 1.1, 0xecd498, 0.32), back: ['hall', 'window', 'hall', 'window'] },
  yard: { wall: [[0, 'paint', 0x6a7a74], [1.15, 'brick', 0xc4c4c4]], floor: ['floor', 0xe0c8b0], ceil: ['corrugated', 0xb09a88], cut: ['brick', 0xd8b8a0], trim: 0xb85a3a, lamp: 'cage', light: L(0xffe8c8, 1.35, 0xc8a890, 0.36), back: ['window', 'vent', 'hall'] },
  ward: { wall: [[0, 'tile', 0xe4fff4], [1.5, 'paint', 0xc4e4da]], floor: ['tile', 0xc0dcd4], ceil: ['ceiling', 0xe8f8f0], cut: ['core', 0xd0dcd4], trim: 0x9ae0d0, lamp: 'strip', light: L(0xe4fff4, 1.25, 0x9ad8cc, 0.36), back: ['window', 'window', 'hall'] },
  works: { wall: [[0, 'panel', 0x8a96a0], [1.1, 'corrugated', 0xc0ccd4]], floor: ['concrete', 0xc8c8c4], ceil: ['corrugated', 0x9aa4aa], cut: ['core', 0xc0c4c8], trim: 0xe0a030, lamp: 'strip', light: L(0xe8f0ff, 1.1, 0x90a8c8, 0.3), back: ['window', 'vent', 'hall'] },
  camp: { wall: [[0, 'planks', 0xc8c4b4], [1.9, 'insulation', 0xe0d8d4]], floor: ['planks', 0xa09a8c], ceil: ['planks', 0x9a7c58], cut: ['insulation', 0xe8c0a0], trim: 0xe09048, lamp: 'cage', light: L(0xffe6c0, 1.3, 0xc8a078, 0.36), back: ['hall', 'none', 'window'] },
  garden: { wall: [[0, 'planks', 0x8aa070], [0.9, 'tile', 0xd0ecc0]], floor: ['soil', 0xffffff], ceil: ['mesh', 0xa8c0a0], cut: ['soil', 0xc0b090], trim: 0x8ad070, lamp: 'strip', light: L(0xf0ffe0, 1.2, 0x9ad070, 0.36), back: ['window', 'window', 'window', 'hall'] },
  kitchen: { wall: [[0, 'tile', 0xffe4cc], [1.4, 'paint', 0xf0d0a8]], floor: ['checker', 0xffffff], ceil: ['ceiling', 0xfff0dc], cut: ['brick', 0xe8d0b8], trim: 0xf0a080, lamp: 'pendant', light: L(0xffdca8, 1.25, 0xf0a870, 0.34), back: ['window', 'hall', 'vent'] },
  mind: { wall: [[0, 'panel', 0x8a80b8], [1.2, 'paint', 0xb8b0e0]], floor: ['floor', 0xb0a8d0], ceil: ['ceiling', 0xd8d4f4], cut: ['core', 0xb8b4d0], trim: 0xb09af0, lamp: 'strip', light: L(0xe0d8ff, 1.15, 0x8a78d8, 0.36), back: ['window', 'hall', 'vent'] },
  hardware: { wall: [[0, 'panel', 0x7aa0b8], [1.3, 'panel', 0xc0d8e4]], floor: ['floor', 0xa8c0cc], ceil: ['panel', 0x8aa0ac], cut: ['core', 0xb0c0c8], trim: 0x6ac0f0, lamp: 'strip', light: L(0xd4f0ff, 1.2, 0x68a8d0, 0.34), back: ['window', 'vent', 'hall'] },
  leash: { wall: [[0, 'concrete', 0xc8a8b4], [2.0, 'mesh', 0xe0b8c8]], floor: ['concrete', 0xb09aa0], ceil: ['corrugated', 0xa08890], cut: ['core', 0xc8b0b8], trim: 0xe070b0, lamp: 'cage', light: L(0xffd8d0, 1.2, 0xc06a90, 0.32), back: ['window', 'hall', 'vent'] },
  house: { wall: [[0, 'wood', 0xc09468], [1.1, 'paint', 0xb8ccb0]], floor: ['checker', 0xe8f0e0], ceil: ['ceiling', 0xffffff], cut: ['core', 0xe0e0d0], trim: 0xf0ecd8, lamp: 'pendant', light: L(0xfff4dc, 1.25, 0xc8d0a8, 0.36), back: ['window', 'hall', 'hall'] },
  vault: { wall: [[0, 'wood', 0xa87850], [1.0, 'damask', 0xffe0d0]], floor: ['carpet', 0xd08070], ceil: ['wood', 0x8a6444], cut: ['brick', 0xc8a890], trim: 0xe0b060, lamp: 'pendant', light: L(0xffd49a, 1.3, 0xd08048, 0.32), back: ['hall', 'window', 'none'] },
  menagerie: { wall: [[0, 'pool', 0xb0d4c4], [1.3, 'concrete', 0xb8ccbc]], floor: ['concrete', 0xb0c0ac], ceil: ['concrete', 0x98a898], cut: ['core', 0xb8c4b4], trim: 0x70c0a0, lamp: 'strip', light: L(0xe6fff4, 1.3, 0x90c8ae, 0.42), back: ['window', 'vent', 'window', 'none'] },
};
