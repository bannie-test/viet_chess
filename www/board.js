// The board: painted top with coordinates, sides and an outline, in one of the three materials.

import {
  BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, NoColorSpace, PlaneGeometry,
} from 'three';
import { ink, paint, setDetail, setGom, setSon, tex } from './art/core.js';
import { MATERIALS } from './materials.js';

export const SQUARE = 340; // width of one square, in scene units

const BORDER = 180;
const LABEL = 136; // width of the square a letter or number is drawn in
const TEXTURE = 2048;

function paintTop(ctx, colors) {
  const size = SQUARE * 8 + 2 * BORDER;
  const k = TEXTURE / size; // scene units -> texture pixels
  const edge = (i) => (BORDER + i * SQUARE) * k;

  ctx.fillStyle = colors.frame;
  ctx.fillRect(0, 0, TEXTURE, TEXTURE);
  const near = 17 * k, far = TEXTURE - near;
  ink(ctx, [[near, near], [far, near], [far, far], [near, far]], 7, colors.trim, true);

  for (let col = 0; col < 8; col++) {
    for (let row = 0; row < 8; row++) {
      ctx.fillStyle = (col + row) % 2 ? colors.dark : colors.light;
      ctx.fillRect(edge(col), edge(row), SQUARE * k + 1, SQUARE * k + 1);
    }
  }
  for (let i = 0; i <= 8; i++) {
    ink(ctx, [[edge(i), edge(0)], [edge(i), edge(8)]], 4, colors.ink);
    ink(ctx, [[edge(0), edge(i)], [edge(8), edge(i)]], 4, colors.ink);
  }
}

// The letters and numbers on all four sides, upright for the viewer on side `w` or `b`.
// They are a layer of their own, so that they can turn to whoever looks at the board.
function createLabels(color) {
  const cell = 128, text = 'ABCDEFGH12345678';
  const canvas = Object.assign(document.createElement('canvas'), { width: cell * 8, height: cell * 2 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = `400 ${cell * 1.12}px Lalezar, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  [...text].forEach((sign, i) => {
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ctx.measureText(sign);
    ctx.fillText(sign, (i % 8 + 0.5) * cell, (Math.floor(i / 8) + 0.5) * cell + (up - down) / 2); // centred on what is drawn
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = NoColorSpace;
  map.anisotropy = 8;
  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const far = SQUARE * 4 + BORDER / 2, half = LABEL / 2;
  return Object.fromEntries(['w', 'b'].map((side) => {
    const turn = side === 'w' ? 1 : -1;
    const position = [], uv = [], index = [];
    const put = (sign, x, z) => {
      const at = position.length / 3, i = text.indexOf(sign);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        position.push(x + dx * half * turn, 1, z + dz * half * turn);
        uv.push((i % 8 + (dx + 1) / 2) / 8, 1 - (Math.floor(i / 8) + (dz + 1) / 2) / 2);
      }
      index.push(at, at + 2, at + 1, at, at + 3, at + 2);
    };
    for (let i = 0; i < 8; i++) {
      const along = (i - 3.5) * SQUARE;
      for (const end of [-far, far]) {
        put('ABCDEFGH'[i], along, end);
        put(String(8 - i), end, along);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = -2;
    return [side, mesh];
  }));
}

export function createBoard({ material = 'dongho', coordinates = true } = {}) {
  const { board: colors } = MATERIALS[material];
  setGom(material === 'gom'); // these choose how paint() shines
  setSon(material === 'sonmai' ? 'do' : '');
  setDetail(0.5);

  const size = SQUARE * 8 + 2 * BORDER;
  const board = new Group();
  const top = paint(tex(TEXTURE, TEXTURE, (ctx) => paintTop(ctx, colors), { grain: 0.5, giu: 1 }));
  board.add(new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), top));

  const box = new BoxGeometry(size, 110, size).translate(0, -56, 0);
  board.add(new Mesh(box, paint(tex(256, 64, (ctx) => {
    ctx.fillStyle = colors.side;
    ctx.fillRect(0, 0, 256, 64);
  }))));

  const outline = new MeshBasicMaterial({ color: new Color().setHex(colors.outline, LinearSRGBColorSpace), side: BackSide });
  const rim = new Mesh(box, outline);
  rim.scale.set(1.006, 1.12, 1.006);
  board.add(rim);
  setDetail(1);
  const labels = coordinates ? createLabels(colors.label) : null;
  if (labels) board.add(labels.w, labels.b);
  // call this with the angle the board is seen from
  board.userData.face = (yaw) => { if (labels) { labels.b.visible = Math.cos(yaw) < 0; labels.w.visible = !labels.b.visible; } };
  return board;
}
