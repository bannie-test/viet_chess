// The three sets of pieces and boards, and the names of their two sides.

import { resultText, t } from './i18n.js';

export const MATERIALS = {
  dongho: {
    name: 'Đông Hồ', sides: { w: 'son', b: 'cham' }, names: { w: 'Son', b: 'Chàm' }, shadow: 0x3a1d10, lastMove: 0x35689a,
    board: { ink: '#1d1714', frame: '#2a120d', trim: '#b98a3c', label: '#fff3d6', dark: '#c98a35', light: '#f6e8c4', side: '#6e1a10', outline: 0x1d1714 },
  },
  gom: {
    name: 'Gốm', sides: { w: 'lam', b: 'nau' }, names: { w: 'Lam', b: 'Nâu' }, shadow: 0x24384a, lastMove: 0xd9912f,
    board: { ink: '#1B3474', frame: '#1B3474', trim: '#8fa8d8', label: '#ffffff', dark: '#9DBAD8', light: '#F2F4EC', side: '#14285C', outline: 0x0f1f49 },
  },
  sonmai: {
    name: 'Sơn mài', sides: { w: 'do', b: 'den' }, names: { w: 'Đỏ', b: 'Đen' }, shadow: 0x3a2010, lastMove: 0x35689a,
    board: { ink: '#1A0F0B', frame: '#1A1210', trim: '#b98a3c', label: '#ffefc9', dark: '#9C5A2A', light: '#F1E6CB', side: '#1A1210', outline: 0x5e120e },
  },
};

// How finished games and lessons name the sides; tell() turns it into what is on the board.
export const SIDE = MATERIALS.dongho.names;

// The names of the sides in the material and the language in use.
export const TEAM_NAME = { ...MATERIALS.dongho.names };

export function nameSides(material) {
  const { w, b } = MATERIALS[material].names;
  Object.assign(TEAM_NAME, { w: t(w), b: t(b) });
}

const SIDE_OF = Object.fromEntries(Object.values(MATERIALS).flatMap(({ names }) => [[names.w, 'w'], [names.b, 'b']]));
const ANY_SIDE = new RegExp(`(?<!\\p{L})(${Object.keys(SIDE_OF).join('|')})(?!\\p{L})`, 'gu');

// Lessons and finished games name the sides of one material, in Vietnamese. These give the text in the language
// in use, with the names of the sides on the board.
const withSides = (text, translate) => translate(text.replace(ANY_SIDE, (name) => `{${SIDE_OF[name]}}`))
  .replace(/\{([wb])\}/g, (all, side) => TEAM_NAME[side]);
export const tell = (text, values) => withSides(text, (words) => t(words, values));
export const tellResult = (text) => withSides(text, resultText);
