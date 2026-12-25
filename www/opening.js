// The opening screen: two kings, their flags and a drum. It shows once, when the app starts;
// beating the drum leads into the game.

import { t } from './i18n.js';
import { MATERIALS } from './materials.js';

const DRUM_MS = 1300, LEAVE_MS = 640;
const LAYERS = 4; // each picture is printed in four passes, side by side in one file

const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class Opening {
  /**
   * @param {HTMLElement} root
   * @param {object} options
   * @param {string} options.material
   * @param {'w' | 'b' | null} options.side           null for two players
   * @param {(material: string) => void} options.onMaterial
   * @param {(side: 'w' | 'b' | null) => void} options.onSide
   * @param {(late: number) => void} options.onDrum   the sticks started to move `late` seconds ago
   * @param {() => void} options.onLeave              the screen starts to open up
   */
  constructor(root, { material, side, onMaterial, onSide, onDrum, onLeave }) {
    Object.assign(this, { root, material, side, onMaterial, onSide, onDrum, onLeave });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the pictures come in two shapes, for tall and for wide screens; style.css switches at the same point
    this.wide = matchMedia('(min-aspect-ratio: 11/10)');
    this.turned = () => this.print();
    this.wide.addEventListener('change', this.turned);
    this.build();
    this.others = [...document.body.children].filter((el) => el !== root && !el.inert);
    for (const el of this.others) el.inert = true;
    root.hidden = false;
    this.print();
  }

  build() {
    const layers = () => Array.from({ length: LAYERS }, (_, i) => make('span', { className: `layer l${i + 1}` }, make('img', { alt: '' })));
    const king = (side) => {
      const picture = make('button', { type: 'button', className: 'king', tabIndex: -1 }, ...layers(), make('span', { className: 'flag' }, make('img', { alt: '' })));
      picture.setAttribute('aria-hidden', 'true');
      picture.addEventListener('click', () => this.chooseSide(side));
      return make('div', { className: `figure ${side}` }, picture);
    };
    this.drum = make('button', { type: 'button', className: 'drum' },
      make('span', { className: 'skin' }, ...layers()),
      make('span', { className: 'ring' }), make('span', { className: 'ring r2' }), make('span', { className: 'ring r3' }),
      make('span', { className: 'word', textContent: t('Vào chơi') }),
      make('span', { className: 'hand' }, make('img', { className: 'stick', alt: '' })),
      make('span', { className: 'hand mirrored' }, make('img', { className: 'stick', alt: '' })));
    this.drum.addEventListener('click', () => this.beat());

    const choices = (label, options, choose) => {
      const group = make('div', { className: 'choices' }, ...options.map(([value, text]) => {
        const button = make('button', { type: 'button', className: 'plain-button', textContent: text });
        button.dataset.value = value;
        button.addEventListener('click', () => choose(value));
        return button;
      }));
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', label);
      return group;
    };
    this.sides = choices(t('Chọn phe'), [['w', ''], [null, t('Hai người')], ['b', '']], (side) => this.chooseSide(side));
    this.sides.classList.add('sides');
    this.materials = choices(t('Chất liệu'), Object.entries(MATERIALS).map(([key, { name }]) => [key, t(name)]), (key) => this.chooseMaterial(key));
    this.materials.classList.add('materials');
    this.root.replaceChildren(make('div', { className: 'ground' }), make('div', { className: 'layout' },
      make('h1', {}, make('span', { textContent: t('Cờ vua 3d') }), make('span', { textContent: t('Trang phục dân gian') })),
      king('w'), king('b'), this.drum, this.sides, this.materials));
  }

  // Puts the pictures of the material in place and prints them again, colour by colour.
  async print() {
    const { material, root } = this;
    const size = this.wide.matches ? 'large' : 'small';
    const url = (name) => new URL(`./opening/${material}-${name}.webp`, import.meta.url).href;
    const pictures = [['.figure.w .layer img', `king-w-${size}`], ['.figure.b .layer img', `king-b-${size}`],
      ['.figure.w .flag img', `flag-w-${size}`], ['.figure.b .flag img', `flag-b-${size}`], ['.skin img', 'drum'], ['.stick', 'stick']];
    this.mark();
    const loaded = pictures.map(([, name]) => Object.assign(new Image(), { src: url(name) }).decode().catch(() => {}));
    await Promise.race([Promise.all(loaded), wait(4000)]);
    if (this.material !== material || this.closed || this.beaten || this.wide.matches !== (size === 'large')) return;
    for (const [where, name] of pictures) for (const img of root.querySelectorAll(where)) img.src = url(name);
    root.classList.remove('printing');
    void root.offsetWidth; // starts the animations over
    root.classList.add('printing');
  }

  mark() {
    const { names } = MATERIALS[this.material];
    for (const button of this.sides.children) {
      const { value } = button.dataset;
      if (value !== 'null') button.textContent = t('Cầm {side}', { side: t(names[value]) });
      button.setAttribute('aria-pressed', String(value === String(this.side)));
    }
    for (const button of this.materials.children) button.setAttribute('aria-pressed', String(button.dataset.value === this.material));
    for (const side of 'wb') this.root.querySelector(`.figure.${side}`).classList.toggle('back', this.side !== null && this.side !== side);
  }

  chooseSide(side) {
    if (this.beaten) return;
    this.side = side;
    this.mark();
    this.onSide(side);
  }

  chooseMaterial(material) {
    if (this.beaten || material === this.material) return;
    this.material = material;
    this.onMaterial(material);
    this.print();
  }

  async beat() {
    if (this.beaten) { this.close(); return; } // a second tap does not wait for the drum
    this.beaten = true;
    this.root.classList.remove('printing');
    this.root.classList.add('beating');
    this.onDrum(0);
    if (!this.calm) await wait(DRUM_MS);
    if (this.closed) return;
    this.reveal();
    this.root.classList.add('leaving');
    if (!this.calm) await wait(LEAVE_MS);
    this.close();
  }

  // Makes the page behind ready to be seen.
  reveal() {
    if (this.revealed) return;
    this.revealed = true;
    for (const el of this.others) el.inert = false;
    this.onLeave();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.wide.removeEventListener('change', this.turned);
    this.reveal();
    this.root.hidden = true;
    this.root.replaceChildren(); // frees the pictures
  }
}
