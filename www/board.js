// The Đông Hồ board: painted top with coordinates, lacquered sides and an ink outline.

import { BackSide, BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { BOARDS } from './settings.js';
import { PALETTES, brush, paintTexture, printMaterial } from './sculpt.js';

export const SQUARE = 340; // width of one square, in scene units

const BORDER = 150;
const TEXTURE = 2048;
const INK = PALETTES.son.K;
const OUTLINE = 0x1d1714;
function paintTop(ctx, colors, coordinates) {
  const inner = SQUARE * 8;
  const size = inner + 2 * BORDER;
  const k = TEXTURE / size; // scene units -> texture pixels
  const edge = (i) => (BORDER + i * SQUARE) * k;

  ctx.fillStyle = colors.frame;
  ctx.fillRect(0, 0, TEXTURE, TEXTURE);
  const near = 36 * k, far = TEXTURE - near;
  brush(ctx, [[near, near], [far, near], [far, far], [near, far]], 7, colors.trim, true);

  for (let col = 0; col < 8; col++) {
    for (let row = 0; row < 8; row++) {
      ctx.fillStyle = (col + row) % 2 ? colors.dark : colors.light;
      ctx.fillRect(edge(col), edge(row), SQUARE * k + 1, SQUARE * k + 1);
    }
  }
  for (let i = 0; i <= 8; i++) {
    brush(ctx, [[edge(i), edge(0)], [edge(i), edge(8)]], 4, INK);
    brush(ctx, [[edge(0), edge(i)], [edge(8), edge(i)]], 4, INK);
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

export function createBoard({ colors: name = 'go', coordinates = true } = {}) {
  const colors = BOARDS[name] || BOARDS.go;
  const size = SQUARE * 8 + 2 * BORDER;
  const board = new Group();

  const top = printMaterial(paintTexture(TEXTURE, TEXTURE, (ctx) => paintTop(ctx, colors, coordinates), { grain: 0.5 }));
  board.add(new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), top));

  const box = new BoxGeometry(size, 110, size).translate(0, -56, 0);
  const side = printMaterial(paintTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = colors.side;
    ctx.fillRect(0, 0, w, h);
  }));
  board.add(new Mesh(box, side));

  const outline = new Mesh(box, new MeshBasicMaterial({ color: OUTLINE, side: BackSide }));
  outline.scale.set(1.006, 1.12, 1.006);
  board.add(outline);
  return board;
}
