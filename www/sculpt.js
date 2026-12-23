// Shared toolkit for the Đông Hồ chess set: woodblock-style brush strokes painted on canvas
// textures, the flat three-tone print shader, ink outlines, and `Sculptor`, the builder that the
// pieces in pieces.js are modelled with.
//
// Converted from the design's bundled co3d.js, keeping only the Đông Hồ finish and in-game detail.
// Shapes and textures are deterministic: `random()` is seeded, so the set looks the same every load.
//
// Palette keys: M main, S secondary, A accent, C cream, P petal, K ink, R red, V saddle/cape, W wall.

import {
  BackSide,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FrontSide,
  Group,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  Quaternion,
  RepeatWrapping,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PALETTES = {
  son: {
    M: '#D8432B',
    S: '#F0B02E',
    A: '#2F7A55',
    C: '#FBF3DC',
    P: '#F2A48C',
    K: '#1d1714',
    R: '#D8432B',
    V: '#2F7A55',
    W: '#A8301F',
  },
  cham: {
    M: '#35689A',
    S: '#A5D0BC',
    A: '#D8432B',
    C: '#FBF3DC',
    P: '#E9C46A',
    K: '#1d1714',
    R: '#D8432B',
    V: '#2A5580',
    W: '#2A5580',
  },
};
export const TAU = Math.PI * 2;
const DETAIL = 0.5;
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const wobble = (s, t = 0) =>
  Math.sin(s * 1.7 + t * 3.1) * 0.5 + Math.sin(s * 4.3 + t * 1.7) * 0.3 + Math.sin(s * 9.1 + t) * 0.2;
export function paintTexture(s, t, e, n = {}) {
  const i = document.createElement('canvas');
  i.width = s;
  i.height = t;
  const r = i.getContext('2d');
  e(r, s, t);
  return finishTexture(i, r, s, t, n);
}
function finishTexture(s, t, e, n, { grain: i = 1 } = {}) {
  t.globalAlpha = 1;
  for (let o = 0; o < ((e * n) / 2600) * i; o++) {
    t.globalAlpha = 0.1 + random() * 0.16;
    t.fillStyle = '#FBF3DC';
    t.fillRect(random() * e, random() * n, 20 + random() * 90, 1 + random() * 1.3);
  }
  for (let o = 0; o < ((e * n) / 6e4) * i; o++) {
    const a = random() * e;
    const l = random() * n;
    t.globalAlpha = 0.75;
    t.fillStyle = '#FBF3DC';
    for (let c = 0; c < 9; c++) {
      t.beginPath();
      t.arc(a + (random() - 0.5) * 46, l + (random() - 0.5) * 34, 0.6 + random() * 1.5, 0, TAU);
      t.fill();
    }
  }
  t.globalAlpha = 1;
  const r = new CanvasTexture(s);
  r.colorSpace = NoColorSpace;
  r.wrapS = RepeatWrapping;
  r.anisotropy = 8;
  return r;
}
export function brush(s, t, e, n, i) {
  const r = [];
  const o = i ? [...t, t[0]] : t;
  for (let l = 0; l < o.length - 1; l++) {
    const [c, h] = o[l];
    const [f, u] = o[l + 1];
    const p = Math.max(1, Math.ceil(Math.hypot(f - c, u - h) / 7));
    for (let d = 0; d < p; d++) {
      r.push([c + ((f - c) * d) / p, h + ((u - h) * d) / p]);
    }
  }
  r.push(o[o.length - 1]);
  const a = random() * 50;
  s.fillStyle = n;
  r.forEach(([l, c], h) => {
    const f = r[Math.min(h + 1, r.length - 1)];
    for (let u = 0; u < 1; u += 0.34) {
      const p = l + (f[0] - l) * u;
      const d = c + (f[1] - c) * u;
      const v = h + u;
      s.beginPath();
      s.arc(
        p + wobble(v * 0.55, a) * e * 0.22,
        d + wobble(v * 0.5, a + 9) * e * 0.22,
        (e / 2) * (1 + 0.22 * wobble(v * 0.8, a + 4)),
        0,
        TAU,
      );
      s.fill();
    }
  });
}
export const arcPoints = (s, t, e, n, i, r = 18, o = e) =>
  Array.from(
    {
      length: r + 1,
    },
    (a, l) => {
      const c = n + ((i - n) * l) / r;
      return [s + e * Math.cos(c), t + o * Math.sin(c)];
    },
  );
export const fillPolygon = (s, t, e) => {
  s.fillStyle = e;
  s.beginPath();
  t.forEach(([n, i], r) => (r ? s.lineTo(n, i) : s.moveTo(n, i)));
  s.closePath();
  s.fill();
};
const LIGHT = new Vector3(-0.55, 0.62, 0.62).normalize();
export const printMaterial = (s, t = FrontSide) =>
  new ShaderMaterial({
    side: t,
    uniforms: {
      map: {
        value: s,
      },
    },
    vertexShader:
      'varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;varying vec2 vU;varying vec3 vN;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
    float l=dot(n,vec3(${LIGHT.toArray().map((e) => e.toFixed(3))}));float s=mix(.70,.88,smoothstep(-.14,-.08,l));s=mix(s,1.,smoothstep(.26,.32,l));
    vec3 c=texture2D(map,vU).rgb;gl_FragColor=vec4(c*mix(vec3(s*.96,s*.93,s),vec3(1.),step(.999,s)),1.);}`,
  });
const inkMaterial = new MeshBasicMaterial({
  color: new Color().setHex(1906452, LinearSRGBColorSpace),
});
inkMaterial.toneMapped = false;
inkMaterial.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', '');
};
const outlineMaterial = new ShaderMaterial({
  side: BackSide,
  vertexShader:
    'void main(){float w=2.7*(1.+.28*sin(position.y*.21+position.x*.13)*cos(position.z*.17));gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*w,1.);}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.114,.09,.078,1.);}',
});
export function makeGeometry(s, t, e) {
  const n = new BufferGeometry();
  n.setAttribute('position', new Float32BufferAttribute(s, 3));
  n.setAttribute('uv', new Float32BufferAttribute(t, 2));
  n.setIndex(e);
  n.computeVertexNormals();
  return n;
}
export function gridIndex(s, t, e) {
  const n = [];
  for (let i = 0; i < t; i++) {
    for (let r = 0; r < s; r++) {
      const o = i * (s + 1) + r;
      const a = o + 1;
      const l = o + s + 1;
      const c = l + 1;
      e ? n.push(o, l, a, a, l, c) : n.push(o, a, l, a, c, l);
    }
  }
  return n;
}
export function latheGeometry(s, t = 96) {
  t = 48;
  const e = [];
  const n = [];
  const i = [0];
  for (let a = 1; a < s.length; a++) {
    i.push(i[a - 1] + Math.hypot(s[a][0] - s[a - 1][0], s[a][1] - s[a - 1][1]));
  }
  s.forEach(([a, l], c) => {
    for (let h = 0; h <= t; h++) {
      const f = -Math.PI + (TAU * h) / t;
      e.push(a * Math.sin(f), l, a * Math.cos(f));
      n.push(h / t, i[c] / i[i.length - 1]);
    }
  });
  const r = makeGeometry(e, n, gridIndex(t, s.length - 1));
  const o = r.attributes.normal;
  for (let a = 0; a < s.length; a++) {
    const l = a * (t + 1);
    const c = l + t;
    const h = new Vector3()
      .fromBufferAttribute(o, l)
      .add(new Vector3().fromBufferAttribute(o, c))
      .normalize();
    o.setXYZ(l, h.x, h.y, h.z);
    o.setXYZ(c, h.x, h.y, h.z);
  }
  return r;
}
function inkLineGeometry(s, t = 1.9, e = false) {
  const n = new CatmullRomCurve3(
    s.map((c) => new Vector3(...c)),
    e,
    'centripetal',
  );
  const i = Math.max(5, Math.min(260, Math.round((n.getLength() / 3.2) * DETAIL)));
  const r = new TubeGeometry(n, i, t, 4, e);
  const o = r.attributes.position;
  const a = random() * 40;
  const l = n.getSpacedPoints(i);
  for (let c = 0; c <= i; c++) {
    const h = 1 + 0.26 * wobble(e ? Math.sin((c / i) * TAU) * 9 : c * 0.5, a);
    const f = n.getPointAt(c / i);
    const u = 4;
    for (let p = 0; p <= u; p++) {
      const d = c * (u + 1) + p;
      o.setXYZ(d, f.x + (o.getX(d) - f.x) * h, f.y + (o.getY(d) - f.y) * h, f.z + (o.getZ(d) - f.z) * h);
    }
  }
  return r;
}
export const polar = (s, t, e) => [s * Math.sin(t), e, s * Math.cos(t)];
const SVG_NS = 'http://www.w3.org/2000/svg';
const pathCache = {};
export function samplePath(s, t = 2.5) {
  const e = s + t;
  if (pathCache[e]) {
    return pathCache[e];
  }
  const n = [];
  for (const i of s.match(/M[^M]*/g)) {
    const r = document.createElementNS(SVG_NS, 'path');
    r.setAttribute('d', i);
    const o = r.getTotalLength();
    const a = Math.max(2, Math.ceil(o / t));
    const l = [];
    for (let c = 0; c <= a; c++) {
      const h = r.getPointAtLength((o * c) / a);
      l.push([h.x, h.y]);
    }
    n.push({
      pts: l,
      closed: /z\s*$/i.test(i),
    });
  }
  return (pathCache[e] = n);
}
export function pathPainter(s, t, e, n = 1) {
  const i = (r, o, a, l = 5, c) => {
    const h = c
      ? new DOMMatrix(
          c
            .replace(
              /(translate|scale)\(([^)]*)\)/g,
              (f, u, p) =>
                `${u}(${p
                  .trim()
                  .split(/[ ,]+/)
                  .map((d) => (u === 'translate' ? d + 'px' : d))
                  .join(',')})`,
            )
            .replace(/rotate\(([^)]*)\)/g, 'rotate($1deg)'),
        )
      : null;
    for (const { pts: f, closed: u } of samplePath(r)) {
      const p = f.map(([d, v]) => {
        if (h) {
          const m = h.a * d + h.c * v + h.e;
          v = h.b * d + h.d * v + h.f;
          d = m;
        }
        return e(d, v);
      });
      if (o) {
        fillPolygon(s, p, t[o]);
      }
      if (a) {
        brush(s, p, l * n, t[a], false);
      }
    }
  };
  i.e = (r, o, a, l, c, h = 'K', f = 5, u) =>
    i(`M${r - a} ${o} a${a} ${l} 0 1 0 ${2 * a} 0 a${a} ${l} 0 1 0 ${-2 * a} 0 Z`, c, h, f, u);
  return i;
}
const spiralPoints = (s, t, e, n = 1.6, i = 1) =>
  Array.from(
    {
      length: Math.round(40 * n) + 1,
    },
    (r, o) => {
      const a = Math.round(40 * n);
      const l = (i * TAU * n * o) / a;
      const c = e * (1 - (o / a) * 0.86);
      return [s + c * Math.cos(l), t + c * Math.sin(l)];
    },
  );
export const spiralPath = (...s) =>
  'M' +
  spiralPoints(...s)
    .map((t) => t.map((e) => e.toFixed(1)).join(' '))
    .join(' L');
const vec3 = (s) => new Vector3(...s);
export const Sculptor = class {
  constructor(t, e = 7) {
    seed = e;
    this.C = PALETTES[t];
    this.team = t;
    this.paints = new Map();
    this.hulls = [];
    this.inks = [];
    this.mx = [new Matrix4()];
    this.fc = {};
  }
  get m() {
    return this.mx[this.mx.length - 1];
  }
  with(t, e) {
    this.mx.push(this.m.clone().multiply(t));
    e();
    this.mx.pop();
  }
  at(t, e, n, i = [1, 1, 1]) {
    const r = new Matrix4().compose(vec3(t), new Quaternion().setFromEuler(new Euler(...e)), vec3(i));
    this.with(r, n);
  }
  both(t) {
    t(1);
    this.with(new Matrix4().makeScale(-1, 1, 1), () => t(-1));
  }
  bake(t) {
    const e = t.clone();
    e.applyMatrix4(this.m);
    if (this.m.determinant() < 0) {
      const n = e.index.array;
      for (let i = 0; i < n.length; i += 3) {
        const r = n[i];
        n[i] = n[i + 1];
        n[i + 1] = r;
      }
    }
    return e;
  }
  add(t, e, n = 1) {
    const i = this.bake(t);
    this.paints.has(e) || this.paints.set(e, []);
    this.paints.get(e).push(i);
    if (n) {
      const r = new BufferGeometry();
      r.setAttribute('position', i.attributes.position.clone());
      r.setIndex(i.index.clone());
      const o = mergeVertices(r, 0.01);
      o.computeVertexNormals();
      const a = n === true ? 1 : n;
      const l = o.attributes.normal;
      if (a !== 1) {
        for (let c = 0; c < l.count; c++) {
          l.setXYZ(c, l.getX(c) * a, l.getY(c) * a, l.getZ(c) * a);
        }
      }
      this.hulls.push(o);
    }
    return t;
  }
  line(t, e, n) {
    this.inks.push(this.bake(inkLineGeometry(t, e, n)));
  }
  ring(t, e, n = 2) {
    this.line(
      Array.from(
        {
          length: 40,
        },
        (i, r) => polar(t + 0.2, (r / 40) * TAU, e + wobble(Math.sin((r / 40) * TAU) * 6, e) * 0.7),
      ),
      n,
      true,
    );
  }
  flat(t, e = 512, n = 128) {
    return (
      this.fc[t] ||
      (this.fc[t] = printMaterial(
        paintTexture(e, n, (i) => {
          i.fillStyle = t;
          i.fillRect(0, 0, e, n);
        }),
      ))
    );
  }
  F(t) {
    return this.flat(this.C[t]);
  }
  tex(t, e, n, i, r) {
    return printMaterial(paintTexture(t, e, n, i), r);
  }
  loft(t, e, { seg: n = 64, n: i = 5, hull: r = 1, e: o = 2, caps: a = true, capMat: l } = {}) {
    const c = t.map((g) => [g[0], g[1], g[2], g[3] || 0, g[4] || 0]);
    const h = [];
    const f = (g, y, M, A, b) =>
      0.5 *
      (2 * y + (-g + M) * b + (2 * g - 5 * y + 4 * M - A) * b * b + (-g + 3 * y - 3 * M + A) * b * b * b);
    for (let g = 0; g < c.length - 1; g++) {
      for (let y = 0; y < i; y++) {
        const M = y / i;
        const A = c[Math.max(0, g - 1)];
        const b = c[g];
        const x = c[g + 1];
        const S = c[Math.min(c.length - 1, g + 2)];
        h.push(b.map((T, E) => (i === 1 ? b[E] : f(A[E], b[E], x[E], S[E], M))));
      }
    }
    h.push(c[c.length - 1]);
    const u = (g, y) => {
      const M = Math.sin(y);
      const A = Math.cos(y);
      const b = o === 2 ? 1 : Math.pow(Math.pow(Math.abs(M), o) + Math.pow(Math.abs(A), o), -1 / o);
      return [g[3] + g[1] * M * b, g[0], g[4] + g[2] * A * b];
    };
    const p = [];
    const d = [];
    const v = [0];
    for (let g = 1; g < h.length; g++) {
      v.push(v[g - 1] + Math.hypot(h[g][0] - h[g - 1][0], h[g][1] - h[g - 1][1]));
    }
    h.forEach((g, y) => {
      for (let M = 0; M <= n; M++) {
        p.push(...u(g, -Math.PI + (TAU * M) / n));
        d.push(M / n, v[y] / v[v.length - 1]);
      }
    });
    const m = makeGeometry(p, d, gridIndex(n, h.length - 1));
    smoothSeam(m, n, h.length);
    this.add(m, e, r);
    if (a) {
      for (const [g, y] of [
        [h[0], 0],
        [h[h.length - 1], 1],
      ]) {
        if (g[1] < 1) {
          continue;
        }
        const M = [g[3], g[0], g[4]];
        const A = [0.5, 0.5];
        const b = [];
        for (let x = 0; x <= n; x++) {
          M.push(...u(g, (TAU * x) / n));
          A.push(0.5, 0.5);
          if (x) {
            y ? b.push(0, x, x + 1) : b.push(0, x + 1, x);
          }
        }
        this.add(makeGeometry(M, A, b), l || e, 0);
      }
    }
    const _ = (g) => {
      let y = 0;
      for (; y < h.length - 2 && h[y + 1][0] < g;) {
        y++;
      }
      const M = h[y];
      const A = h[y + 1];
      const b = Math.max(0, Math.min(1, (g - M[0]) / (A[0] - M[0] || 1)));
      return M.map((x, S) => x + (A[S] - x) * b);
    };
    return {
      at: (g, y, M = 0) => {
        const A = _(y);
        return u([A[0], A[1] + M, A[2] + M, A[3], A[4]], g);
      },
      rho: (g, y) => {
        const M = _(y);
        return Math.hypot(M[1] * Math.cos(g), M[2] * Math.sin(g));
      },
      h0: h[0][0],
      h1: h[h.length - 1][0],
      len: v[v.length - 1],
    };
  }
  girdle(t, e, n = 0, i = 2) {
    this.line(
      Array.from(
        {
          length: 44,
        },
        (r, o) => t.at((o / 44) * TAU, e, n),
      ),
      i,
      true,
    );
  }
  relief(t, e, n, i, r, o, { rings: a = 8, edge: l = 2, hull: c = 1 } = {}) {
    const h = i.length;
    const f = [];
    const u = [];
    const p = i.map((E) => E[0]);
    const d = i.map((E) => E[1]);
    const v = Math.min(...p);
    const m = Math.max(...p);
    const _ = Math.min(...d);
    const g = Math.max(...d);
    const y = typeof r == 'function' ? r : () => r;
    const M = (E, C) => {
      let L = e;
      const D = Math.sign(E);
      const N = Math.abs(E);
      const O = 6;
      for (let G = 0; G < O; G++) {
        L += (D * N) / O / t.rho(L, n + C);
      }
      return L;
    };
    const A = (E, C, L) => t.at(M(E, C), n + C, L);
    const b = (v + m) / 2;
    const x = (_ + g) / 2;
    const S = [];
    for (let E = 0; E <= a; E++) {
      S.push([E / a, y(E / a)]);
    }
    S.push([1, -4]);
    S.forEach(([E, C]) => {
      for (let L = 0; L <= h; L++) {
        const D = i[L % h];
        const N = b + (D[0] - b) * E;
        const O = x + (D[1] - x) * E;
        f.push(...A(N, O, C));
        u.push((N - v) / (m - v), (O - _) / (g - _));
      }
    });
    let T = 0;
    for (let E = 0; E < h; E++) {
      const C = i[E];
      const L = i[(E + 1) % h];
      T += C[0] * L[1] - L[0] * C[1];
    }
    this.add(makeGeometry(f, u, gridIndex(h, S.length - 1, T > 0)), o, c);
    if (l) {
      this.line(
        i.filter((E, C) => C % 2 === 0).map((E) => A(E[0], E[1], y(1))),
        l,
        true,
      );
    }
    return A;
  }
  pipe(t, e, n, { s: i = [1, 0, 0], n: r, seg: o = 24, cap: a = [1, 1], hull: l = 1, closed: c } = {}) {
    o = Math.max(8, Math.round(o * 0.6));
    const h = new CatmullRomCurve3(t.map(vec3), false, 'centripetal');
    const f = t.length - 1;
    r = Math.max(f * 3, Math.round((r || f * 7) * 0.5));
    const u = vec3(i);
    const p = e.map((S) => (Array.isArray(S) ? S : [S, S]));
    const d = [];
    const v = (S) => {
      const T = S * f;
      const E = Math.min(f - 1, Math.floor(T));
      const C = T - E;
      const L = C * C * (3 - 2 * C) * 0.5 + C * 0.5;
      return [0, 1].map((D) => p[E][D] + (p[E + 1][D] - p[E][D]) * L);
    };
    const m = (S) => {
      const T = h.getPoint(S);
      const E = h.getTangent(S);
      const C = E.clone().cross(u).normalize();
      const L = C.clone().cross(E).normalize();
      return {
        c: T,
        T: E,
        up: C,
        sd: L,
      };
    };
    const _ = m(0);
    const g = m(1);
    const y = 5;
    if (a[0]) {
      for (let S = 0; S < y; S++) {
        const T = ((S / y) * Math.PI) / 2;
        const E = v(0);
        d.push([
          {
            ..._,
            c: _.c.clone().addScaledVector(_.T, -Math.cos(T) * Math.min(...E) * a[0]),
          },
          E.map((C) => C * Math.sin(T)),
          0,
        ]);
      }
    }
    for (let S = 0; S <= r; S++) {
      d.push([m(S / r), v(S / r), S / r]);
    }
    if (a[1]) {
      for (let S = y - 1; S >= 0; S--) {
        const T = ((S / y) * Math.PI) / 2;
        const E = v(1);
        d.push([
          {
            ...g,
            c: g.c.clone().addScaledVector(g.T, Math.cos(T) * Math.min(...E) * a[1]),
          },
          E.map((C) => C * Math.sin(T)),
          1,
        ]);
      }
    }
    const M = (S, T, E, C = 0) =>
      S.c
        .clone()
        .addScaledVector(S.sd, (T[0] + C) * Math.sin(E))
        .addScaledVector(S.up, (T[1] + C) * Math.cos(E))
        .toArray();
    const A = [];
    const b = [];
    d.forEach(([S, T, E]) => {
      for (let C = 0; C <= o; C++) {
        A.push(...M(S, T, -Math.PI + (TAU * C) / o));
        b.push(C / o, E);
      }
    });
    const x = makeGeometry(A, b, gridIndex(o, d.length - 1));
    faceOutward(x);
    smoothSeam(x, o, d.length);
    this.add(x, n, l);
    for (const [S, T] of [
      [0, 0],
      [1, d.length - 1],
    ]) {
      if (!a[S]) {
        const [E, C] = d[T];
        const L = E.c.toArray();
        const D = [0.5, S];
        const N = [];
        for (let z = 0; z <= o; z++) {
          L.push(...M(E, C, (TAU * z) / o));
          D.push(0.5, S);
          if (z) {
            S ? N.push(0, z + 1, z) : N.push(0, z, z + 1);
          }
        }
        const O = makeGeometry(L, D, N);
        if (new Vector3().fromBufferAttribute(O.attributes.normal, 0).dot(E.T) * (S ? 1 : -1) < 0) {
          const z = O.index.array;
          for (let Y = 0; Y < z.length; Y += 3) {
            const H = z[Y];
            z[Y] = z[Y + 1];
            z[Y + 1] = H;
          }
          O.computeVertexNormals();
        }
        this.add(O, (c && c[S]) || n, 0);
      }
    }
    return {
      at: (S, T, E = 0) => M(m(S), v(S), T, E),
      band: (S, T = 0, E = 2) =>
        this.line(
          Array.from(
            {
              length: 28,
            },
            (C, L) => M(m(S), v(S), (L / 28) * TAU, T),
          ),
          E,
          true,
        ),
    };
  }
  ell(t, e, n, { rot: i = [0, 0, 0], hull: r = 1, seg: o = 32 } = {}) {
    o = Math.max(8, Math.round(o * 0.6));
    const a = new SphereGeometry(1, o, Math.round(o * 0.6), -Math.PI / 2);
    a.scale(...e);
    const l = new Matrix4().compose(vec3(t), new Quaternion().setFromEuler(new Euler(...i)), vec3([1, 1, 1]));
    a.applyMatrix4(l);
    this.add(a, n, r);
  }
  slab(t, e, n, { ox: i = 200, oy: r = 600, hull: o = 1, bevel: a = 1.5, bs: l = 0 } = {}) {
    let c = (typeof t == 'string' ? samplePath(t, 4)[0].pts : t).map(([d, v]) => new Vector2(d - i, r - v));
    if (c[0].distanceTo(c[c.length - 1]) < 0.5) {
      c = c.slice(0, -1);
    }
    const h = new ExtrudeGeometry(new Shape(c), {
      depth: e - 2 * a,
      bevelEnabled: a > 0,
      bevelSize: l,
      bevelThickness: a,
      bevelSegments: 1,
      curveSegments: 1,
    });
    h.translate(0, 0, -e / 2 + a);
    h.computeBoundingBox();
    const f = h.boundingBox;
    const u = h.attributes.position;
    const p = h.attributes.uv;
    for (let d = 0; d < u.count; d++) {
      p.setXY(
        d,
        0.006 + (0.988 * (u.getX(d) - f.min.x)) / (f.max.x - f.min.x),
        0.006 + (0.988 * (u.getY(d) - f.min.y)) / (f.max.y - f.min.y),
      );
    }
    h.clearGroups();
    this.add(mergeVertices(h, 0.001), n, o);
    return f;
  }
  slabTex(t, e, n, i = 4, r) {
    const o = samplePath(t, 4)[0].pts;
    const a = o.map((v) => v[0]);
    const l = o.map((v) => v[1]);
    const c = Math.min(...a);
    const h = Math.max(...a);
    const f = Math.min(...l);
    const u = Math.max(...l);
    const p = Math.max(8, Math.round((h - c) * i));
    const d = Math.max(8, Math.round((u - f) * i));
    return this.tex(
      p,
      d,
      (v) => {
        v.fillStyle = this.C[e];
        v.fillRect(0, 0, p, d);
        if (n) {
          n(pathPainter(v, this.C, (m, _) => [(m - c) * i, (_ - f) * i], i));
        }
      },
      r || {
        grain: 0.7,
      },
    );
  }
  sheet(t, e, n, i, r = 2) {
    i.side = DoubleSide;
    const o = [];
    const a = [];
    for (let l = 0; l <= n; l++) {
      for (let c = 0; c <= e; c++) {
        o.push(...t(c / e, l / n));
        a.push(c / e, 1 - l / n);
      }
    }
    this.add(makeGeometry(o, a, gridIndex(e, n)), i, 0);
    if (r) {
      const l = [];
      for (let c = 0; c < e; c += 2) {
        l.push(t(c / e, 0));
      }
      for (let c = 0; c < n; c += 2) {
        l.push(t(1, c / n));
      }
      for (let c = e; c > 0; c -= 2) {
        l.push(t(c / e, 1));
      }
      for (let c = n; c > 0; c -= 2) {
        l.push(t(0, c / n));
      }
      this.line(l, r, true);
    }
  }
  lotus(t) {
    const e = this.C;
    const n = t / 116;
    const i = (o, a, l = 1) => this.add(o, a, l);
    i(
      latheGeometry(
        [
          [0, 0],
          [128 * n, 0],
        ],
        64,
      ),
      this.F('S'),
      0,
    );
    i(
      latheGeometry([
        [128 * n, 0],
        [122 * n, 22],
      ]),
      this.tex(2048, 64, (o, a, l) => {
        o.fillStyle = e.S;
        o.fillRect(0, 0, a, l);
        brush(
          o,
          Array.from(
            {
              length: 90,
            },
            (c, h) => [(h * a) / 89, l * 0.42 + Math.sin((h / 89) * TAU * 5) * 3],
          ),
          5,
          e.K,
        );
      }),
    );
    i(
      latheGeometry([
        [122 * n, 22],
        [90 * n, 22],
      ]),
      this.F('S'),
    );
    i(
      latheGeometry([
        [98 * n, 22],
        [98 * n, 74],
      ]),
      this.F('C'),
      0,
    );
    this.ring(128 * n, 1, 2.2);
    this.ring(122 * n, 22, 2);
    const r = (o, a, l, c) => {
      const h = 6;
      const f = 8;
      const u = [];
      const p = [];
      const d = (g, y) => {
        const M =
          c.w * n * Math.pow(Math.sin(Math.PI * Math.min(1, y * 0.72 + 0.28)), 0.8) * (y > 0.98 ? 0 : 1);
        const A = c.r * n + c.out * n * Math.pow(y, 1.7) - g * g * 5 * (1 - y) + Math.sin(y * Math.PI) * 5;
        return polar(A, o + (g * M) / A, 22 + c.h * y);
      };
      for (let g = 0; g <= f; g++) {
        for (let y = 0; y <= h; y++) {
          u.push(...d((y / h) * 2 - 1, g / f));
          p.push(y / h, g / f);
        }
      }
      const v = 'petal' + a;
      const m =
        this.fc[v] ||
        (this.fc[v] = printMaterial(
          paintTexture(
            128,
            192,
            (g, y, M) => {
              g.fillStyle = a;
              g.fillRect(0, 0, y, M);
              if (l) {
                brush(
                  g,
                  [
                    [y * 0.46, M * 0.92],
                    [y * 0.44, M * 0.6],
                    [y * 0.52, M * 0.3],
                  ],
                  6,
                  l,
                );
                brush(
                  g,
                  [
                    [y * 0.68, M * 0.9],
                    [y * 0.68, M * 0.68],
                    [y * 0.63, M * 0.52],
                  ],
                  5,
                  l,
                );
              }
            },
            {
              grain: 0.5,
            },
          ),
          DoubleSide,
        ));
      i(makeGeometry(u, p, gridIndex(h, f)), m, 0);
      const _ = [];
      for (let g = 0; g <= f; g += 2) {
        _.push(d(-1, g / f));
      }
      for (let g = f - 2; g >= 0; g -= 2) {
        _.push(d(1, g / f));
      }
      this.line(_, 1.8);
    };
    for (let o = 0; o < 16; o++) {
      r(((o + 0.5) * TAU) / 16, e.C, null, {
        w: 19,
        r: 98,
        out: 15,
        h: 60,
      });
    }
    for (let o = 0; o < 16; o++) {
      r((o * TAU) / 16, e.P, e.M, {
        w: 23,
        r: 104,
        out: 19,
        h: 55,
      });
    }
  }
  seat(t) {
    const e = t / 116;
    this.add(
      latheGeometry([
        [98 * e, 72],
        [93 * e, 78],
        [0, 78],
      ]),
      this.F('C'),
      1,
    );
    this.ring(93 * e, 78, 1.8);
  }
  done() {
    const t = new Group();
    const e = false;
    for (const [n, i] of this.paints) {
      t.add(
        new Mesh(i.length > 1 ? mergeGeometries(i.map((r) => pickAttributes(r))) : pickAttributes(i[0]), n),
      );
    }
    if (this.hulls.length && !false) {
      t.add(
        new Mesh(mergeGeometries(this.hulls.map((n) => pickAttributes(n, 1))), e ? e.hull : outlineMaterial),
      );
    }
    if (this.inks.length) {
      t.add(new Mesh(mergeGeometries(this.inks.map((n) => pickAttributes(n, 1))), e ? e.ink : inkMaterial));
    }
    return t;
  }
};
function pickAttributes(s, t) {
  const e = new BufferGeometry();
  for (const n of t ? ['position', 'normal'] : ['position', 'normal', 'uv']) {
    e.setAttribute(n, s.attributes[n]);
  }
  e.setIndex(s.index);
  return e;
}
function faceOutward(s) {
  const t = s.attributes.position.array;
  const e = s.index.array;
  let n = 0;
  for (let i = 0; i < e.length; i += 3) {
    const r = e[i] * 3;
    const o = e[i + 1] * 3;
    const a = e[i + 2] * 3;
    n +=
      t[r] * (t[o + 1] * t[a + 2] - t[o + 2] * t[a + 1]) -
      t[r + 1] * (t[o] * t[a + 2] - t[o + 2] * t[a]) +
      t[r + 2] * (t[o] * t[a + 1] - t[o + 1] * t[a]);
  }
  if (n < 0) {
    for (let i = 0; i < e.length; i += 3) {
      const r = e[i];
      e[i] = e[i + 1];
      e[i + 1] = r;
    }
    s.computeVertexNormals();
  }
  return s;
}
export function smoothSeam(s, t, e) {
  const n = s.attributes.normal;
  for (let i = 0; i < e; i++) {
    const r = i * (t + 1);
    const o = r + t;
    const a = new Vector3()
      .fromBufferAttribute(n, r)
      .add(new Vector3().fromBufferAttribute(n, o))
      .normalize();
    n.setXYZ(r, a.x, a.y, a.z);
    n.setXYZ(o, a.x, a.y, a.z);
  }
}
