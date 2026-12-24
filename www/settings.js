// The settings: what they are, how they read on screen, and where they are kept.

import { MATERIALS } from './materials.js';

export const store = {
  read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is full or off */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* storage is off */ } },
};

// A setting without choices is on or off; one with `range` is a slider from 0 to 100.
export const SETTINGS = [
  {
    title: 'Cách đi quân',
    items: [
      { key: 'confirm', label: 'Xác nhận trước khi đi', help: 'Hỏi lại mỗi nước để tránh chạm nhầm', value: false },
      { key: 'autoQueen', label: 'Tự động phong Hậu', help: 'Không hỏi khi Tốt tới hàng cuối', value: false },
      { key: 'targets', label: 'Hiện các ô đi được', value: true },
      { key: 'lastMove', label: 'Tô nước vừa đi', value: true },
    ],
  },
  {
    title: 'Bàn cờ',
    items: [
      {
        key: 'material', label: 'Chất liệu', help: 'Đổi cả bộ quân, bàn cờ và tên hai phe', value: 'dongho', swatches: true,
        choices: Object.fromEntries(Object.entries(MATERIALS).map(([key, { name }]) => [key, name])),
      },
      { key: 'view', label: 'Góc nhìn khi vào ván', value: 'nghieng', choices: { nghieng: 'Nghiêng', tren: 'Từ trên' } },
      { key: 'coords', label: 'Hiện tọa độ', help: 'Chữ a đến h và số 1 đến 8 quanh bàn', value: true },
      { key: 'flip', label: 'Tự xoay bàn', help: 'Khi hai người chơi chung một máy', value: false },
      { key: 'attacks', label: 'Đòn đánh', help: 'Quân ra đòn khi ăn quân và khi chiếu hết. Ván tính giờ hoặc qua mạng dùng đòn ngắn.', value: true },
      { key: 'speed', label: 'Tốc độ đi quân', value: 'vua', choices: { cham: 'Chậm', vua: 'Vừa', nhanh: 'Nhanh', tat: 'Tức thì' } },
    ],
  },
  {
    title: 'Giao diện',
    items: [
      { key: 'theme', label: 'Nền', value: 'sang', choices: { sang: 'Sáng', toi: 'Tối', may: 'Theo máy' } },
    ],
  },
  {
    title: 'Âm thanh và rung',
    items: [
      { key: 'volume', label: 'Âm lượng', value: 70, range: true },
      { key: 'soundMove', label: 'Tiếng đi quân và ăn quân', value: true },
      { key: 'soundCheck', label: 'Tiếng chiếu', value: true },
      { key: 'soundEnd', label: 'Tiếng hết ván', value: true },
      { key: 'soundTime', label: 'Tiếng báo sắp hết giờ', value: true },
      { key: 'vibrate', label: 'Rung khi đi quân', help: 'Chỉ trên máy có hỗ trợ rung', value: true },
    ],
  },
];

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

// Fills `container` with controls. onChange(key, value) is called for every change.
export function renderSettings(container, settings, onChange) {
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  container.replaceChildren(...SETTINGS.map(({ title, items }) => el('section', { className: 'card' },
    el('h2', { textContent: title }),
    ...items.map((item) => {
      const { key, label, help, choices, range, swatches } = item;
      const words = el('span', { className: 'words' }, el('b', { textContent: label }));
      if (help) words.append(el('small', { textContent: help }));
      if (choices) {
        const options = Object.entries(choices).map(([value, name]) => {
          const input = el('input', { type: 'radio', name: `set-${key}`, value, checked: settings[key] === value });
          input.addEventListener('change', () => onChange(key, value));
          const option = el('label', {}, input);
          if (swatches) {
            const swatch = el('i', { className: 'swatch' });
            const { light, dark } = MATERIALS[value].board;
            swatch.style.background = `conic-gradient(${dark} 25%, ${light} 0 50%, ${dark} 0 75%, ${light} 0)`;
            option.append(swatch);
          }
          option.append(el('span', { textContent: name }));
          return option;
        });
        const group = el('div', { className: 'segments' }, ...options);
        group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-label', label);
        return el('div', { className: 'setting wide' }, words, group);
      }
      const input = range
        ? el('input', { type: 'range', min: 0, max: 100, step: 10, value: settings[key] })
        : el('input', { type: 'checkbox', className: 'switch', checked: settings[key] });
      input.dataset.setting = key;
      input.addEventListener(range ? 'input' : 'change', () => onChange(key, range ? Number(input.value) : input.checked));
      return el('label', { className: 'setting' }, words, input);
    }))));
}
