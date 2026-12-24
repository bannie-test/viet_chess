// The settings: what they are, how they read on screen, and where they are kept.

import { VOICE } from './config.js';
import { language, t } from './i18n.js';
import { MATERIALS } from './materials.js';

export const store = {
  read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is full or off */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* storage is off */ } },
};

// The texts are translated when they are shown. A setting without choices is on or off; one with `range` is a slider from 0 to 100.
export const SETTINGS = [
  {
    id: 'moves', title: 'Đi quân', icon: 'p-n',
    items: [
      { key: 'confirm', label: 'Xác nhận trước khi đi', help: 'Hỏi lại mỗi nước để tránh chạm nhầm', value: false },
      { key: 'autoQueen', label: 'Tự động phong Hậu', help: 'Không hỏi khi Tốt tới hàng cuối', value: false },
      { key: 'targets', label: 'Hiện các ô đi được', value: true },
      { key: 'lastMove', label: 'Tô nước vừa đi', value: true },
    ],
  },
  VOICE.enabled && {
    id: 'voice', title: 'Giọng nói', icon: 'i-mic',
    items: [
      { key: 'voice', label: 'Đi quân bằng giọng nói', help: 'Có nút micrô ở ván không bấm giờ', value: true },
      { key: 'voiceConfirm', label: 'Hỏi lại trước khi đi', help: 'Khi tắt, game đi ngay nếu nghe rõ, và vẫn hỏi nếu chưa chắc', value: true, needs: 'voice' },
      { key: 'voiceSpeak', label: 'Đọc câu hỏi thành tiếng', help: 'Cần máy có giọng đọc tiếng Việt', value: true, needs: 'voice' },
    ],
  },
  {
    id: 'board', title: 'Bàn cờ', icon: 'i-board',
    items: [
      {
        key: 'material', label: 'Chất liệu', help: 'Đổi cả bộ quân, bàn cờ và tên hai phe', value: 'dongho', pictures: true,
        choices: Object.fromEntries(Object.entries(MATERIALS).map(([key, { name }]) => [key, name])),
      },
      { key: 'view', label: 'Góc nhìn khi vào ván', value: 'nghieng', choices: { nghieng: 'Nghiêng', tren: 'Từ trên' } },
      { key: 'coords', label: 'Hiện tọa độ', help: 'Chữ A đến H và số 1 đến 8 quanh bàn', value: true },
      { key: 'flip', label: 'Tự xoay bàn', help: 'Khi hai người chơi chung một máy', value: false },
      { key: 'attacks', label: 'Đòn đánh', help: 'Quân ra đòn khi ăn quân và khi chiếu hết. Ván tính giờ hoặc qua mạng dùng đòn ngắn.', value: true },
      { key: 'speed', label: 'Tốc độ đi quân', value: 'vua', choices: { cham: 'Chậm', vua: 'Vừa', nhanh: 'Nhanh', tat: 'Tức thì' } },
    ],
  },
  {
    id: 'look', title: 'Giao diện', icon: 'i-eye',
    items: [
      { key: 'lang', label: 'Ngôn ngữ', help: 'Đổi chữ trong game', value: 'may', choices: { may: 'Theo máy', vi: 'Tiếng Việt', en: 'English' } },
      { key: 'theme', label: 'Nền', value: 'toi', choices: { toi: 'Tối', sang: 'Sáng', may: 'Theo máy' } },
    ],
  },
  {
    id: 'sound', title: 'Âm thanh', icon: 'i-sound',
    items: [
      { key: 'volume', label: 'Âm lượng', value: 70, range: true },
      { key: 'soundMove', label: 'Tiếng đi quân và ăn quân', value: true },
      { key: 'soundCheck', label: 'Tiếng chiếu', value: true },
      { key: 'soundEnd', label: 'Tiếng hết ván', value: true },
      { key: 'soundTime', label: 'Tiếng báo sắp hết giờ', value: true },
      { key: 'vibrate', label: 'Rung khi đi quân', help: 'Chỉ trên máy có hỗ trợ rung', value: true },
    ],
  },
].filter(Boolean);

const ITEMS = SETTINGS.flatMap((group) => group.items);
export const DEFAULTS = Object.fromEntries(ITEMS.map(({ key, value }) => [key, value]));

function valid({ value, choices, range }, saved) {
  if (choices) return Object.hasOwn(choices, saved);
  if (range) return Number.isFinite(saved) && saved >= 0 && saved <= 100;
  return typeof saved === typeof value;
}

export function loadSettings() {
  const saved = store.read('settings') || {};
  return Object.fromEntries(ITEMS.map((item) => [item.key, valid(item, saved[item.key]) ? saved[item.key] : item.value]));
}

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#' + id);
  svg.setAttribute('aria-hidden', 'true');
  if (id.startsWith('p-')) svg.setAttribute('class', 'solid');
  svg.append(use);
  return svg;
}

// Fills `container` with controls, and `index` with buttons that lead to each part.
// `notes` holds extra elements for the end of a part. onChange(key, value) is called for every change.
export function renderSettings(container, index, settings, onChange, notes = {}) {
  const rows = [];
  const change = (key, value) => {
    onChange(key, value);
    for (const { item, row } of rows) if (item.needs === key) row.classList.toggle('off', !value);
  };
  const control = (item) => {
    const { key, label, help, choices, range, pictures } = item;
    const words = el('span', { className: 'words' }, el('b', { textContent: t(label) }));
    if (help) words.append(el('small', { textContent: t(help) }));
    if (choices) {
      const options = Object.entries(choices).map(([value, name]) => {
        const input = el('input', { type: 'radio', name: `set-${key}`, value, checked: settings[key] === value });
        input.addEventListener('change', () => change(key, value));
        const option = el('label', {}, input);
        if (pictures) option.append(el('img', { src: `ban-co-${value}.webp`, alt: '' }));
        option.append(el('span', { textContent: t(name) }));
        return option;
      });
      const group = el('div', { className: pictures ? 'pictures' : 'segments' }, ...options);
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', t(label));
      return el('div', { className: 'setting wide' }, words, group);
    }
    const input = range
      ? el('input', { type: 'range', min: 0, max: 100, step: 10, value: settings[key] })
      : el('input', { type: 'checkbox', className: 'switch', checked: settings[key] });
    input.dataset.setting = key;
    const row = el('label', { className: 'setting' }, words, input);
    if (range) {
      const amount = el('output', { textContent: settings[key] });
      input.addEventListener('input', () => { amount.textContent = input.value; });
      row.append(amount);
    }
    input.addEventListener(range ? 'input' : 'change', () => change(key, range ? Number(input.value) : input.checked));
    return row;
  };
  const groups = SETTINGS.filter(({ id }) => id !== 'voice' || language() === 'vi');
  container.replaceChildren(...groups.map(({ id, title, icon: picture, items }) => {
    const card = el('div', { className: 'card' }, ...items.map((item) => {
      const row = control(item);
      if (item.needs) row.classList.toggle('off', !settings[item.needs]);
      rows.push({ item, row });
      return row;
    }));
    if (notes[id]) card.append(notes[id]);
    return el('section', { id: `set-${id}` }, el('h2', {}, icon(picture), t(title)), card);
  }));
  index.replaceChildren(...groups.map(({ id, title, icon: picture }) => {
    const button = el('button', { type: 'button' }, icon(picture), t(title));
    button.addEventListener('click', () => document.getElementById(`set-${id}`).scrollIntoView({ behavior: 'smooth', block: 'start' }));
    return button;
  }));
}
