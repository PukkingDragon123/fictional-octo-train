// THE COLOURS OF THE WRIST UNIT'S COMPUTER (desk.ts): worn office grey, paper, and light on black glass.
/** the grey: its face, its two lights, its two shadows, what is printed on it, and paper */
export const W = { face: '#949182', hi: '#d6d2bf', lt: '#b0ad9c', sh: '#5c5a4d', dk: '#1c1b16', ink: '#0a0906', dim: '#46443a', paper: '#bdb89f', rule: '#a39e86', pick: '#14492c', pickInk: '#eaffdc' };
/** light on black glass (Settings turns it amber) */
export const PH = { bg: '#04100a', grid: '#0a2415', line: '#1c5a35', dim: '#3c9a5e', mid: '#5fd488', ink: '#a4ffbe', hot: '#e6ffe6', red: '#ff5a3a', gold: '#ffc14a' };
const GREEN = { ...PH }, AMBER = { bg: '#120a02', grid: '#2a1804', line: '#6a4210', dim: '#b07420', mid: '#e09c34', ink: '#ffd27a', hot: '#fff0cc', red: '#ff5a3a', gold: '#fff0b0' };
export const phosphor = (amber: boolean) => { Object.assign(PH, amber ? AMBER : GREEN); };
/** the room a program has inside its window */
export const VIEW = { x: 66, y: 25, w: 438, h: 252 };
