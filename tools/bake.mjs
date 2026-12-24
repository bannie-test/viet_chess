// Builds the light pieces that stand on the board from the full ones in www/art.
// Run after changing a piece there: npm run bake
//
// For each side it writes www/models/<side>.webp, one picture with all its painted surfaces, and
// www/models/<side>.bin, a JSON header (its length is in the first 4 bytes) followed by the geometry.

import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const ROOT = new URL('../', import.meta.url).pathname;
const OUT = join(ROOT, 'www/models');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/www/vendor/three.module.min.js","three/addons/":"/www/vendor/addons/"}}</script>`;

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  const file = join(ROOT, path);
  if (!file.startsWith(ROOT) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();
mkdirSync(OUT, { recursive: true });
try {
  await Promise.all((process.argv[2]?.split(',') ?? ['son', 'cham', 'lam', 'nau', 'do', 'den']).map(async (team) => {
    const page = await browser.newPage();
    page.on('pageerror', (err) => { throw err; });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const { bin, picture, report } = await page.evaluate(bake, [team, (process.env.LOSS ?? '6,1.9,6.5').split(',')]);
    writeFileSync(join(OUT, team + '.bin'), Buffer.from(bin, 'base64'));
    writeFileSync(join(OUT, team + '.webp'), Buffer.from(picture, 'base64'));
    console.log(team, report);
  }));
} finally {
  await browser.close();
  server.close();
}

// Runs in the page.
async function bake([team, LOSS]) {
  const SIZE = 2048, GAP = 3;
  const { MeshoptSimplifier: simplifier } = await import('/node_modules/meshoptimizer/meshopt_simplifier.js');
  await simplifier.ready;
  const { BUILD } = await import('/www/art/dien.js');
  const { PAL, SON, isHull, setDetail } = await import('/www/art/core.js');

  // ---- the parts of every piece: painted surfaces, ink lines and the outline around them
  const kinds = {};
  const tiles = new Map(); // canvas -> { area, uv range, place in the picture }
  for (const [kind, build] of Object.entries(BUILD)) {
    setDetail(0.5);
    const parts = { paint: [], ink: [], hull: [] };
    build(team).traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { geometry, material } = mesh;
      const position = geometry.attributes.position.array, normal = geometry.attributes.normal.array;
      const index = Uint32Array.from(geometry.index.array);
      const map = material.uniforms?.map?.value;
      if (isHull(material)) { parts.hull.push({ position, normal, index }); return; }
      if (!map) { parts.ink.push({ position, normal, index }); return; }
      const uv = geometry.attributes.uv.array;
      const canvas = map.image;
      if (!tiles.has(canvas)) tiles.set(canvas, { canvas, area: 0, uvArea: 0, min: [0, 0], max: [1, 1] });
      const tile = tiles.get(canvas);
      for (let i = 0; i < uv.length; i++) {
        tile.min[i % 2] = Math.min(tile.min[i % 2], uv[i]);
        tile.max[i % 2] = Math.max(tile.max[i % 2], uv[i]);
      }
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
        const e = [0, 1, 2].map((k) => position[b * 3 + k] - position[a * 3 + k]);
        const f = [0, 1, 2].map((k) => position[c * 3 + k] - position[a * 3 + k]);
        tile.area += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]);
        tile.uvArea += Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]));
      }
      parts.paint.push({ position, normal, index, uv, tile, skin: material.fragmentShader.includes('.965,.865,.765') });
    });
    setDetail(1);
    kinds[kind] = parts;
  }

  // ---- one picture: the same number of pixels per unit of surface, as many as fit
  const pack = (density) => {
    for (const tile of tiles.values()) {
      const { canvas } = tile;
      const k = Math.min(1, density * Math.sqrt(tile.area / Math.max(1e-6, tile.uvArea) / (canvas.width * canvas.height)));
      tile.w = Math.max(12, Math.round(canvas.width * k));
      tile.h = Math.max(12, Math.round(canvas.height * k));
      tile.left = Math.ceil(-tile.min[0] * tile.w) + GAP;
      tile.top = Math.ceil((tile.max[1] - 1) * tile.h) + GAP;
      tile.fullW = tile.left + tile.w + Math.ceil((tile.max[0] - 1) * tile.w) + GAP;
      tile.fullH = tile.top + tile.h + Math.ceil(-tile.min[1] * tile.h) + GAP;
    }
    let x = 16, y = 0, row = 16; // the first corner is plain ink
    for (const tile of [...tiles.values()].sort((a, b) => b.fullH - a.fullH)) {
      if (x + tile.fullW > SIZE) { x = 0; y += row; row = 0; }
      if (tile.fullW > SIZE || y + tile.fullH > SIZE) return false;
      Object.assign(tile, { x, y });
      x += tile.fullW;
      row = Math.max(row, tile.fullH);
    }
    return true;
  };
  let low = 0.05, high = 8;
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (pack(mid)) low = mid; else high = mid; }
  pack(low);
  const picture = new OffscreenCanvas(SIZE, SIZE);
  const ctx = picture.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = SON[team] ? PAL[team].N : PAL[team].K;
  ctx.fillRect(0, 0, 16, 16);
  for (const { canvas, x, y, w, h, left, top, fullW, fullH } of tiles.values()) {
    let small = canvas;
    while (small.width > w * 2 && small.height > h * 2) { // halving keeps thin ink lines
      const half = new OffscreenCanvas(Math.ceil(small.width / 2), Math.ceil(small.height / 2));
      half.getContext('2d').drawImage(small, 0, 0, half.width, half.height);
      small = half;
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, fullW, fullH); ctx.clip();
    for (const i of [-1, 1, 0]) for (const j of [-1, 1, 0]) ctx.drawImage(small, x + left + i * w, y + top + j * h, w, h); // surfaces wrap a little
    ctx.restore();
  }

  // ---- fewer triangles
  const join = (list) => {
    const vertices = list.reduce((n, part) => n + part.position.length / 3, 0);
    const position = new Float32Array(vertices * 3), attributes = new Float32Array(vertices * 6), index = [];
    let at = 0;
    for (const { position: p, normal, uv, tile, skin, index: own } of list) {
      position.set(p, at * 3);
      for (let i = 0; i < p.length / 3; i++) {
        const u = tile ? (tile.x + tile.left + uv[i * 2] * tile.w) / SIZE : 8 / SIZE;
        const v = tile ? (tile.y + tile.top + (1 - uv[i * 2 + 1]) * tile.h) / SIZE : 8 / SIZE;
        attributes.set([normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2], u, v, skin ? 1 : 0], (at + i) * 6);
      }
      for (const i of own) index.push(at + i);
      at += p.length / 3;
    }
    return { position, attributes, index: Uint32Array.from(index) };
  };
  const reduce = ({ position, attributes, index }, share, error, weights, flags = ['ErrorAbsolute', 'Prune']) => {
    const target = Math.ceil(index.length * share / 3) * 3;
    const [few] = simplifier.simplifyWithAttributes(index, position, 3, attributes, 6, weights, null, target, error, flags);
    const used = new Map(), out = { position: [], attributes: [], index: [] };
    for (const i of few) {
      if (!used.has(i)) {
        used.set(i, used.size);
        out.position.push(...position.subarray(i * 3, i * 3 + 3));
        out.attributes.push(...attributes.subarray(i * 6, i * 6 + 6));
      }
      out.index.push(used.get(i));
    }
    return out;
  };

  const chunks = [], header = {};
  let length = 0;
  const write = (array) => {
    const offset = length;
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    chunks.push(bytes);
    length += Math.ceil(bytes.length / 4) * 4;
    return offset;
  };
  const clamp = (x) => Math.max(-127, Math.min(127, Math.round(x)));
  const save = ({ position, attributes, index }, scale) => {
    const count = position.length / 3;
    const normal = new Int8Array(count * 4), uv = new Uint16Array(count * 2);
    for (let i = 0; i < count; i++) {
      const [x, y, z, u, v, skin] = attributes.slice(i * 6, i * 6 + 6);
      normal.set([clamp(x * scale), clamp(y * scale), clamp(z * scale), skin * 127], i * 4);
      uv.set([Math.round(u * 65535), Math.round(v * 65535)], i * 2);
    }
    return {
      count, indices: index.length,
      position: write(Int16Array.from(position, (x) => Math.round(x * 40))), normal: write(normal), uv: write(uv), index: write(Uint16Array.from(index)),
    };
  };
  // Faces and shoes are seen close by, and with too few triangles they look folded out of paper.
  // Whole shapes that lie inside one of these boxes keep more: [lowest y, highest y, farthest x].
  const FINE = { tot: [[268, 392, 64], [70, 132, 62], [124, 268, 124]], vua: [[290, 452, 64]], hau: [[335, 456, 64]] };
  const split = (mesh, boxes) => {
    if (!boxes) return [mesh];
    const { position, attributes, index } = mesh;
    const parent = Uint32Array.from({ length: position.length / 3 }, (_, i) => i);
    const root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    for (let i = 0; i < index.length; i += 3) { parent[root(index[i])] = root(index[i + 1]); parent[root(index[i + 1])] = root(index[i + 2]); }
    const reach = new Map();
    for (let i = 0; i < parent.length; i++) {
      const at = root(i), r = reach.get(at) ?? [Infinity, -Infinity, 0];
      const y = position[i * 3 + 1];
      reach.set(at, [Math.min(r[0], y), Math.max(r[1], y), Math.max(r[2], Math.abs(position[i * 3]))]);
    }
    const fine = new Set([...reach].filter(([, [min, max, side]]) => boxes.some(([a, b, c]) => min >= a && max <= b && side <= c)).map(([at]) => at));
    const lists = [[], []];
    for (let i = 0; i < index.length; i += 3) lists[fine.has(root(index[i])) ? 1 : 0].push(index[i], index[i + 1], index[i + 2]);
    return lists.map((list) => ({ position, attributes, index: Uint32Array.from(list) }));
  };
  const reduceBoth = (mesh, boxes, care, error, ...rest) => {
    const [coarse, fine] = split(mesh, boxes);
    const a = reduce(coarse, 0.02, error, ...rest);
    if (!fine?.index.length) return a;
    const b = reduce(fine, 0.02, error * care, ...rest);
    const n = a.position.length / 3;
    return { position: a.position.concat(b.position), attributes: a.attributes.concat(b.attributes), index: a.index.concat(b.index.map((i) => i + n)) };
  };
  const LOOK = [2, 2, 2, 250, 250, 30]; // how much bent light, stretched paint and skin edges matter
  const report = [];
  for (const [kind, { paint, ink, hull }] of Object.entries(kinds)) {
    // there is only one king, so it can keep the small beads on its crown
    const king = kind === 'vua';
    const surface = reduceBoth(join(paint), FINE[kind], 0.3, LOSS[0] * (king ? 0.6 : 1), LOOK, king ? ['ErrorAbsolute'] : undefined);
    const lines = reduceBoth(join(ink), FINE[kind], 0.45, +LOSS[1], [0, 0, 0, 0, 0, 0]);
    const n = surface.position.length / 3;
    const body = {
      position: surface.position.concat(lines.position), attributes: surface.attributes.concat(lines.attributes),
      index: surface.index.concat(lines.index.map((i) => i + n)),
    };
    const outline = hull.length && !SON[team] ? reduceBoth(join(hull), FINE[kind], 0.4, +LOSS[2], [2, 2, 2, 0, 0, 0]) : null;
    header[kind] = { body: save(body, 127), outline: outline && save(outline, 63) };
    report.push(`${kind} ${surface.index.length / 3 | 0}+${lines.index.length / 3 | 0}+${outline ? outline.index.length / 3 | 0 : 0}`);
  }
  let head = JSON.stringify(header);
  head += ' '.repeat((4 - (head.length % 4)) % 4);
  const bin = new Uint8Array(4 + head.length + length);
  new DataView(bin.buffer).setUint32(0, head.length, true);
  bin.set(new TextEncoder().encode(head), 4);
  let at = 4 + head.length;
  for (const bytes of chunks) { bin.set(bytes, at); at += Math.ceil(bytes.length / 4) * 4; }

  const base64 = async (blob) => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.readAsDataURL(blob);
  });
  return {
    bin: await base64(new Blob([bin])), picture: await base64(await picture.convertToBlob({ type: 'image/webp', quality: 0.9 })),
    report: `${report.join(', ')}; ${tiles.size} tiles, ${low.toFixed(2)} px per unit`,
  };
}
