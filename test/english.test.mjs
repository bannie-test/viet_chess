// Every Vietnamese text of the game has an English one. Run with: npm test
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ENGLISH, ENGLISH_RESULTS } from '../www/english.js';
import { language, setLanguage, t } from '../www/i18n.js';
import { LESSONS } from '../www/lessons.js';
import { SIDE, nameSides, tell, tellResult } from '../www/materials.js';
import { SETTINGS } from '../www/settings.js';

const read = (name) => readFileSync(new URL(`../www/${name}`, import.meta.url), 'utf8');
const VIETNAMESE = /[À-ỹ]/;
// the hidden voice feature speaks Vietnamese only
const VOICE = /Đúng|giọng nói|Thôi nói/;
const withKeys = (text) => text.replaceAll('${SIDE[winner]}', '{w}').replaceAll('${SIDE[loser]}', '{b}').replaceAll('${SIDE[expired]}', '{w}').replaceAll('${team}', '{w}')
  .replace(/(?<!\p{L})Son(?!\p{L})/gu, '{w}').replace(/(?<!\p{L})Chàm(?!\p{L})/gu, '{b}');
const known = (text) => Object.hasOwn(ENGLISH, text) || Object.hasOwn(ENGLISH, withKeys(text));

test('every text in the code is translated', () => {
  const files = readdirSync(new URL('../www/', import.meta.url)).filter((name) => name.endsWith('.js') && !['english.js', 'spoken.js', 'voice.js'].includes(name));
  const missing = [];
  let seen = 0;
  for (const name of files) {
    let code = read(name).replace(/^\s*(\/\/|\*|\/\*).*$/gm, '').replace(/ \/\/ .*$/gm, '');
    if (name === 'main.js') code = code.replace(/\/\/?.*moves by voice[\s\S]*?(?=\nlet lessonView)/, '').replace(/const note = 'Lời bạn[\s\S]*?(?=\nlet lessonView)/, '');
    if (name === 'settings.js') code = code.replace(/VOICE\.enabled && \{[\s\S]*?\n {2}\},/, '');
    for (const [, single, template] of code.matchAll(/'((?:[^'\\\n]|\\.)*)'|`([^`]*)`/g)) {
      const text = single ?? template;
      if (!VIETNAMESE.test(text) || text.includes('t(')) continue;
      seen++;
      if (!known(text) && !known(text.replace(/^\$\{[^}]*(?:\}[^{]*)?\} đi/, '{w} đi'))) missing.push(`${name}: ${text}`);
    }
  }
  assert.ok(seen > 200, `only ${seen} texts found`);
  assert.deepEqual(missing, []);
});

test('every text in the page is translated', () => {
  const body = read('index.html').replace(/[\s\S]*<body/, '<body').replace(/<!--[\s\S]*?-->/g, '');
  const texts = [...body.matchAll(/>([^<>]+)</g), ...body.matchAll(/(?:aria-label|placeholder|alt)="([^"]+)"/g)].map(([, text]) => text.trim());
  const missing = texts.filter((text) => VIETNAMESE.test(text) && !VOICE.test(text) && !known(text));
  assert.deepEqual(missing, []);
});

test('the English is English, and fills in the same names', () => {
  for (const [vi, en] of Object.entries({ ...ENGLISH, ...ENGLISH_RESULTS })) {
    const values = { n: 2, stars: 2, minutes: 2, increment: 2, level: 'Easy', all: 2 };
    const text = typeof en === 'function' ? en(values) : en;
    if (vi !== 'Tiếng Việt') assert.doesNotMatch(text, VIETNAMESE, vi);
    if (typeof en === 'function') continue;
    const names = (words) => [...words.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();
    assert.deepEqual([...new Set(names(text))], [...new Set(names(vi))], vi);
  }
});

test('sides, counts and results read right in both languages', () => {
  setLanguage('en');
  nameSides('gom');
  assert.equal(language(), 'en');
  assert.equal(tellResult(`Phe ${SIDE.b} thắng`), 'Brown wins');
  assert.equal(tellResult('Phe Đen thắng'), 'Brown wins'); // saved by an earlier version, with another material
  assert.equal(tellResult('Đầu hàng'), 'Resignation');
  assert.equal(t('Đầu hàng'), 'Resign');
  assert.equal(t('{n} nước', { n: 1 }), '1 move');
  assert.equal(t('{n} nước', { n: 12 }), '12 moves');
  assert.equal(tell('Chàm đi trước, chiếu hết trong {n} nước.', { n: 2 }), 'Brown moves first and mates in 2.');
  for (const { steps } of LESSONS) for (const { text, wrong = '' } of steps) assert.doesNotMatch(tell(text) + tell(wrong), VIETNAMESE);
  setLanguage('vi');
  nameSides('sonmai');
  assert.equal(tell('Ăn hết quân Chàm.'), 'Ăn hết quân Đen.');
  assert.equal(tellResult('Phe Son thắng'), 'Phe Đỏ thắng');
  assert.ok(SETTINGS.every(({ id }) => id !== 'voice'));
});
