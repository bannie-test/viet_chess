// Turns spoken Vietnamese into a chess move, and moves into words. Nothing here touches the page.
//
// The rule that matters most: a move is only `sure` when every word is understood, the position allows
// exactly one such move, and no other legal move sounds nearly the same. Recognisers mix up the names of
// letters ("giê" comes out as "C") and "ba" with "bảy". In all other cases the caller has to ask,
// whatever the settings say.

export const PIECE_WORD = { k: 'Vua', q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', p: 'Tốt' };

// Every word that can be heard, with what it can mean. The first list is clear, the second is loose.
// Meanings: a piece 'P:n', a file 'F:e', a rank 'R:4', or one of the signs below.
const TAKE = 'X', CASTLE = 'O', SHORT = 'SHORT', LONG = 'LONG', TURN_INTO = '=', FILLER = '';
const CLEAR = {
  'P:k': 'vua', 'P:q': 'hậu', 'P:r': 'xe', 'P:b': 'tượng', 'P:n': 'mã', 'P:p': 'tốt',
  'F:a': 'a á anh', 'F:b': 'b bê bi bờ bình', 'F:c': 'c xê cê cờ cường', 'F:d': 'd đ đê đờ dũng', 'F:e': 'e ê em',
  'F:f': 'f ép phờ ép-phờ phúc', 'F:g': 'g giê gờ giang', 'F:h': 'h hát hắt hờ hoa',
  'R:1': '1 một mốt', 'R:2': '2 hai', 'R:3': '3 ba', 'R:4': '4 bốn tư', 'R:5': '5 năm lăm', 'R:6': '6 sáu', 'R:7': '7 bảy bẩy', 'R:8': '8 tám',
  [TAKE]: 'ăn bắt lấy x', [CASTLE]: 'nhập-thành', [SHORT]: 'ngắn gần', [LONG]: 'dài xa',
  [TURN_INTO]: 'phong phong-cấp phong-thành',
  [FILLER]: 'đến tới lên xuống qua sang vào ra từ ở về thành ô cột hàng quân con cho tôi mình là chiếu chiếu-hết chiếu-tướng nhé nha ạ -',
};
const LOOSE = {
  'P:q': 'hầu hẩu', 'P:r': 'xẻ xé xế', 'P:b': 'tường tương tướng', 'P:n': 'ma má mả mà', 'P:p': 'tót tút tốc',
  'F:a': 'à ả ây', 'F:b': 'bé bế bề bể bị bơ', 'F:c': 'xe si xi xế sê kê cơ', 'F:d': 'dê đi đề để đế đẻ dờ di de zê', 'F:e': 'i ề ế é è',
  'F:f': 'áp ắp ếp ph phê phơ', 'F:g': 'dê gi ghê chi ghi giờ ghế', 'F:h': 'hách hạt hắc hất ếch hếch hớ',
  'R:1': 'mụt', 'R:2': 'hài hại', 'R:3': 'bà bá', 'R:4': 'bón bồn bổn', 'R:5': 'nằm nắm nam lắm', 'R:6': 'sau', 'R:7': 'bay bày', 'R:8': 'tam tạm',
  [FILLER]: 'đi',
};
const MEANINGS = new Map(); // word -> [[meaning, clear]]
for (const [list, clear] of [[CLEAR, true], [LOOSE, false]]) {
  for (const [meaning, words] of Object.entries(list)) {
    for (const word of words.split(' ')) MEANINGS.set(word, [...(MEANINGS.get(word) ?? []), [meaning, clear]]);
  }
}
// "đi" between a piece and a square is how moves are said, so as a filler it is clear
MEANINGS.set('đi', [[FILLER, true], ['F:d', false]]);

// 'Mã đến F3.' -> ['mã', 'đến', 'f', '3']
function words(text) {
  return text.normalize('NFC').toLowerCase()
    .replace(/nhập thành/g, ' nhập-thành ')
    .replace(/phong (cấp|thành)( thành)?/g, ' phong-cấp ')
    .replace(/chiếu (hết|tướng|bí)/g, ' chiếu-hết ')
    .replace(/ép phờ/g, ' ép-phờ ')
    .replace(/cánh vua/g, ' ngắn ').replace(/cánh hậu/g, ' dài ')
    .replace(/([a-hđ])(?=\d)|(\d)(?=[\p{L}\d])/gu, '$& ')
    .replace(/[.,;:!?"'()–—]/g, ' ').replace(/(\d)\s*-\s*/g, '$1 ')
    .split(/\s+/).filter(Boolean);
}

// The sentence with each word given one meaning, for every combination that makes sense as chess.
const SENTENCE = /^(?:P(?::(\w)) )?(?:F:(\w) )?(?:R:(\d) )?(?:(X) (?:P:(\w) )?)?(?:F:(\w) R:(\d) )?(= )?(?:P:(\w) )?$/;

function readings(text) {
  const list = words(text);
  if (!list.length || list.length > 16) return [];
  let partial = [{ signs: [], sure: true }];
  for (const word of list) {
    const meanings = MEANINGS.get(word);
    if (!meanings) return []; // an unknown word may be the important one
    partial = partial.flatMap(({ signs, sure }) => meanings.map(([meaning, clear]) => ({ signs: meaning ? [...signs, meaning] : signs, sure: sure && clear })));
    if (partial.length > 512) return [];
  }
  return partial.flatMap(({ signs, sure }) => {
    if (signs.includes(CASTLE)) {
      const rest = signs.filter((sign) => sign !== CASTLE);
      if (rest.length > 1 || (rest[0] && rest[0] !== SHORT && rest[0] !== LONG)) return [];
      return [{ sure, castle: rest[0] ?? 'ANY' }];
    }
    const found = SENTENCE.exec(signs.map((sign) => sign + ' ').join(''));
    if (!found) return [];
    let [, piece, file, rank, take, victim, toFile, toRank, into, promotion] = found;
    if (!toFile) {
      // the only square said is where the piece goes, not where it stands
      if (file && rank && !take && !victim) [toFile, toRank, file, rank] = [file, rank];
      else if (!victim) return [];
    }
    if (into && !promotion) return [];
    return [{ sure, piece, file, rank, take: !!take, victim, to: toFile && toFile + toRank, promotion }];
  });
}

function fits(reading, move) {
  const castling = move.isKingsideCastle() ? SHORT : move.isQueensideCastle() ? LONG : null;
  if (reading.castle) return !!castling && (reading.castle === 'ANY' || reading.castle === castling);
  return (!reading.piece || reading.piece === move.piece) &&
    (!reading.file || reading.file === move.from[0]) &&
    (!reading.rank || reading.rank === move.from[1]) &&
    (!reading.to || reading.to === move.to) &&
    (!reading.take || !!move.captured) &&
    (!reading.victim || reading.victim === move.captured) &&
    (!reading.promotion || reading.promotion === move.promotion);
}

const key = ({ from, to, promotion = '' }) => from + to + promotion;

/**
 * Finds the move in one sentence.
 * @param {string} text   what was heard
 * @param {import('./vendor/chess.js').Move[]} legal   chess.moves({ verbose: true })
 * @returns {{ moves: object[], sure: boolean, understood: boolean, clear: boolean }}
 *   moves: what it can be, best first; empty when it is no legal move.
 *   understood: it was a move, legal or not. clear: and no word had to be read loosely.
 */
export function readMove(text, legal) {
  let list = readings(text);
  // "xe b8" is a rook; that "xe" can also be the letter C does not make it doubtful
  if (list.some(({ sure, piece }) => sure && piece)) list = list.filter(({ sure, piece }) => sure || piece);
  const found = new Map(); // key -> { move, sure }
  let vague = false;
  for (const reading of list) {
    let moves = legal.filter((move) => fits(reading, move));
    if (reading.to && !reading.piece && !reading.file && !reading.rank && moves.length) {
      // a square alone means the pawn, as in written moves; but the name of another piece may have been lost
      const pawns = moves.filter((move) => move.piece === 'p');
      if (moves.length > pawns.length) vague = true;
      if (pawns.length) moves = pawns;
    }
    for (const move of moves) {
      const id = key(move);
      if (!found.has(id) || (reading.sure && !found.get(id).sure)) found.set(id, { move, sure: reading.sure });
    }
  }
  let all = [...found.values()];
  const clear = all.filter(({ sure }) => sure);
  const loose = clear.length < all.length;
  if (clear.length) all = clear; // a clear reading beats a loose one
  return { moves: all.map(({ move }) => move), sure: all.length === 1 && clear.length === 1 && !vague && !loose, understood: list.length > 0, clear: list.some(({ sure }) => sure) };
}

// --------------------------------------------------------------- likeness ---
const FILE_SOUND = { a: 'a', b: 'bê', c: 'xê', d: 'đê', e: 'e', f: 'ép', g: 'giê', h: 'hát' };
export const FILE_NAME = { a: 'Anh', b: 'Bình', c: 'Cường', d: 'Dũng', e: 'Em', f: 'Phúc', g: 'Giang', h: 'Hoa' }; // easier to tell apart
const RANK_SOUND = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám'];
const LETTER_SOUND = { ...FILE_SOUND, đ: 'đê', s: 'ét', v: 'vê', p: 'pê', t: 'tê', i: 'i', k: 'ca', l: 'lờ', m: 'mờ', n: 'nờ', x: 'xờ', r: 'rờ', y: 'i' };

// Beginnings, middles and ends of syllables that are easily taken for one another.
const LIKE = {
  onset: [['d', 'gi', 'r', 'v', 'đ', 'g'], ['x', 's', 'ch', 'tr', 'gi', 'd', 'c'], ['t', 'th', 'đ', 'c'], ['b', 'v', 'ph', 'p', 'm'], ['c', 'g', 'kh', 'h'], ['m', 'n', 'nh', 'ng', 'l'], ['h', 'kh', '']],
  nucleus: [['a', 'ă', 'â', 'ơ', 'e'], ['e', 'ê', 'i', 'iê', 'â'], ['o', 'ô', 'u', 'uô', 'â'], ['ư', 'ươ', 'ơ', 'u', 'uô']],
  coda: [['n', 'ng', 'nh', 'm'], ['t', 'c', 'ch', 'p'], ['', 'i', 'o', 'nh']],
};
const near = (part, a, b) => (a === b ? 0 : LIKE[part].some((group) => group.includes(a) && group.includes(b)) ? 0.4 : 1);

const SYLLABLE = /^(ngh|ng|nh|gh|gi|kh|ph|th|tr|ch|qu|[bcdđghklmnpqrstvx])?(.+?)(ng|nh|ch|[ncmpt]|[iyou])?$/u;
const parts = new Map();
function syllable(word) {
  if (parts.has(word)) return parts.get(word);
  const tone = word.normalize('NFD').match(/[\u0300\u0301\u0303\u0309\u0323]/)?.[0] ?? '';
  const plain = word.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC');
  let [, onset = '', nucleus, coda = ''] = SYLLABLE.exec(plain) ?? [null, '', plain, ''];
  onset = { k: 'c', q: 'c', qu: 'c', gh: 'g', ngh: 'ng' }[onset] ?? onset;
  nucleus = { y: 'i', ia: 'iê', yê: 'iê', ua: 'uô', ưa: 'ươ', oa: 'a', oă: 'ă' }[nucleus] ?? nucleus;
  coda = { y: 'i', u: 'o' }[coda] ?? coda;
  parts.set(word, { onset, nucleus, coda, tone });
  return parts.get(word);
}
// 0 for the same syllable, 1 for nothing in common
function unlike(a, b) {
  if (a === b) return 0;
  const x = syllable(a), y = syllable(b);
  return 0.4 * near('onset', x.onset, y.onset) + 0.35 * near('nucleus', x.nucleus, y.nucleus) + 0.15 * near('coda', x.coda, y.coda) + (x.tone === y.tone ? 0 : 0.1);
}

const isFiller = (word) => !!MEANINGS.get(word)?.some(([meaning, clear]) => clear && meaning === FILLER) || word === 'ăn';
const spell = (word) => (/^[1-8]$/.test(word) ? RANK_SOUND[word] : LETTER_SOUND[word] ?? word);

// How far what was heard is from what would have been said; 1 is a whole syllable wrong.
function distance(heard, said) {
  let row = [0];
  for (const { extra } of heard) row.push(row.at(-1) + extra);
  for (const choices of said) {
    const next = [row[0] + 0.8];
    heard.forEach(({ sound, extra }, i) => next.push(Math.min(row[i] + Math.min(...choices.map((word) => unlike(sound, word))), row[i + 1] + 0.8, next[i] + extra)));
    row = next;
  }
  return row.at(-1);
}

const sayings = new WeakMap(); // move -> the ways to say it
function waysToSay(move) {
  if (sayings.has(move)) return sayings.get(move);
  let list;
  if (move.isKingsideCastle()) list = ['nhập thành gần', 'nhập thành ngắn'];
  else if (move.isQueensideCastle()) list = ['nhập thành xa', 'nhập thành dài'];
  else {
    const name = PIECE_WORD[move.piece].toLowerCase(), into = move.promotion ? ` phong ${PIECE_WORD[move.promotion].toLowerCase()}` : '';
    const [from, to] = [move.from, move.to].map((square) => `${FILE_SOUND[square[0]]} ${RANK_SOUND[square[1]]}`);
    list = [`${name} ${to}`, `${name} ${from} ${to}`, `${from} ${to}`, `${name} ${FILE_SOUND[move.from[0]]} ${to}`].map((text) => text + into);
  }
  // a column can also be called by its name
  const names = Object.fromEntries(Object.entries(FILE_SOUND).map(([file, sound]) => [sound, [sound, FILE_NAME[file].toLowerCase()]]));
  sayings.set(move, list.map((text) => text.split(' ').map((word) => names[word] ?? [word])));
  return sayings.get(move);
}

// The legal moves that sound like the sentence, nearest first: [{ move, off }].
function soundsLike(text, legal) {
  const heard = words(text).flatMap((word) => word.split('-')).map((word) => ({ sound: spell(word), extra: isFiller(word) ? 0.05 : 0.7 }));
  if (!heard.length || heard.length > 16) return [];
  return legal.map((move) => ({ move, off: Math.min(...waysToSay(move).map((said) => distance(heard, said))) })).sort((a, b) => a.off - b.off);
}

const FAR = 0.95; // further off than this is something else altogether
const CLOSE = 0.3; // two moves nearer to each other than this can be mixed up

/**
 * Weighs all the guesses of the speech recogniser for one sentence, best guess first.
 * @param {string[]} guesses
 * @param {object[]} legal   chess.moves({ verbose: true })
 * @returns {{ moves: object[], sure: boolean, understood: boolean, text: string }}
 *   moves: what may be meant, likeliest first, none when it sounds like no legal move.
 *   understood: it was a move, but perhaps not a legal one.
 */
export function readGuesses(guesses, legal) {
  const read = guesses.map((text) => ({ text, ...readMove(text, legal) }));
  const first = read.findIndex(({ moves }) => moves.length);
  const understood = read.some((guess) => guess.understood);
  if (first < 0) {
    // nothing fits word for word: offer what sounds nearest, but stay close to a move that was plainly said
    const far = read[0]?.clear ? CLOSE : FAR;
    const all = new Map();
    for (const text of guesses) for (const { move, off } of soundsLike(text, legal)) if (off < far && off < (all.get(move) ?? Infinity)) all.set(move, off);
    const list = [...all].sort((a, b) => a[1] - b[1]);
    const moves = list.filter(([, off]) => off <= list[0][1] + 0.15).slice(0, 4).map(([move]) => move);
    return { moves, sure: false, understood, text: guesses[0] ?? '' };
  }
  const best = read[first];
  const ids = new Set(best.moves.map(key));
  const others = read.flatMap(({ moves }) => moves).filter((move) => !ids.has(key(move)));
  const alike = best.sure && soundsLike(best.text, legal).some(({ move, off }) => off < CLOSE && !ids.has(key(move)));
  return { moves: best.moves, sure: best.sure && first === 0 && !others.length && !alike, understood, text: best.text };
}

const YES = new Set('đi đúng rồi ừ ừm có phải được ok okê okay ô kê đồng ý chuẩn chính xác vâng dạ ạ nhé nha luôn xác nhận yes'.split(' '));
const NO = /(?<!\p{L})(không|khôg|hông|sai|hủy|huỷ|thôi|khoan|nhầm|đừng|chưa|dừng|no|bỏ)(?!\p{L})/u;

// The answer to "is this the move?": true, false, or null when it is neither.
export function readAnswer(guesses) {
  const answers = guesses.map((guess) => {
    const text = guess.normalize('NFC').toLowerCase().replace(/[.,!?]/g, ' ').trim();
    if (NO.test(text)) return false;
    const list = text.split(/\s+/).filter(Boolean);
    return list.length > 0 && list.every((word) => YES.has(word)) ? true : null;
  });
  if (answers.includes(false)) return answers[0] === true ? null : false; // the guesses disagree: ask again
  return answers[0] ?? null;
}

// ---------------------------------------------------------------- speaking ---
export const saySquare = (square) => `${FILE_SOUND[square[0]]} ${RANK_SOUND[square[1]]}`;

function phrase(move, square) {
  if (move.isKingsideCastle()) return 'Nhập thành gần';
  if (move.isQueensideCastle()) return 'Nhập thành xa';
  const how = move.captured ? `ăn ${PIECE_WORD[move.captured]}` : 'đến';
  const into = move.promotion ? `, phong ${PIECE_WORD[move.promotion]}` : '';
  return `${PIECE_WORD[move.piece]} ${square(move.from)} ${how} ${square(move.to)}${into}`;
}
export const writeMove = (move) => phrase(move, (square) => square.toUpperCase());
export const sayMove = (move) => phrase(move, saySquare);

// Sentences worth listening for, which some recognisers can be told beforehand.
export function likelyPhrases(legal) {
  const list = new Set(['đúng', 'không', 'nhập thành']);
  for (const { piece, from, to } of legal) {
    const name = PIECE_WORD[piece].toLowerCase();
    list.add(`${name} ${saySquare(to)}`).add(`${name} ${to}`).add(`${from} ${to}`);
  }
  return [...list].slice(0, 200);
}
