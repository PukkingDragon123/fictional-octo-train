// WHAT GLOWS (round 45): the colours of every tube and lit window in the Institute's equipment: a cold grey-white phosphor
// (or the amber one, the "Tube" setting), and the warm light behind keys and in value windows.
import { uiSettings } from '../menus/settings';

export interface Phosphor { bg: string; deep: string; line: string; dim: string; mid: string; text: string; hot: string }
export const COLD: Phosphor = { bg: '#0a1215', deep: '#05090b', line: '#1d343c', dim: '#4d7682', mid: '#8fc3cf', text: '#e6f4f2', hot: '#ffc25e' };
export const WARM: Phosphor = { bg: '#140c05', deep: '#0a0602', line: '#3d2710', dim: '#8a5c26', mid: '#e09a40', text: '#ffe6b8', hot: '#fff3d6' };
export const phosphor = (): Phosphor => (uiSettings().theme === 'amber' ? WARM : COLD);
/** a filament behind smoked glass: values in their windows, the lit words */
export const LIT = '#ffb95a', LIT_DIM = '#6b4417', BONE = '#ece4cf', INKD = '#1c1916', REDL = '#ff5a3c';
/** the wrist terminal's own switch reaches the projector too */
export const phosphorAmber = (): boolean => { try { return localStorage.getItem('band.phos') === 'amber'; } catch { return false; } };
