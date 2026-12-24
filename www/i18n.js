// The language of the page. The texts are written in Vietnamese where they are used, and english.js
// holds the English for each of them, found by the Vietnamese text.

import { ENGLISH, ENGLISH_RESULTS } from './english.js';
import { PIECE_WORD, writeMove } from './spoken.js';

let current = 'vi';
export const language = () => current;

// choice: 'vi', 'en', or 'may' for the language of the phone. Returns whether the language changed.
export function setLanguage(choice) {
  const next = choice === 'vi' || choice === 'en' ? choice : /^vi\b/i.test(navigator.language) ? 'vi' : 'en';
  const changed = next !== current;
  current = next;
  return changed;
}

// The text in the language in use, with each {name} replaced by values.name.
// An English text can also be a function of the values, for "1 move" and "2 moves".
export function t(text, values, texts = ENGLISH) {
  let found = current === 'en' ? texts[text] ?? ENGLISH[text] ?? text : text;
  if (typeof found === 'function') found = found(values);
  return values ? found.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) : found;
}
// The same for how a game ended, where some words read differently than on a button.
export const resultText = (text) => t(text, null, ENGLISH_RESULTS);

const LETTERS = { K: 'V', Q: 'H', R: 'X', B: 'T', N: 'M' };
export const localSan = (san) => (current === 'vi' ? san.replace(/[KQRBN]/g, (letter) => LETTERS[letter]) : san);

// type: 'k', 'q', 'r', 'b', 'n' or 'p'. within: the name does not begin the sentence.
export const pieceName = (type, within = false) => {
  const name = t(PIECE_WORD[type]);
  return within && current === 'en' ? name.toLowerCase() : name;
};

// A move in words, from a move object of chess.js.
export function moveText(move) {
  if (current === 'vi') return writeMove(move);
  if (move.isKingsideCastle()) return 'Castle kingside';
  if (move.isQueensideCastle()) return 'Castle queenside';
  const how = move.captured ? `takes ${pieceName(move.captured, true)} on` : 'to';
  const into = move.promotion ? `, becomes a ${pieceName(move.promotion, true)}` : '';
  return `${pieceName(move.piece)} ${move.from.toUpperCase()} ${how} ${move.to.toUpperCase()}${into}`;
}

// Remembers the texts written in the page itself, and returns a function that puts them in the language in use.
export function pageTexts(root) {
  const texts = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, text = node.data.trim();
    if (text && !node.parentElement.closest('script, [data-side]')) texts.push([text, (words) => { node.data = words; }]);
  }
  for (const name of ['aria-label', 'placeholder', 'alt']) {
    for (const el of root.querySelectorAll(`[${name}]`)) {
      const text = el.getAttribute(name);
      if (text) texts.push([text, (words) => el.setAttribute(name, words)]);
    }
  }
  texts.push([document.title, (words) => { document.title = words; }]);
  return () => {
    document.documentElement.lang = current;
    for (const [text, put] of texts) put(t(text));
  };
}
