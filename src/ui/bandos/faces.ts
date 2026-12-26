// THE WRIST UNIT'S PAGES: their names and pictures, in the order of its keys (1 to 7).
import { iconCv } from '../kit/icons';
import type { PageFace } from './body3d';
export type PageKey = 'status' | 'map' | 'tasks' | 'mail' | 'shop' | 'skills' | 'settings';
export const PAGES: { key: PageKey; name: string; icon: string }[] = [
  { key: 'status', name: 'Status', icon: 'heart' }, { key: 'map', name: 'Map', icon: 'map' }, { key: 'tasks', name: 'Tasks', icon: 'clipboard' }, { key: 'mail', name: 'Messages', icon: 'letter' },
  { key: 'shop', name: 'Shop', icon: 'coin' }, { key: 'skills', name: 'Skills', icon: 'lattice' }, { key: 'settings', name: 'Settings', icon: 'switches' },
];
export const FACES: PageFace[] = PAGES.map((p) => ({ name: p.name, model: p.icon, icon: (s) => iconCv(p.icon, s) }));
