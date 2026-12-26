// WHERE THINGS ARE ON THE CONTROL CABINET (tools/blender/ui/system.py draws them there; page pixels, the middle 0, 0, y up)
export const BAY = { x: 0, y: -62, w: 616, h: 216 }, TUBE = { x: -232, y: 114, w: 118, h: 84 }, CARD = { x: -62, y: 154 }, BACK = { x: 268, y: 154 }, RESET = { x: 182, y: 154 }, WIDE = { w: 74, h: 26 };
export const KEY_X = (i: number) => -116 + i * 64.5, KEY_Y = 94, KEY = { w: 62, h: 54 };
/** a module's cell, and what is where on it */
export const MOD = { w: 88, h: 108, name: 41, mid: 4, win: -40 }, COLS = 7;
export const STRIP = { w: 102, h: 216, name: -95, winX: 28, win: -72, slotX: -14, slot: -23, run: 44, lampX: 28, lamp: -40, needle: 44, len: 39 }, FADER = { run: 66, y: -6, nameX: -24, winX: 62 };
/** the drawn keyboard: rows of [code, width in keys]; sixteen keys across, the arrows in its corner */
const k = (s: string): [string, number][] => [...s].map((c) => [/\d/.test(c) ? 'Digit' + c : 'Key' + c, 1]);
export const ROWS: [string, number][][] = [
  [['Backquote', 1], ...k('1234567890'), ['Minus', 1], ['Equal', 1], ['Backspace', 2], ['Delete', 1]], [['Tab', 1.5], ...k('QWERTYUIOP'), ['BracketLeft', 1], ['BracketRight', 1], ['Backslash', 1.5], ['PageUp', 1]],
  [['CapsLock', 1.75], ...k('ASDFGHJKL'), ['Semicolon', 1], ['Quote', 1], ['Enter', 2.25], ['PageDown', 1]], [['ShiftLeft', 2.25], ...k('ZXCVBNM'), ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 1.75], ['ArrowUp', 1], ['End', 1]],
  [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight', 1], ['MetaRight', 1], ['ControlRight', 1], ['ArrowLeft', 1], ['ArrowDown', 1], ['ArrowRight', 1]],
];
export const U = 34, V = 41, DECK = { x: -32 - 272, y: 82 }, MOUSE = { x: 271, y: -29 };
