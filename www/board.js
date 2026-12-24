// The board: painted top with coordinates, sides and an outline, in one of the three materials.

import { BackSide, BoxGeometry, Color, Group, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { ink, paint, setDetail, setGom, setSon, tex } from './art/core.js';
import { MATERIALS } from './materials.js';

export const SQUARE = 340; // width of one square, in scene units

const BORDER = 150;
const TEXTURE = 2048;

function paintTop(ctx, colors, coordinates) {
  const size = SQUARE * 8 + 2 * BORDER;
  const k = TEXTURE / size; // scene units -> texture pixels
  const edge = (i) => (BORDER + i * SQUARE) * k;

  ctx.fillStyle = colors.frame;
  ctx.fillRect(0, 0, TEXTURE, TEXTURE);
  const near = 36 * k, far = TEXTURE - near;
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

  if (!coordinates) return;
  ctx.fillStyle = colors.trim;
  ctx.font = `400 ${Math.round(74 * k)}px Lalezar, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    ctx.fillText('abcdefgh'[i], edge(i + 0.5), (size - BORDER * 0.44) * k);
    ctx.fillText(String(8 - i), BORDER * 0.46 * k, edge(i + 0.5));
  }
}

export function createBoard({ material = 'dongho', coordinates = true } = {}) {
  const { board: colors } = MATERIALS[material];
  setGom(material === 'gom'); // these choose how paint() shines
  setSon(material === 'sonmai' ? 'do' : '');
  setDetail(0.5);

  const size = SQUARE * 8 + 2 * BORDER;
  const board = new Group();
  const top = paint(tex(TEXTURE, TEXTURE, (ctx) => paintTop(ctx, colors, coordinates), { grain: 0.5, giu: 1 }));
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
  return board;
}
