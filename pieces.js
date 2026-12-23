// The six Đông Hồ chess pieces, each built from code with the Sculptor toolkit.
//
//   BUILDERS.vua('son')   // -> THREE.Group; team is 'son' (red) or 'cham' (indigo)
//
// Converted from the design's bundled co3d.js. The numbers are measured against the drawings.

import { CircleGeometry, TorusGeometry } from 'three';
import {
  Sculptor,
  TAU,
  arcPoints,
  brush,
  fillPolygon,
  gridIndex,
  latheGeometry,
  makeGeometry,
  paintTexture,
  pathPainter,
  polar,
  printMaterial,
  samplePath,
  smoothSeam,
  spiralPath,
  wobble,
} from './sculpt.js';

const towerRadius = (s) => {
  const t = (338 - s) / 206;
  return 54 + 30 * Math.max(0, t) ** 2;
};
const starPoints = (s, t, e, n) =>
  Array.from(
    {
      length: n * 2,
    },
    (i, r) => {
      const o = r % 2 ? e * 0.42 : e;
      const a = (r * Math.PI) / n;
      return [s + o * Math.sin(a), t - o * Math.cos(a)];
    },
  );
function buildRook(s = 'son') {
  const t = new Sculptor(s);
  const e = t.C;
  const n = (x, S, T = true) => t.add(x, S, T ? 1 : 0);
  const i = (x, S, T) => t.line(x, S, T);
  const r = (x, S, T) => t.ring(x, S, T);
  const o = (x) => t.flat(x);
  t.lotus(116);
  n(
    latheGeometry([
      [108, 74],
      [104, 110],
    ]),
    printMaterial(
      paintTexture(2048, 110, (x, S, T) => {
        x.fillStyle = e.S;
        x.fillRect(0, 0, S, T);
        const E = 30;
        const C = S / E;
        for (let L = 0; L < E; L++) {
          const D = (L + 0.5) * C;
          const N = T * 0.74;
          fillPolygon(x, arcPoints(D, N, C * 0.46, Math.PI, TAU, 18, T * 0.52), L % 2 ? e.C : e.M);
          brush(x, arcPoints(D, N, C * 0.46, Math.PI, TAU, 18, T * 0.52), 7, e.K);
          brush(x, arcPoints(D, N, C * 0.2, Math.PI, TAU, 12, T * 0.24), 5.5, e.K);
        }
        brush(
          x,
          Array.from(
            {
              length: 60,
            },
            (L, D) => [(D * S) / 59, T * 0.75],
          ),
          6,
          e.K,
        );
      }),
    ),
  );
  n(
    latheGeometry([
      [90, 74],
      [108, 74],
    ]),
    o(e.S),
    false,
  );
  n(
    latheGeometry([
      [104, 110],
      [84, 110],
    ]),
    o(e.S),
  );
  r(108, 74.5);
  r(104, 110);
  n(
    latheGeometry([
      [100, 110],
      [92, 133],
    ]),
    o(e.A),
  );
  n(
    latheGeometry([
      [92, 133],
      [78, 133],
    ]),
    o(e.A),
  );
  r(100, 111);
  r(92, 133);
  const a = [];
  for (let x = 0; x <= 24; x++) {
    const S = 132 + (206 * x) / 24;
    a.push([towerRadius(S), S]);
  }
  n(
    latheGeometry(a),
    printMaterial(
      paintTexture(2880, 1200, (x, S, T) => {
        x.fillStyle = e.M;
        x.fillRect(0, 0, S, T);
        const E = 9;
        const C = T / E;
        const L = 15;
        for (let D = 0; D < E; D++) {
          const N = D * C;
          if (D) {
            brush(
              x,
              Array.from(
                {
                  length: 70,
                },
                (O, G) => [(G * S) / 69, N + Math.sin((G / 69) * TAU * 6 + D) * 4],
              ),
              13,
              e.K,
            );
          }
          for (let O = 0; O < L; O++) {
            const G = ((O + (D % 2 ? 0.5 : 0) + 0.08 * wobble(O * 7 + D)) * S) / L;
            brush(
              x,
              [
                [G, N],
                [G + wobble(O + D) * 8, N + C],
              ],
              13,
              e.K,
            );
          }
        }
      }),
    ),
  );
  r(84, 133.5);
  const l = (x, S, T, E, C, L = 10) => {
    const D = T.length;
    const N = [];
    const O = [];
    const G = T.map((X) => X[0]);
    const z = T.map((X) => X[1]);
    const Y = Math.min(...G);
    const H = Math.max(...G);
    const K = Math.min(...z);
    const st = Math.max(...z);
    const _t = (X, ht, Et) => {
      const Dt = S + ht;
      const xt = towerRadius(Dt);
      return polar(xt + Et, x + X / xt, Dt);
    };
    const Ft = [];
    for (let X = 0; X <= L; X++) {
      Ft.push([X / L, E(X / L)]);
    }
    Ft.push([1, -3]);
    Ft.forEach(([X, ht]) => {
      for (let Et = 0; Et <= D; Et++) {
        const Dt = T[Et % D];
        N.push(..._t(Dt[0] * X, Dt[1] * X, ht));
        O.push((Dt[0] * X - Y) / (H - Y), (Dt[1] * X - K) / (st - K));
      }
    });
    n(makeGeometry(N, O, gridIndex(D, Ft.length - 1)), printMaterial(C));
    return (X, ht) => T.map((Et) => _t(Et[0] * X, Et[1] * X, ht));
  };
  const c = Array.from(
    {
      length: 40,
    },
    (x, S) => [33 * Math.cos((-S / 40) * TAU), 33 * Math.sin((-S / 40) * TAU)],
  );
  const h = paintTexture(
    420,
    420,
    (x, S) => {
      const T = S / 2;
      const E = S / 66;
      x.fillStyle = e.S;
      x.fillRect(0, 0, S, S);
      fillPolygon(x, arcPoints(T, T, 24 * E, 0, TAU, 50), e.C);
      brush(x, arcPoints(T, T, 24 * E, 0, TAU, 50), 3.6 * E, e.K);
      const C = starPoints(T, T, 19 * E, 12);
      fillPolygon(x, C, e.M);
      brush(x, C, 2.6 * E, e.K, true);
    },
    {
      grain: 0.7,
    },
  );
  for (const x of [0, Math.PI]) {
    const S = l(x, 262, c, (T) => (T < 0.72 ? 3 : 7), h);
    i(S(1, 7), 2.2, true);
  }
  const f = (x, S) => {
    const T = [[-x, 0]];
    const E = 22;
    const C = S - x;
    for (let L = 1; L <= 4; L++) {
      T.push([-x, (C * L) / 4]);
    }
    for (let L = 1; L < E; L++) {
      const D = Math.PI - (Math.PI * L) / E;
      T.push([x * Math.cos(D), C + x * Math.sin(D)]);
    }
    for (let L = 4; L >= 0; L--) {
      T.push([x, (C * L) / 4]);
    }
    for (let L = 1; L < 8; L++) {
      T.push([x - (2 * x * L) / 8, 0]);
    }
    return T;
  };
  const u = (x, S, T, E, C, L = 1) => x.map(([D, N]) => [((D * L + S) / (2 * S)) * E, C - ((N * L) / T) * C]);
  const p = f(38, 86);
  const d = paintTexture(
    456,
    516,
    (x, S, T) => {
      x.fillStyle = e.S;
      x.fillRect(0, 0, S, T);
      const E = T - 288;
      const C = S / 2;
      for (const D of [-60, -30, 0, 30, 60]) {
        const N = ((D - 90) * Math.PI) / 180;
        brush(
          x,
          [
            [C + 156 * Math.cos(N), E + 156 * Math.sin(N)],
            [C + 240 * Math.cos(N), E + 240 * Math.sin(N)],
          ],
          17,
          e.K,
        );
      }
      for (const D of [0.62, 0.82]) {
        for (const N of [0, S - 66]) {
          brush(
            x,
            [
              [N, T * D],
              [N + 66, T * D],
            ],
            15,
            e.K,
          );
        }
      }
      const L = u(p, 38, 86, S, T, 0.72);
      fillPolygon(x, L, e.K);
      fillPolygon(x, u(p, 38, 86, S, T, 0.6), e.A);
      brush(
        x,
        [
          [C, T],
          [C, T * 0.42],
        ],
        20,
        e.K,
      );
      for (const D of [C - 34, C + 34]) {
        fillPolygon(x, arcPoints(D, T * 0.74, 16, 0, TAU, 20), e.S);
        brush(x, arcPoints(D, T * 0.74, 16, 0, TAU, 20), 8, e.K);
      }
    },
    {
      grain: 0.8,
    },
  );
  {
    const x = l(0, 134, p, (S) => (S < 0.7 ? 1.5 : 8), d, 12);
    i(x(1, 8), 2.2, true);
    i(x(0.71, 8), 1.7, true);
  }
  const v = f(16, 66);
  const m = paintTexture(192, 396, (x, S, T) => {
    x.fillStyle = e.S;
    x.fillRect(0, 0, S, T);
    fillPolygon(
      x,
      u(
        v.map(([E, C]) => [E, C]),
        16,
        66,
        S,
        T,
        1,
      ).map(([E, C]) => [S / 2 + (E - S / 2) * 0.52, T * 0.5 + (C - T * 0.5) * 0.74]),
      e.K,
    );
  });
  for (const [x, S] of [
    [Math.PI / 2, 142],
    [-Math.PI / 2, 142],
    [Math.PI / 2, 236],
    [-Math.PI / 2, 236],
    [Math.PI, 142],
  ]) {
    const T = l(x, S, v, () => 5, m);
    i(T(1, 5), 2, true);
  }
  n(
    latheGeometry([
      [63, 326],
      [65, 335],
      [62, 344],
    ]),
    o(e.S),
  );
  n(
    latheGeometry([
      [52, 326],
      [63, 326],
    ]),
    o(e.S),
    false,
  );
  r(63.5, 326);
  r(62.5, 344);
  const _ = [];
  for (let x = 0; x <= 10; x++) {
    const S = ((x / 10) * Math.PI) / 2;
    _.push([58 + 36 * Math.sin(S), 340 + 36 * (1 - Math.cos(S))]);
  }
  n(latheGeometry(_), o(e.M, 2048, 160));
  n(
    latheGeometry([
      [94, 376],
      [94, 458],
    ]),
    printMaterial(
      paintTexture(2880, 400, (x, S, T) => {
        x.fillStyle = e.M;
        x.fillRect(0, 0, S, T);
        const E = (O) => T - ((O - 376) / 82) * T;
        const C = E(430);
        const L = E(386);
        x.fillStyle = e.C;
        x.fillRect(0, C, S, L - C);
        const D = 24;
        const N = S / D;
        x.save();
        x.beginPath();
        x.rect(0, C, S, L - C);
        x.clip();
        for (const [O, G, z] of [
          [0, C + (L - C) * 0.62, e.S],
          [0.5, C + (L - C) * 1, e.A],
        ]) {
          for (let Y = -1; Y <= D; Y++) {
            const H = (Y + 0.5 + O) * N;
            const K = arcPoints(H, G, N * 0.5, Math.PI, TAU, 20, (L - C) * 0.4);
            fillPolygon(x, [...K, [H + N * 0.5, G + 80], [H - N * 0.5, G + 80]], z);
            brush(x, K, 12, e.K);
            brush(x, arcPoints(H, G, N * 0.24, Math.PI, TAU, 14, (L - C) * 0.19), 10, e.K);
          }
        }
        x.restore();
        for (const O of [C, L]) {
          brush(
            x,
            Array.from(
              {
                length: 70,
              },
              (G, z) => [(z * S) / 69, O + Math.sin((z / 69) * TAU * 7) * 3],
            ),
            14,
            e.K,
          );
        }
      }),
    ),
  );
  n(
    latheGeometry([
      [94, 458],
      [71, 458],
    ]),
    o(e.M),
    false,
  );
  n(
    latheGeometry([
      [71, 458],
      [71, 436],
    ]),
    o(e.W),
    false,
  );
  r(94, 458, 1.9);
  r(71, 458, 1.9);
  const g = new CircleGeometry(71, 64);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 437, 0);
  n(
    g,
    printMaterial(
      paintTexture(568, 568, (x, S) => {
        const T = S / 2;
        x.fillStyle = e.W;
        x.fillRect(0, 0, S, S);
        brush(x, arcPoints(T, T, 272, 0, TAU, 80), 26, e.K);
        brush(x, arcPoints(T, T, 188, 0, TAU, 70), 17, e.S);
        const E = starPoints(T, T, 136, 12);
        fillPolygon(x, E, e.S);
        brush(x, E, 14, e.K, true);
        fillPolygon(x, arcPoints(T, T, 28, 0, TAU, 30), e.C);
        brush(x, arcPoints(T, T, 28, 0, TAU, 30), 11, e.K);
      }),
    ),
    false,
  );
  const y = o(e.M, 256, 128);
  const M = o(e.S, 256, 64);
  const A = (x, S, T, E, C) => {
    const O = [];
    const G = [];
    const z = [];
    const Y = (K, st) => {
      const _t = O.length / 3;
      for (let Ft = 0; Ft <= 1; Ft++) {
        for (let X = 0; X <= st; X++) {
          O.push(...K(X / st, Ft));
          G.push(X / st, Ft);
        }
      }
      gridIndex(st, 1).forEach((Ft) => z.push(Ft + _t));
    };
    const H = (K) => x - S + 2 * S * K;
    Y((K, st) => polar(94, H(K), T + (E - T) * st), 6);
    Y((K, st) => polar(71, H(1 - K), T + (E - T) * st), 6);
    Y((K, st) => polar(94 + -23 * st, H(K), E), 6);
    Y((K, st) => polar(94 + -23 * K, H(1), T + (E - T) * st), 1);
    Y((K, st) => polar(71 + 23 * K, H(0), T + (E - T) * st), 1);
    n(makeGeometry(O, G, z), C);
  };
  const b = (9.5 * Math.PI) / 180;
  for (let x = 0; x < 10; x++) {
    const S = (x * TAU) / 10;
    A(S, b, 456, 501, y);
    A(S, b, 501, 516, M);
    const T = (E) => {
      const C = [];
      for (let L = 0; L <= 5; L++) {
        C.push(polar(94, S - b + (2 * b * L) / 5, E));
      }
      C.push(polar(82, S + b, E));
      for (let L = 5; L >= 0; L--) {
        C.push(polar(71, S - b + (2 * b * L) / 5, E));
      }
      C.push(polar(82, S - b, E));
      return C;
    };
    i(T(516), 1.9, true);
    i(T(501), 1.6, true);
    for (const [E, C] of [
      [94, -1],
      [94, 1],
      [71, -1],
      [71, 1],
    ]) {
      i([polar(E, S + C * b, 458), polar(E, S + C * b, 487), polar(E, S + C * b, 516)], 1.9);
    }
  }
  return t.done();
}
const ROBE_CLOUDS = [
  [-50, 14, 14],
  [-46, 27, 27],
  [-38, 36, 36],
  [-26, 40.5, 41],
  [-8, 42, 42],
  [10, 40, 41],
  [24, 34, 37],
  [36, 24.5, 29],
  [44, 14, 18],
  [48, 4, 6],
];
function buildHead(s, t, e, n, { beard: i, war: r, hair: o = 0, wear: a } = {}) {
  const l = s.C;
  const c = 72;
  const h = 1536;
  const f = 600;
  const u = [];
  const p = [];
  const d = 5;
  const v = (A, b, x, S, T) =>
    0.5 * (2 * b + (-A + x) * T + (2 * A - 5 * b + 4 * x - S) * T * T + (-A + 3 * b - 3 * x + S) * T * T * T);
  const m = [];
  for (let A = 0; A < ROBE_CLOUDS.length - 1; A++) {
    for (let b = 0; b < d; b++) {
      const x = (S) => ROBE_CLOUDS[Math.max(0, Math.min(ROBE_CLOUDS.length - 1, S))];
      m.push([0, 1, 2].map((S) => v(x(A - 1)[S], x(A)[S], x(A + 1)[S], x(A + 2)[S], b / d)));
    }
  }
  m.push(ROBE_CLOUDS[ROBE_CLOUDS.length - 1]);
  m.reverse();
  for (const [A, b, x] of m) {
    for (let S = 0; S <= c; S++) {
      const T = -Math.PI + (TAU * S) / c;
      const E = b * Math.sin(T);
      let C = x * Math.cos(T);
      if (C > 0) {
        C += 9 * Math.exp(-(E * E) / 34 - (A - 7) ** 2 / (A < 7 ? 120 : 26));
        C += 2.6 * Math.exp(-(E * E) / 60 - (A - 27) ** 2 / 22);
        C -= 2.4 * Math.exp(-((Math.abs(E) - 17) ** 2) / 70 - (A + 3) ** 2 / 40);
      }
      u.push(t + E * n, e - A * n, C * n);
      p.push(S / c, (48 - A) / 98);
    }
  }
  const _ = makeGeometry(u, p, gridIndex(c, m.length - 1));
  smoothSeam(_, c, m.length);
  const g = (A) => ((A + 50) / 98) * f;
  const y = (A, b) => [(Math.asin(Math.max(-1, Math.min(1, A / 41.5))) / TAU + 0.5) * h, g(b)];
  const M = h / (TAU * 41.5);
  s.add(
    _,
    s.tex(
      h,
      f,
      (A) => {
        A.fillStyle = l.C;
        A.fillRect(0, 0, h, f);
        const b = pathPainter(A, l, y, M);
        b('M-29 14 a9 7 0 1 0 18 0 a9 7 0 1 0 -18 0 Z M11 14 a9 7 0 1 0 18 0 a9 7 0 1 0 -18 0 Z', 'P');
        r
          ? b('M-31 -19 Q-18 -20 -7 -10 M31 -19 Q18 -20 7 -10', null, 'K', 5)
          : b(
              'M-30 -13 Q-18 -26 -6 -12 Q-18 -18 -30 -13 Z M30 -13 Q18 -26 6 -12 Q18 -18 30 -13 Z',
              'K',
              'K',
              3,
            );
        b('M-27 -1 Q-17 -10 -7 -1 Q-17 5 -27 -1 Z M27 -1 Q17 -10 7 -1 Q17 5 27 -1 Z', 'C', 'K', 3);
        b('M-17 -4 l0 2 M17 -4 l0 2', null, 'K', 6.5);
        b('M-6 13 Q0 18 6 13', null, 'K', 3);
        b('M-9 25 Q-4 21 0 24 Q4 21 9 25 Q0 34 -9 25 Z', 'R', 'K', 2.6);
        if (i) {
          b(
            'M-3 20 C-12 17 -24 24 -30 40 C-20 32 -10 28 -2 24 Z M3 20 C12 17 24 24 30 40 C20 32 10 28 2 24 Z',
            'K',
            'K',
            2,
          );
        }
        if (o) {
          const x = [
            [0, g(-50)],
            [h * 0.5, g(-50)],
            [h * 0.5, g(o.top ?? -40)],
            [h * 0.36, g((o.top ?? -40) + 4)],
            [h * 0.285, g(-20)],
            [h * 0.27, g(8)],
            [h * 0.235, g(16)],
            [h * 0.21, g(4)],
            [h * 0.17, g(26)],
            [h * 0.1, g(38)],
            [0, g(41)],
          ];
          for (const S of [0, 1]) {
            fillPolygon(
              A,
              x.map(([T, E]) => [S ? h - T : T, E]),
              l.K,
            );
          }
          for (const S of [0.03, 0.1, 0.9, 0.97]) {
            brush(
              A,
              [
                [h * S, g(-30)],
                [h * (S + (S < 0.5 ? 0.01 : -0.01)), g(4)],
                [h * S, g(32)],
              ],
              4,
              l.C,
            );
          }
        }
      },
      {
        grain: 0.35,
      },
    ),
  );
  for (const A of [-1, 1]) {
    s.ell([t + A * 42 * n, e - 7 * n, -2 * n], [5 * n, 12 * n, 8.5 * n], s.F('C'), {
      hull: 0.8,
      rot: [0, A * 0.35, 0],
    });
  }
  if (i) {
    s.pipe(
      [
        [t, e - 37 * n, 31 * n],
        [t, e - 56 * n, 35 * n],
        [t, e - 76 * n, 34 * n],
        [t, e - 91 * n, 31 * n],
      ],
      [
        [13 * n, 7 * n],
        [11 * n, 7 * n],
        [6 * n, 4 * n],
        [1.5, 1.5],
      ],
      s.F('K'),
      {
        hull: 0.6,
      },
    );
    for (const A of [-4, 4]) {
      s.pipe(
        [
          [t + A * n, e - 50 * n, 42 * n],
          [t + A * 0.8 * n, e - 64 * n, 41 * n],
          [t + A * 0.3 * n, e - 78 * n, 37 * n],
        ],
        [0.9, 0.9, 0.5],
        s.F('C'),
        {
          hull: 0,
          seg: 6,
        },
      );
    }
  }
}
function buildFist(s, t, e = [0, 0, 0], n = 1) {
  const i = s.C;
  s.fistM =
    s.fistM ||
    s.tex(
      256,
      128,
      (r, o, a) => {
        r.fillStyle = i.C;
        r.fillRect(0, 0, o, a);
        for (const l of [0.36, 0.5, 0.64]) {
          brush(
            r,
            [
              [o * 0.3, a * l],
              [o * 0.72, a * l],
            ],
            5,
            i.K,
          );
        }
      },
      {
        grain: 0.2,
      },
    );
  s.ell(t, [15 * n, 15 * n, 14 * n], s.fistM, {
    rot: e,
    hull: 0.9,
  });
}
function buildSword(s, t, e, n) {
  s.at(t, e, () => {
    const i = `M-8 -20 L-9 ${-n + 26} Q-6 ${-n + 8} 2 ${-n} Q9 ${-n + 14} 9 ${-n + 30} L8 -20 Z`;
    s.slab(
      i,
      6,
      s.slabTex(i, 'C', (o) => o(`M0 -20 L0 ${-n + 30}`, null, 'K', 3)),
      {
        ox: 0,
        oy: 0,
        hull: 0.9,
      },
    );
    s.slab('M-22 -14 Q-24 -26 -12 -24 L12 -24 Q24 -26 22 -14 Q0 -8 -22 -14 Z', 15, s.F('S'), {
      ox: 0,
      oy: 0,
      hull: 0.9,
    });
    s.pipe(
      [
        [0, 14, 0],
        [0, -26, 0],
      ],
      [6, 6],
      s.F('M'),
      {
        n: 3,
        hull: 0.9,
      },
    );
    s.ell([0, -31, 0], [8, 8, 8], s.F('S'), {
      hull: 0.9,
    });
  });
}
const circlePoints = (s, t = 44) =>
  Array.from(
    {
      length: t,
    },
    (e, n) => [s * Math.cos((n / t) * TAU), s * Math.sin((n / t) * TAU)],
  );
const pathOutline = (s, t, e, n = 4) => {
  let i = samplePath(s, n)[0].pts.map(([r, o]) => [r - t, e - o]);
  if (Math.hypot(i[0][0] - i[i.length - 1][0], i[0][1] - i[i.length - 1][1]) < 0.5) {
    i = i.slice(0, -1);
  }
  return i;
};
function paintScales(s, t, e, n, i, r, o = 0) {
  const a = e / i;
  const l = a / 2;
  const c = n / r;
  for (let h = -1; h <= r; h++) {
    for (let f = -1; f <= i; f++) {
      const u = (f + 0.5 + (h % 2 ? 0.5 : 0)) * a;
      const p = n - (r - h) * c + c * 0.2;
    }
  }
  s.fillStyle = t.S;
  s.fillRect(0, 0, e, n);
  for (let h = r + 1; h >= -1; h--) {
    for (let f = -1; f <= i; f++) {
      const u = (f + 0.5 + (Math.abs(h) % 2 ? 0.5 : 0)) * a;
      const p = h * c;
      const d = arcPoints(u, p, l, 0, Math.PI, 16, c * 1.05);
      fillPolygon(s, [[u - l, p - c], [u + l, p - c], ...d], t.S);
      brush(s, d, o || 7, t.K);
    }
  }
}
function buildSleeve(s, t, e, n = 'M', i) {
  return s.pipe(t, e, s.F(n), {
    seg: 22,
    ...i,
  });
}
function buildKing(s) {
  const t = new Sculptor(s, 11);
  const e = t.C;
  t.lotus(118);
  t.seat(118);
  const n = 2400;
  const i = 1040;
  const r = t.loft(
    [
      [80, 99, 86],
      [92, 99, 86],
      [130, 92, 79],
      [200, 74, 61],
      [270, 59, 47],
      [318, 50, 39],
      [340, 38, 31],
    ],
    t.tex(n, i, (m, _, g) => {
      m.fillStyle = e.M;
      m.fillRect(0, 0, _, g);
      const y = g / 262;
      const M = ['S', 'C', 'A'];
      const A = 22;
      const b = _ / A;
      for (let x = 0; x < 3; x++) {
        for (let S = -1; S <= A; S++) {
          const T = (S + (x % 2 ? 1 : 0.5)) * b;
          const E = g - (50 - x * 17) * y + 17 * y;
          const C = b / 2;
          const L = arcPoints(T, E, C, Math.PI, TAU, 18, 17 * y);
          fillPolygon(m, [...L, [T + C, g], [T - C, g]], e[M[x]]);
          brush(m, L, 12, e.K);
          brush(m, arcPoints(T, E, C * 0.5, Math.PI, TAU, 12, 9 * y), 10, e.K);
        }
      }
      for (const x of [0.3, 0.39, 0.61, 0.7, 0.2, 0.8]) {
        brush(
          m,
          [
            [_ * x, g * 0.52],
            [_ * (x + (x < 0.5 ? -0.006 : 0.006)), g * 0.66],
            [_ * x, g * 0.78],
          ],
          12,
          e.K,
        );
      }
    }),
    {
      hull: 1,
    },
  );
  const o = [
    [-18, 0],
    [-22, -112],
    [0, -122],
    [22, -112],
    [18, 0],
  ].reduce((m, _, g, y) => {
    const M = y[(g + 1) % y.length];
    for (let A = 0; A < 8; A++) {
      m.push([_[0] + ((M[0] - _[0]) * A) / 8, _[1] + ((M[1] - _[1]) * A) / 8]);
    }
    return m;
  }, []);
  const a = t.tex(264, 732, (m, _, g) => {
    m.fillStyle = e.S;
    m.fillRect(0, 0, _, g);
    const y = pathPainter(m, e, (M, A) => [(M - 178) * 6, (A - 392) * 6], 6);
    y('M190 418 q10 -14 20 0 q-10 14 -20 0 Z M188 452 q12 -16 24 0 q-12 16 -24 0 Z', 'M', 'K', 3);
    y('M176 484 Q200 494 224 484', null, 'K', 3);
  });
  for (const m of [0, Math.PI]) {
    t.relief(r, m, 208, o, 3, a, {
      rings: 6,
    });
  }
  t.loft(
    [
      [201, 77, 65],
      [203, 79, 67],
      [222, 76, 63],
      [224, 73, 60],
    ],
    t.tex(2048, 96, (m, _, g) => {
      m.fillStyle = e.A;
      m.fillRect(0, 0, _, g);
      for (let y = 0; y < 16; y++) {
        const M = (y * _) / 16;
        fillPolygon(m, arcPoints(M, g / 2, 22, 0, TAU, 20), e.S);
        brush(m, arcPoints(M, g / 2, 22, 0, TAU, 20), 9, e.K);
      }
    }),
    {
      n: 2,
      caps: false,
    },
  );
  const l = t.tex(688, 688, (m, _) => {
    m.fillStyle = e.S;
    m.fillRect(0, 0, _, _);
    const g = pathPainter(m, e, (M, A) => [(M - 157) * 8, (A - 275) * 8], 8);
    g.e(200, 318, 35, 35, null, 'K', 2.5);
    const y = 'M224 332 C216 350 186 350 178 330 C172 312 190 298 204 306 C216 314 210 328 200 326';
    g(y, null, 'K', 12);
    g(y, null, 'M', 7);
    g('M226 336 l-1 -12 l8 -5 l-13 -7 l-7 12 Z', 'M', 'K', 3);
    g(
      'M178 336 l-8 6 M184 346 l-4 9 M200 349 l0 9 M178 318 l-9 -4 M186 306 l-6 -8 M202 303 l2 -9',
      null,
      'K',
      3,
    );
  });
  for (const m of [0, Math.PI]) {
    t.relief(r, m, 280, circlePoints(40), (_) => (_ < 0.84 ? 5 : 7), l);
  }
  const c = t.tex(1024, 900, (m, _, g) => {
    m.fillStyle = e.M;
    m.fillRect(0, 0, _, g);
    m.fillStyle = e.S;
    m.fillRect(0, 0, _, g * 0.13);
    brush(
      m,
      [
        [0, g * 0.13],
        [_ * 0.5, g * 0.135],
        [_, g * 0.13],
      ],
      16,
      e.K,
    );
    for (let M = 0; M < 20; M++) {
      brush(
        m,
        [
          [(_ * (M + 0.5)) / 20, g * 0.135],
          [(_ * (M + 0.5)) / 20 + 6, g * 0.17],
        ],
        9,
        e.K,
      );
    }
    const y = spiralPath(0, 0, 17, 1.3);
    for (const [M, A] of [
      [0.18, 0.5],
      [0.36, 0.62],
      [0.82, 0.5],
    ]) {
      brush(
        m,
        y
          .slice(1)
          .split(' L')
          .map((b) => {
            const [x, S] = b.split(' ').map(Number);
            return [_ * M + x * 4, g * A + S * 4];
          }),
        17,
        e.S,
      );
    }
  });
  t.both((m) => {
    t.pipe(
      [
        [46, 318, 0],
        [78, 286, 4],
        [94, 246, 20],
        [74, 216, 50],
        [34, 202, 70],
      ],
      [
        [21, 23],
        [25, 30],
        [25, 40],
        [23, 46],
        [21, 44],
      ],
      c,
      {
        s: [0, 1, 0].map((_, g) => [-0.6, 0, 0.8][g]),
        cap: [1, 0],
        seg: 32,
        closed: [0, t.F('K')],
      },
    );
  });
  t.pipe(
    [
      [24, 214, 69],
      [4, 217, 73],
    ],
    [12, 13],
    t.F('C'),
    {
      hull: 0.9,
    },
  );
  t.pipe(
    [
      [-24, 214, 69],
      [-4, 217, 73],
    ],
    [12, 13],
    t.F('C'),
    {
      hull: 0.9,
    },
  );
  for (const m of [-1, 1]) {
    for (const _ of [-5, 0.5, 6]) {
      t.line(
        [
          [m * 4, 217 + _, 86],
          [m * 10, 216.6 + _, 85.4],
          [m * 16, 216 + _, 83],
        ],
        0.9,
      );
    }
  }
  t.loft(
    [
      [326, 49, 40],
      [332, 50, 41],
      [344, 43, 36],
      [354, 31, 28],
    ],
    t.tex(1024, 128, (m, _, g) => {
      m.fillStyle = e.S;
      m.fillRect(0, 0, _, g);
      brush(
        m,
        Array.from(
          {
            length: 40,
          },
          (y, M) => [(M * _) / 39, g * 0.52],
        ),
        8,
        e.K,
      );
    }),
    {
      n: 3,
    },
  );
  buildHead(t, 0, 395, 1.08, {
    beard: true,
    hair: {
      top: -30,
    },
  });
  const h = t.loft(
    [
      [424, 47, 47],
      [440, 46.5, 46.5],
      [474, 44, 44],
    ],
    t.tex(1536, 256, (m, _, g) => {
      m.fillStyle = e.M;
      m.fillRect(0, 0, _, g);
      for (const y of [0.5, 0, 1]) {
        for (const M of [-1, 0]) {
          const A = _ * y + M * 95 + 48;
          brush(m, arcPoints(A, g * 0.45, 40, Math.PI * 1.05, TAU * 0.98, 16, 26), 17, e.S);
        }
      }
    }),
    {
      n: 3,
    },
  );
  t.loft(
    [
      [416, 48.5, 48.5],
      [418, 50.5, 50.5],
      [430, 50, 50],
      [432, 48, 48],
    ],
    t.F('S'),
    {
      n: 2,
      caps: false,
    },
  );
  t.ell([0, 425, 50], [8, 8, 5], t.F('A'), {
    hull: 0.8,
  });
  for (const m of [0.55, -0.55, Math.PI]) {
    t.ell(polar(50.5, m, 424), [4.4, 4.4, 4.4], t.F('C'), {
      hull: 0.7,
      seg: 16,
    });
  }
  const f = [
    [118, 488],
    [282, 488],
    [282, 488],
  ];
  t.at([0, 479, 0], [-Math.PI / 2, 0, 0], () => {
    const m =
      'M124 518 L276 518 Q282 518 282 524 L282 676 Q282 682 276 682 L124 682 Q118 682 118 676 L118 524 Q118 518 124 518 Z';
    t.slab(
      m,
      17,
      t.slabTex(m, 'S', (_) => {
        _('M129 529 L271 529 L271 671 L129 671 Z', 'M', 'K', 4.5);
        _('M142 542 L258 542 L258 658 L142 658 Z', null, 'S', 4);
        for (const g of [158, 242]) {
          for (const y of [558, 642]) {
            _(spiralPath(g, y, 10, 1.2), null, 'S', 4);
          }
        }
      }),
      {
        bevel: 0,
      },
    );
  });
  const u = t.F('A');
  const p = t.F('C');
  const d = t.F('M');
  for (const m of [-73, 73]) {
    for (const _ of [-74, -58, 58, 74]) {
      t.line(
        [
          [_, 471, m],
          [_, 440, m],
          [_, 406, m],
        ],
        1.2,
      );
      for (let g = 0; g < 6; g++) {
        t.ell([_, 462 - g * 11, m], [4.6, 4.6, 4.6], g % 2 ? u : p, {
          hull: 0.62,
          seg: 12,
        });
      }
      t.pipe(
        [
          [_, 402, m],
          [_, 388, m],
        ],
        [4, 5],
        d,
        {
          n: 2,
          seg: 12,
          cap: [0, 0],
          hull: 0.7,
        },
      );
    }
  }
  const v =
    'M176 113 C160 88 176 80 172 62 C186 66 186 52 200 34 C214 52 214 66 228 62 C224 80 240 88 224 113 Z';
  t.slab(
    v,
    22,
    t.slabTex(v, 'M', (m) => {
      m.e(200, 82, 15, 15, 'S', 'K', 4.5);
      m(spiralPath(200, 82, 9, 1.2), null, 'K', 2.5);
    }),
    {
      bevel: 8,
      bs: -1.5,
    },
  );
  return t.done();
}
function buildQueen(s) {
  const t = new Sculptor(s, 23);
  const e = t.C;
  t.lotus(108);
  t.seat(108);
  for (const u of [-30, 30]) {
    t.ell([u, 85, 12], [15, 10, 27], t.F('C'), {
      hull: 1,
    });
    t.pipe(
      [
        [u, 88, 0],
        [u, 120, 0],
        [u * 0.95, 160, 0],
      ],
      [14.5, 17, 19],
      t.tex(512, 256, (p, d, v) => {
        p.fillStyle = e.S;
        p.fillRect(0, 0, d, v);
        for (const m of [0.35, 0.58, 0.8]) {
          brush(
            p,
            [
              [0, v * m],
              [d * 0.5, v * (m - 0.04)],
              [d, v * m],
            ],
            12,
            e.K,
          );
        }
      }),
    );
  }
  const n = t.loft(
    [
      [132, 80, 60],
      [137, 81, 61],
      [170, 70, 53],
      [214, 54, 42],
      [234, 43, 35],
    ],
    t.tex(2048, 512, (u, p, d) => {
      u.fillStyle = e.M;
      u.fillRect(0, 0, p, d);
      u.fillStyle = e.S;
      u.fillRect(0, d * 0.82, p, d * 0.18);
      brush(
        u,
        Array.from(
          {
            length: 50,
          },
          (v, m) => [(m * p) / 49, d * 0.82],
        ),
        16,
        e.K,
      );
      for (const v of [0.03, 0.14, 0.24, 0.33, 0.67, 0.76, 0.86, 0.97]) {
        brush(
          u,
          [
            [p * v, d * 0.3],
            [p * v + 6, d * 0.76],
          ],
          13,
          e.K,
        );
      }
    }),
    {
      capMat: t.F('K'),
    },
  );
  const i = t.tex(420, 560, (u, p, d) => paintScales(u, e, p, d, 3, 6, 13));
  for (const u of [-1, 1]) {
    t.relief(
      n,
      u * 0.72,
      154,
      pathOutline(
        u < 0
          ? 'M162 374 L190 380 L188 444 Q160 448 136 434 Z'
          : 'M238 374 L210 380 L212 444 Q240 448 264 434 Z',
        200 + u * 38,
        446,
      ),
      4,
      i,
      {
        rings: 6,
      },
    );
  }
  const r = 'M186 376 L214 376 L218 462 L200 480 L182 462 Z';
  t.relief(
    n,
    0,
    140,
    pathOutline(r, 200, 460),
    (u) => 7,
    t.slabTex(
      r,
      'A',
      (u) => {
        u('M200 404 q12 14 0 30 q-12 -16 0 -30 Z', 'S', 'K', 3.5);
        u('M190 450 L200 460 L210 450', null, 'C', 4);
      },
      6,
    ),
    {
      rings: 6,
    },
  );
  const o = t.loft(
    [
      [214, 41, 33],
      [240, 41, 33],
      [280, 45, 36],
      [310, 48, 37],
      [332, 42, 31],
      [344, 26, 23],
    ],
    t.tex(1800, 760, (u, p, d) => paintScales(u, e, p, d, 15, 9, 14)),
  );
  t.loft(
    [
      [211, 43, 35],
      [214, 46, 38],
      [232, 45, 37],
      [235, 42, 34],
    ],
    t.F('M'),
    {
      n: 2,
      caps: false,
    },
  );
  const a = 'M184 370 L216 370 L212 392 L200 400 L188 392 Z';
  t.at([0, 4, 40], [0, 0, 0], () =>
    t.slab(
      a,
      9,
      t.slabTex(a, 'S', (u) => u.e(200, 382, 6, 6, 'R', 'K', 3), 7),
    ),
  );
  t.relief(
    o,
    0,
    280,
    circlePoints(30),
    (u) => (u < 0.72 ? 4 : 7),
    t.tex(
      496,
      496,
      (u, p) => {
        const d = p / 2;
        u.fillStyle = e.M;
        u.fillRect(0, 0, p, p);
        fillPolygon(u, arcPoints(d, d, 184, 0, TAU, 50), e.C);
        brush(u, arcPoints(d, d, 184, 0, TAU, 50), 26, e.K);
        const v = starPoints(d, d, 144, 10);
        fillPolygon(u, v, e.S);
        brush(u, v, 21, e.K, true);
      },
      {
        grain: 0.7,
      },
    ),
  );
  const l = t.tex(512, 384, (u, p, d) => {
    u.fillStyle = e.S;
    u.fillRect(0, 0, p, d);
    for (const v of [0.22, 0.74]) {
      brush(
        u,
        [
          [0, d * v],
          [p * 0.5, d * (v + 0.02)],
          [p, d * v],
        ],
        16,
        e.K,
      );
    }
  });
  buildSleeve(
    t,
    [
      [-46, 318, 0],
      [-78, 302, 6],
      [-104, 304, 14],
      [-116, 322, 18],
    ],
    [18, 17, 16, 15],
    'M',
  );
  t.pipe(
    [
      [-115, 318, 18],
      [-119, 346, 19],
      [-120, 380, 20],
    ],
    [18, 16.5, 14.5],
    l,
    {
      cap: [0, 0],
    },
  );
  buildFist(t, [-121, 394, 21]);
  buildSword(t, [-121, 394, 21], [0.05, 0, 0.12], 160);
  buildSleeve(
    t,
    [
      [46, 318, 0],
      [78, 300, 4],
      [98, 274, 10],
      [102, 256, 14],
    ],
    [18, 17, 16, 15],
    'M',
  );
  t.pipe(
    [
      [102, 262, 13],
      [104, 236, 18],
      [104, 212, 24],
    ],
    [18, 16.5, 14.5],
    l,
    {
      cap: [0, 0],
    },
  );
  buildFist(t, [104, 200, 27]);
  buildSword(t, [104, 200, 27], [0.42, 0, -2.72], 122);
  const c = t.tex(512, 320, (u, p, d) => {
    u.fillStyle = e.S;
    u.fillRect(0, 0, p, d);
    u.fillStyle = e.M;
    u.fillRect(0, d * 0.6, p, d * 0.4);
    brush(
      u,
      Array.from(
        {
          length: 30,
        },
        (v, m) => [(m * p) / 29, d * 0.6],
      ),
      13,
      e.K,
    );
    for (const v of [0.2, 0.5, 0.8]) {
      brush(u, arcPoints(p * v, d * 0.38, 24, 0, TAU * 0.75, 16), 10, e.K);
    }
  });
  t.both(() =>
    t.ell([54, 320, 0], [27, 24, 30], c, {
      rot: [0, 0, -0.42],
    }),
  );
  const h = 1.32;
  const f = (u, p) => {
    const d = h + (TAU - 2 * h) * u;
    const v = 1 - Math.pow(p, 1.5);
    const m = Math.sin(d * 9) * 7 * p + Math.sin(d * 4 + 1) * 5 * p;
    const g = 42 + (92 - 14 * Math.abs(Math.sin(d))) * Math.pow(p, 0.92) + m;
    const y = 340 - (248 + (u - 0.5) * 0) * p + Math.sin(d * 9 + 1.2) * 6 * p;
    return [g * Math.sin(d) * 1.02, y, g * Math.cos(d) * (0.62 + 0.44 * p) - 4];
  };
  t.sheet(
    f,
    72,
    26,
    t.tex(1800, 1080, (u, p, d) => {
      u.fillStyle = e.V;
      u.fillRect(0, 0, p, d);
      u.fillStyle = e.S;
      u.fillRect(0, d * 0.94, p, d * 0.035);
      for (const g of [0.94, 0.975]) {
        brush(
          u,
          Array.from(
            {
              length: 50,
            },
            (y, M) => [(M * p) / 49, d * g],
          ),
          11,
          e.K,
        );
      }
      for (let g = 0; g < 9; g++) {
        const y = (g + 0.7) / 9.4;
        brush(
          u,
          [
            [p * (0.5 + (y - 0.5) * 0.8), d * (0.3 + 0.05 * (g % 3))],
            [p * (0.5 + (y - 0.5) * 0.92), d * 0.6],
            [p * y, d * 0.92],
          ],
          13,
          e.K,
        );
      }
      const v = [p * 0.5, d * 0.54];
      const m = 5.2;
      fillPolygon(u, arcPoints(...v, 27 * m, 0, TAU, 44, 27 * m * 0.92), e.S);
      brush(u, arcPoints(...v, 27 * m, 0, TAU, 44, 27 * m * 0.92), 20, e.K);
      fillPolygon(u, arcPoints(...v, 19 * m, 0, TAU, 40, 19 * m * 0.92), e.C);
      brush(u, arcPoints(...v, 19 * m, 0, TAU, 40, 19 * m * 0.92), 14, e.K);
      const _ = starPoints(...v, 15 * m, 12);
      fillPolygon(u, _, e.M);
      brush(u, _, 11, e.K, true);
    }),
    2.4,
  );
  t.loft(
    [
      [322, 30, 28],
      [328, 39, 35],
      [340, 39, 36],
      [350, 30, 30],
      [354, 27, 27],
    ],
    t.tex(1024, 160, (u, p, d) => {
      u.fillStyle = e.R;
      u.fillRect(0, 0, p, d);
      brush(
        u,
        Array.from(
          {
            length: 40,
          },
          (v, m) => [(m * p) / 39, d * (0.5 + 0.12 * Math.cos((m / 39) * TAU))],
        ),
        10,
        e.K,
      );
    }),
    {
      n: 3,
    },
  );
  buildHead(t, 0, 394, 1, {
    war: true,
    hair: {
      top: -24,
    },
  });
  t.both(() =>
    t.ell([44, 366, 2], [5.5, 5.5, 5.5], t.F('S'), {
      hull: 0.7,
      seg: 16,
    }),
  );
  t.pipe(
    [
      [0, 436, -22],
      [0, 392, -40],
      [0, 340, -49],
      [0, 300, -57],
      [0, 276, -61],
    ],
    [
      [37, 24],
      [44, 20],
      [44, 15],
      [36, 12],
      [14, 5],
    ],
    t.F('K'),
    {
      s: [-1, 0, 0],
      hull: 0.8,
    },
  );
  for (const u of [-22, -8, 8, 22]) {
    t.pipe(
      [
        [u, 400, -58],
        [u * 1.1, 350, -64],
        [u, 306, -70],
      ],
      [1, 1, 0.6],
      t.F('C'),
      {
        hull: 0,
        seg: 6,
      },
    );
  }
  t.both(() =>
    t.pipe(
      [
        [41, 412, -4],
        [47, 372, 4],
        [52, 338, 12],
        [48, 312, 24],
      ],
      [
        [10, 13],
        [9, 13],
        [8, 11],
        [2, 3],
      ],
      t.F('K'),
      {
        hull: 0.7,
      },
    ),
  );
  t.loft(
    [
      [411, 43.5, 43.5],
      [420, 43.5, 44],
      [434, 41, 41],
      [446, 30, 30],
      [450, 14, 14],
    ],
    t.F('K'),
    {
      hull: 0.8,
    },
  );
  t.loft(
    [
      [414, 45, 46],
      [416, 46.5, 47.5],
      [427, 45.5, 46],
      [429, 43.5, 44.5],
    ],
    t.F('R'),
    {
      n: 2,
      caps: false,
      hull: 0.9,
    },
  );
  t.ell([0, 422, 47], [8, 8, 4.5], t.F('S'), {
    hull: 0.8,
  });
  t.ell([0, 436, -20], [46, 46, 17], t.F('K'), {
    hull: 0,
  });
  t.at([0, 428, -16], [-0.24, 0, 0], () => {
    const d = [];
    const v = [];
    const m = new TorusGeometry(60, 1, 20, 72);
    const _ = m.attributes.position;
    const g = m.attributes.uv;
    for (let y = 0; y <= 20; y++) {
      for (let M = 0; M <= 72; M++) {
        const A = y * 73 + M;
        const b = (M / 72) * TAU + Math.PI / 2;
        const x = (y / 20) * TAU;
        const S = 60 + 21 * Math.cos(x);
        _.setXYZ(A, S * Math.cos(b), S * Math.sin(b), 22 * Math.sin(x));
        g.setXY(A, M / 72, y / 20);
      }
    }
    m.computeVertexNormals();
    t.add(
      m,
      t.tex(1024, 512, (y, M, A) => {
        y.fillStyle = e.S;
        y.fillRect(0, 0, M, A);
        for (const [b, x, S] of [
          [0.16, 30, 'M'],
          [0.33, 14, 'K'],
          [0.67, 14, 'K'],
          [0.84, 30, 'M'],
        ]) {
          brush(
            y,
            Array.from(
              {
                length: 50,
              },
              (T, E) => [(E * M) / 49, A * b],
            ),
            x,
            e[S],
          );
        }
      }),
    );
  });
  t.at([0, 2, -24], [0, 0, 0], () => {
    t.pipe(
      [
        [-70, 494, 0],
        [-40, 499, 0],
        [-24, 503, 0],
        [0, 503, 0],
        [24, 498, 0],
        [60, 489, 0],
      ],
      [
        [1.5, 1.5],
        [4, 4],
        [10, 10],
        [13, 12],
        [10, 8],
        [17, 2],
      ],
      t.F('M'),
      {
        s: [0, 0, 1],
      },
    );
    for (const u of [-9, 9]) {
      t.ell([-27, 505, u], [4, 4, 2], t.F('C'), {
        hull: 0.6,
        seg: 14,
      });
    }
    for (const u of [-1, 1]) {
      t.at([0, 506, u * 5], [u * 0.9, 0, 0], () => {
        const p =
          'M182 600 C184 572 198 552 204 548 C212 536 230 528 252 526 C246 534 248 540 240 544 C248 547 244 555 234 557 C242 561 234 568 226 568 C232 580 224 594 218 600 Z';
        t.slab(
          p,
          5,
          t.slabTex(p, (u > 0, 'M'), (d) => {
            d('M206 592 Q216 566 240 546 M196 594 Q200 570 222 548', null, 'S', 4.5);
          }),
          {
            hull: 0.9,
          },
        );
      });
    }
  });
  return t.done();
}
function buildBishop(s) {
  const t = new Sculptor(s, 41);
  const e = t.C;
  const n = () => t.F('M');
  t.lotus(122);
  t.seat(122);
  const i = t.tex(512, 512, (d, v, m) => {
    d.fillStyle = e.M;
    d.fillRect(0, 0, v, m);
    const _ = m * 0.8;
    d.fillStyle = e.S;
    d.fillRect(0, _, v, m * 0.07);
    for (const g of [_, _ + m * 0.07]) {
      brush(
        d,
        [
          [0, g],
          [v * 0.5, g + 4],
          [v, g],
        ],
        14,
        e.K,
      );
    }
  });
  for (const d of [50, -62]) {
    t.both(() => {
      t.pipe(
        [
          [45, 79, d],
          [45, 110, d],
          [44, 160, d],
          [40, 215, d],
        ],
        [25, 24, 27, 32],
        i,
        {
          cap: [0, 1],
        },
      );
      for (const v of [-0.62, 0, 0.62]) {
        t.ell([45 + 25 * Math.sin(v), 84, d + 25 * Math.cos(v)], [6.5, 7.5, 4], t.F('C'), {
          rot: [0, v, 0],
          hull: 0.8,
          seg: 16,
        });
      }
    });
  }
  const r = t.pipe(
    [
      [0, 226, -88],
      [0, 238, -56],
      [0, 240, -10],
      [0, 238, 34],
      [0, 240, 66],
    ],
    [
      [52, 54],
      [80, 80],
      [86, 84],
      [80, 80],
      [56, 60],
    ],
    n(),
    {
      seg: 48,
      cap: [0.6, 0.6],
    },
  );
  t.sheet(
    (d, v) => {
      const m = (d - 0.5) * 2 * 1.72;
      const _ = 0.36 + v * 0.36;
      return r.at(_, m, 5 + Math.abs(d - 0.5) * 3);
    },
    48,
    12,
    t.tex(1500, 700, (d, v, m) => {
      d.fillStyle = e.S;
      d.fillRect(0, 0, v, m);
      const _ = 62;
      fillPolygon(
        d,
        [
          [_, _],
          [v - _, _],
          [v - _, m - _],
          [_, m - _],
        ],
        e.A,
      );
      brush(
        d,
        [
          [_, _],
          [v - _, _],
          [v - _, m - _],
          [_, m - _],
        ],
        17,
        e.K,
        true,
      );
      for (const g of [v * 0.21, v * 0.79]) {
        const y = [g, m / 2];
        const M = 5.4;
        fillPolygon(d, arcPoints(...y, 29 * M, 0, TAU, 40), e.C);
        brush(d, arcPoints(...y, 29 * M, 0, TAU, 40), 23, e.K);
        const A = pathPainter(d, e, (b, x) => [y[0] + b * M, y[1] + x * M], M);
        for (let b = 0; b < 8; b++) {
          A('M0 -9 q-8 -8 0 -17 q8 9 0 17 Z', 'M', 'K', 2.6, `rotate(${b * 45})`);
        }
        A.e(0, 0, 8, 8, 'S', 'K', 3.5);
      }
    }),
    2.3,
  );
  for (const d of [-1, 1]) {
    for (let v = 0; v < 8; v++) {
      const m = r.at(0.375 + v * 0.047, d * 1.74, 8);
      t.pipe(
        [m, [m[0] + d * 1, m[1] - 16, m[2]]],
        [
          [5.5, 3],
          [0.8, 0.8],
        ],
        t.F(v % 2 ? 'S' : 'M'),
        {
          n: 2,
          seg: 10,
          cap: [0, 0],
          hull: 0.7,
          s: [0, 0, 1],
        },
      );
    }
  }
  t.loft(
    [
      [306, 46, 38],
      [318, 47, 39],
      [350, 55, 47],
    ],
    t.tex(1400, 220, (d, v, m) => {
      d.fillStyle = e.M;
      d.fillRect(0, 0, v, m);
      for (let _ = 0; _ < 20; _++) {
        brush(
          d,
          [
            [(v * (_ + 0.5)) / 20, m * 0.3],
            [(v * (_ + 0.5)) / 20, m * 0.78],
          ],
          20,
          e.S,
        );
      }
    }),
    {
      e: 5,
      n: 3,
      capMat: t.F('W'),
    },
  );
  t.loft(
    [
      [348, 56, 48],
      [350, 59, 51],
      [360, 61, 53],
      [362, 58, 50],
    ],
    t.F('S'),
    {
      e: 5,
      n: 2,
      capMat: t.F('W'),
    },
  );
  t.pipe(
    [
      [0, 330, 0],
      [0, 420, 0],
      [0, 516, 0],
    ],
    [4.5, 4.5, 4.5],
    t.F('S'),
    {
      seg: 12,
    },
  );
  const l = t.tex(2048, 512, (d, v, m) => {
    d.fillStyle = e.M;
    d.fillRect(0, 0, v, m);
    for (let _ = 0; _ < 8; _++) {
      brush(
        d,
        [
          [(v * (_ + 0.5)) / 8, 0],
          [(v * (_ + 0.5)) / 8, m],
        ],
        17,
        e.K,
      );
    }
  });
  const c = [];
  for (let d = 0; d <= 12; d++) {
    const v = ((d / 12) * Math.PI) / 2;
    c.push([88 * Math.cos(v), 454 + 72 * Math.pow(Math.sin(v), 1.05)]);
  }
  c[12][0] = 0;
  t.add(latheGeometry(c), l);
  t.add(
    latheGeometry([
      [87, 436],
      [91, 438],
      [90, 454],
      [86, 456],
    ]),
    t.F('S'),
  );
  t.add(
    latheGeometry([
      [0, 470],
      [50, 462],
      [87, 437],
    ]),
    t.F('W'),
    0,
  );
  for (let d = 0; d < 24; d++) {
    const v = (d / 24) * TAU;
    const m = polar(88, v, 438);
    t.pipe(
      [m, polar(88, v, 421)],
      [
        [7, 3],
        [0.8, 0.8],
      ],
      t.F(d % 2 ? 'A' : 'C'),
      {
        n: 2,
        seg: 10,
        cap: [0, 0],
        hull: 0.75,
        s: [Math.cos(v), 0, -Math.sin(v)],
      },
    );
  }
  t.pipe(
    [
      [0, 522, 0],
      [0, 536, 0],
      [0, 554, 0],
    ],
    [8, 9, 1],
    t.F('S'),
    {
      cap: [0, 1],
    },
  );
  const h = 1536;
  const f = 768;
  const u = [0, 262, 88];
  const p = [50, 66, 42];
  t.ell(
    u,
    p,
    t.tex(
      h,
      f,
      (d) => {
        d.fillStyle = e.M;
        d.fillRect(0, 0, h, f);
        const v = (g, y) => {
          const M = Math.max(-0.99, Math.min(0.99, (338 - y) / 66));
          const A = Math.acos(M) / Math.PI;
          const b = 50 * Math.sqrt(1 - M * M);
          return [(Math.asin(Math.max(-1, Math.min(1, (g - 200) / Math.max(b, 1)))) / TAU + 0.5) * h, A * f];
        };
        const m = h / (TAU * 46);
        const _ = pathPainter(d, e, v, m);
        _(
          'M160 312 C160 262 180 272 200 272 C220 272 240 262 240 312 C230 298 212 296 200 326 C188 296 170 298 160 312 Z',
          'S',
          'K',
          4.5,
        );
        _.e(200, 288, 8, 7, 'A', 'K', 3.5);
        for (const g of [175, 225]) {
          _(`M${g - 13} 336 Q${g} 323 ${g + 13} 336 Q${g} 346 ${g - 13} 336 Z`, 'C', 'K', 3.5);
          _(`M${g} 333 l0 2`, null, 'K', 8);
          _(`M${g - 15} 321 Q${g} 309 ${g + 15} 321`, null, 'K', 3.5);
        }
      },
      {
        grain: 0.7,
      },
    ),
    {
      seg: 48,
    },
  );
  t.pipe(
    [
      [0, 250, 106],
      [0, 222, 124],
      [0, 184, 127],
      [0, 152, 124],
      [0, 134, 130],
      [0, 136, 142],
    ],
    [
      [27, 25],
      [24, 22],
      [20, 19],
      [17, 17],
      [16, 15],
      [14, 13],
    ],
    t.tex(512, 1400, (d, v, m) => {
      d.fillStyle = e.M;
      d.fillRect(0, 0, v, m);
      for (let _ = 0; _ < 9; _++) {
        const g = m * (0.8600000000000001 - _ * 0.075);
        brush(
          d,
          [
            [v * 0.24, g - 14],
            [v * 0.5, g + 12],
            [v * 0.76, g - 14],
          ],
          14,
          e.K,
        );
      }
    }),
    {
      seg: 28,
      n: 44,
    },
  );
  for (const d of [-5, 5]) {
    t.ell([d, 139, 152.5], [2.6, 3.4, 2], t.F('K'), {
      hull: 0,
      seg: 10,
    });
  }
  t.both(() =>
    t.pipe(
      [
        [22, 222, 112],
        [33, 198, 128],
        [39, 180, 140],
        [40, 170, 149],
      ],
      [9.5, 8, 5.5, 1.5],
      t.F('C'),
      {
        seg: 16,
      },
    ),
  );
  t.both(() =>
    t.at([44, 0, 84], [0, 0.5, 0], () => {
      const d = 'M250 296 C292 274 338 300 332 350 C328 392 294 416 270 412 C262 392 250 376 242 356 Z';
      t.slab(
        d,
        9,
        t.slabTex(d, 'M', (v) => {
          v(
            'M262 310 C292 296 322 314 318 348 C314 376 294 396 278 396 C274 380 266 368 258 354 Z',
            'P',
            'K',
            3.5,
          );
          v('M278 326 Q298 336 294 370 M270 340 Q282 350 282 372', null, 'M', 4);
        }),
        {
          ox: 246,
          bevel: 3,
        },
      );
    }),
  );
  t.pipe(
    [
      [0, 262, -104],
      [0, 254, -122],
      [0, 214, -130],
      [0, 184, -131],
    ],
    [7, 6, 5, 4.5],
    n(),
    {
      seg: 14,
    },
  );
  t.pipe(
    [
      [0, 190, -131],
      [0, 168, -133],
      [0, 140, -131],
    ],
    [4, 9, 1.5],
    t.F('K'),
    {
      seg: 14,
      hull: 0.6,
    },
  );
  return t.done();
}
function buildKnight(s) {
  const t = new Sculptor(s, 53);
  const e = t.C;
  const n = () => t.F('M');
  t.lotus(122);
  t.seat(122);
  const i = (g, y, M = 13, A = 20) =>
    t.pipe([g, y], [M, A], t.F('K'), {
      cap: [0, 0],
      n: 2,
      seg: 20,
      hull: 0.7,
    });
  const o = ((g) =>
    t.tex(512, 768, (y, M, A) => {
      y.fillStyle = e.M;
      y.fillRect(0, 0, M, A);
      y.fillStyle = e.S;
      y.fillRect(0, A * g, M, A * 0.05);
      for (const b of [g, g + 0.05]) {
        brush(
          y,
          [
            [0, A * b],
            [M * 0.5, A * b + 3],
            [M, A * b],
          ],
          13,
          e.K,
        );
      }
    }))(0.85);
  t.pipe(
    [
      [34, 96, 42],
      [34, 130, 44],
      [34, 166, 46],
      [32, 204, 42],
      [28, 240, 34],
    ],
    [13, 12.5, 17, 24, 30],
    o,
    {
      cap: [0, 1],
    },
  );
  i([34, 101, 42], [34, 79, 44]);
  t.both(() => {
    t.pipe(
      [
        [36, 96, -84],
        [36, 128, -86],
        [36, 152, -90],
        [36, 190, -74],
        [32, 232, -62],
      ],
      [13, 12.5, 16, 30, 38],
      o,
      {
        cap: [0, 1],
      },
    );
    i([36, 101, -84], [36, 79, -81]);
  });
  t.pipe(
    [
      [-32, 238, 40],
      [-37, 204, 74],
      [-39, 186, 96],
      [-39, 160, 98],
      [-39, 144, 93],
    ],
    [30, 23, 17, 13, 13],
    t.F('M'),
    {
      cap: [1, 0],
    },
  );
  i([-39, 148, 95], [-40, 126, 90], 13, 19);
  for (const [g, y, M, A] of [
    [-42, 98, 88, 19],
    [-60, 92, 84, 15],
    [-26, 93, 94, 15],
    [-44, 90, 106, 15],
    [-40, 92, 72, 15],
  ]) {
    t.ell(
      [g, y, M],
      [A, A * 0.86, A],
      t.fcl ||
        (t.fcl = t.tex(
          512,
          256,
          (b, x, S) => {
            b.fillStyle = e.C;
            b.fillRect(0, 0, x, S);
            for (const T of [0.18, 0.5, 0.84]) {
              brush(
                b,
                spiralPath(x * T, S * 0.46, 34, 1)
                  .slice(1)
                  .split(' L')
                  .map((E) => E.split(' ').map(Number)),
                9,
                e.K,
              );
            }
          },
          {
            grain: 0.2,
          },
        )),
    );
  }
  const a = t.pipe(
    [
      [0, 246, -92],
      [0, 252, -62],
      [0, 246, -14],
      [0, 246, 28],
      [0, 240, 58],
    ],
    [
      [44, 46],
      [64, 60],
      [60, 56],
      [62, 62],
      [44, 50],
    ],
    t.tex(1536, 1024, (g, y, M) => {
      g.fillStyle = e.M;
      g.fillRect(0, 0, y, M);
      for (const A of [0.24, 0.76]) {
        brush(
          g,
          spiralPath(y * A, M * 0.84, 62, 1.3, A < 0.5 ? 1 : -1)
            .slice(1)
            .split(' L')
            .map((b) => b.split(' ').map(Number)),
          20,
          e.S,
        );
      }
    }),
    {
      seg: 44,
      cap: [0.6, 0.6],
    },
  );
  const l = t.pipe(
    [
      [0, 262, 26],
      [0, 318, 46],
      [0, 372, 52],
      [0, 420, 54],
      [0, 442, 56],
    ],
    [
      [52, 54],
      [42, 46],
      [34, 38],
      [29, 32],
      [24, 24],
    ],
    n(),
    {
      seg: 36,
      cap: [0, 1],
    },
  );
  const c = t.pipe(
    [
      [0, 434, 40],
      [0, 426, 66],
      [0, 398, 94],
      [0, 368, 114],
      [0, 350, 124],
    ],
    [
      [27, 27],
      [31, 31],
      [25, 26],
      [20, 20],
      [21, 19],
    ],
    t.tex(1024, 768, (g, y, M) => {
      g.fillStyle = e.M;
      g.fillRect(0, 0, y, M);
      brush(
        g,
        [
          [y * 0.16, M * 0.02],
          [y * 0.05, M * 0.05],
          [0, M * 0.055],
        ],
        14,
        e.K,
      );
      brush(
        g,
        [
          [y * 0.84, M * 0.02],
          [y * 0.95, M * 0.05],
          [y, M * 0.055],
        ],
        14,
        e.K,
      );
    }),
    {
      seg: 36,
      cap: [1, 0.8],
    },
  );
  const h = t.tex(
    256,
    128,
    (g, y, M) => {
      g.fillStyle = e.C;
      g.fillRect(0, 0, y, M);
      fillPolygon(g, arcPoints(y * 0.5, M * 0.5, 24, 0, TAU, 20, 24), e.K);
    },
    {
      grain: 0.1,
    },
  );
  t.both(() => {
    t.ell([25, 417, 83], [13, 9, 5], h, {
      rot: [-0.25, 1.02, 0],
      hull: 0.95,
    });
    t.line(
      [
        [17, 433, 88],
        [27, 431, 86],
        [33, 424, 74],
        [34, 414, 62],
      ],
      2.4,
    );
    t.ell([10, 354, 140], [4, 5, 2.5], t.F('K'), {
      hull: 0,
      rot: [-0.5, 0.5, 0],
      seg: 12,
    });
    t.line(
      [
        [0, 339, 139],
        [12, 340, 134],
        [20, 346, 120],
      ],
      1.6,
    );
  });
  t.both(() =>
    t.at([17, 450, 44], [-0.12, 0.18, -0.12], () => {
      const g = 'M224 148 C240 124 240 100 228 84 C210 98 202 120 206 142 Z';
      t.slab(
        g,
        10,
        t.slabTex(g, 'M', (y) =>
          y('M222 138 C231 120 230 108 225 100 C216 110 211 122 213 136 Z', 'P', 'K', 3),
        ),
        {
          ox: 215,
          oy: 148,
          bevel: 2.5,
        },
      );
    }),
  );
  const f = t.F('S');
  ((g, y, M) => {
    const A = Array.from(
      {
        length: 21,
      },
      (b, x) => g.at(y, (x / 20) * TAU, M),
    );
    t.pipe(
      A,
      A.map(() => 3.4),
      f,
      {
        seg: 8,
        cap: [0, 0],
        n: 60,
        hull: 0.7,
        s: [0, 0.8, 0.6],
      },
    );
  })(c, 0.77, 2.2);
  t.both(() => {
    const g = c.at(0.77, Math.PI / 2, 3);
    t.pipe([g, [25, 396, 92], [31, 414, 66], [27, 436, 44]], [3, 3, 3, 3], f, {
      seg: 8,
      hull: 0.7,
    });
    t.ell(g, [5, 7.5, 7.5], t.F('A'), {
      hull: 0.8,
      seg: 18,
    });
    t.pipe([g, [34, 352, 84], [44, 322, 58], [46, 304, 24], [26, 306, 8]], [3, 3, 3, 3, 3], f, {
      seg: 8,
      hull: 0.7,
    });
  });
  const p = (g, y, M) =>
    t.pipe(y, M, t.F(g), {
      seg: 16,
      s: [1, 0, 0],
    });
  p(
    'S',
    [
      [0, 462, 44],
      [0, 462, 68],
      [0, 444, 92],
      [0, 420, 103],
      [0, 404, 107],
    ],
    [
      [8, 8],
      [13, 9],
      [15, 7],
      [10, 5],
      [2, 2],
    ],
  );
  for (const g of [-5, 5]) {
    t.line(
      [
        [g * 0.6, 464, 72],
        [g, 446, 99],
        [g * 0.5, 424, 109],
      ],
      1.2,
    );
  }
  for (let g = 0; g < 6; g++) {
    const y = 450 - g * 30;
    const M = [30, 20, 12, 4, -4, -14][g];
    const A = g % 2 ? 1 : -1;
    const b = A * 7;
    const x = 1 + g * 0.04;
    p(
      g % 2 ? 'A' : 'S',
      [
        [b * 0.3, y + 6, M + 12],
        [b, y + 4, M - 14],
        [b * 1.7, y - 16, M - 28],
        [b * 1.8, y - 34, M - 26],
        [b * 2.6, y - 42, M - 16],
      ],
      [
        [15 * x, 11],
        [21 * x, 14],
        [19 * x, 12],
        [11, 8],
        [2.5, 2.5],
      ],
    );
    t.line(
      [
        [b * 0.8, y + 14, M - 16],
        [b * 1.6, y - 8, M - 39],
        [b * 1.9, y - 28, M - 36],
      ],
      1.3,
    );
  }
  const d = (g) => [67 * Math.sin(g), 282 - 52 * Math.cos(g), 30 + 70 * Math.max(-0.2, Math.cos(g))];
  const v = Array.from(
    {
      length: 17,
    },
    (g, y) => d(-1.5 + (3 * y) / 16),
  );
  t.pipe(
    v,
    v.map(() => 6),
    t.F('A'),
    {
      seg: 12,
      s: [0, 1, 0],
    },
  );
  for (const g of [-1, -0.55, 0.55, 1]) {
    const y = d(g);
    t.ell([y[0] * 1.03, y[1] - 13, y[2] + 3], [9, 10, 9], t.F('S'), {
      hull: 0.9,
      seg: 20,
    });
    t.line(
      [
        [y[0] * 1.05, y[1] - 15, y[2] + 12.4],
        [y[0] * 1.05, y[1] - 22, y[2] + 10],
      ],
      1.2,
    );
  }
  t.pipe(
    [
      [0, 232, 102],
      [0, 216, 107],
      [0, 196, 105],
    ],
    [
      [5, 5],
      [11, 8],
      [13, 7],
    ],
    t.tex(256, 200, (g, y, M) => {
      g.fillStyle = e.R;
      g.fillRect(0, 0, y, M);
      for (let A = 0; A < 9; A++) {
        brush(
          g,
          [
            [(y * (A + 0.5)) / 9, 0],
            [(y * (A + 0.5)) / 9, M * 0.55],
          ],
          7,
          e.K,
        );
      }
    }),
    {
      cap: [1, 0],
      seg: 18,
    },
  );
  t.sheet(
    (g, y) => {
      const M = (g - 0.5) * 2 * 1.62;
      const A = 0.35 + y * 0.32;
      return a.at(A, M, 4.5 + Math.abs(g - 0.5) * 3);
    },
    44,
    10,
    t.tex(1300, 560, (g, y, M) => {
      g.fillStyle = e.S;
      g.fillRect(0, 0, y, M);
      const A = 52;
      const b = [
        [A, A],
        [y - A, A],
        [y - A, M - A],
        [A, M - A],
      ];
      fillPolygon(g, b, e.A);
      brush(g, b, 16, e.K, true);
      for (const x of [y * 0.17, y * 0.83]) {
        const T = pathPainter(g, e, (E, C) => [x + E * 6, M / 2 + C * 6], 6);
        for (let E = 0; E < 6; E++) {
          T('M0 -7 q-7 -7 0 -15 q7 8 0 15 Z', 'C', 'K', 2.6, `rotate(${E * 60})`);
        }
        T.e(0, 0, 7, 7, 'S', 'K', 3.5);
      }
    }),
    2.3,
  );
  for (const g of [-1, 1]) {
    for (let y = 0; y < 6; y++) {
      const M = a.at(0.375 + y * 0.053, g * 1.64, 7);
      t.pipe(
        [M, [M[0], M[1] - 14, M[2]]],
        [
          [5, 3],
          [0.8, 0.8],
        ],
        t.F('R'),
        {
          n: 2,
          seg: 10,
          cap: [0, 0],
          hull: 0.7,
          s: [0, 0, 1],
        },
      );
    }
  }
  t.sheet(
    (g, y) => {
      const M = (g - 0.5) * 2 * 0.95;
      const A = 0.385 + y * 0.25;
      const b = Math.pow(Math.abs(y - 0.5) * 2, 2.4);
      return a.at(A, M, 10 + b * 26 * Math.max(0, 1 - Math.abs(g - 0.5) * 1.7));
    },
    30,
    16,
    t.tex(700, 420, (g, y, M) => {
      g.fillStyle = e.M;
      g.fillRect(0, 0, y, M);
      for (const A of [0.14, 0.86]) {
        brush(
          g,
          [
            [y * 0.1, M * A],
            [y * 0.5, M * A],
            [y * 0.9, M * A],
          ],
          16,
          e.S,
        );
      }
    }),
    2.6,
  );
  t.pipe(
    [
      [0, 274, -104],
      [0, 284, -126],
      [0, 254, -144],
      [0, 206, -142],
      [0, 160, -138],
      [0, 126, -140],
    ],
    [
      [9, 9],
      [15, 12],
      [21, 14],
      [22, 13],
      [18, 10],
      [3, 3],
    ],
    t.tex(768, 900, (g, y, M) => {
      g.fillStyle = e.S;
      g.fillRect(0, 0, y, M);
      for (let A = 0; A < 9; A++) {
        brush(
          g,
          [
            [(y * (A + 0.5)) / 9, M * 0.1],
            [(y * (A + 0.5)) / 9 + 10, M * 0.45],
            [(y * (A + 0.5)) / 9, M * 0.8],
          ],
          15,
          e.K,
        );
      }
    }),
    {
      s: [-1, 0, 0],
    },
  );
  const m = t.done();
  const _ = new Set();
  m.traverse((g) => {
    if (!g.isMesh || _.has(g.geometry)) {
      return;
    }
    _.add(g.geometry);
    const y = g.geometry.attributes.position;
    for (let M = 0; M < y.count; M++) {
      const A = y.getY(M);
      if (A > 78) {
        y.setY(M, 78 + (A - 78) * 1.0208);
      }
    }
    y.needsUpdate = true;
  });
  return m;
}
function buildPawn(s) {
  const t = new Sculptor(s, 31);
  const e = t.C;
  t.lotus(100);
  t.seat(100);
  t.both(() => {
    t.ell([26, 87, 10], [19, 12, 29], t.F('K'), {
      hull: 0.6,
    });
    t.pipe(
      [
        [24, 92, -2],
        [23, 120, 0],
        [22, 160, 0],
      ],
      [17, 17, 19],
      t.tex(512, 256, (o, a, l) => {
        o.fillStyle = e.C;
        o.fillRect(0, 0, a, l);
        for (const c of [0.4, 0.62]) {
          brush(
            o,
            [
              [0, l * c],
              [a * 0.5, l * (c - 0.05)],
              [a, l * c],
            ],
            12,
            e.K,
          );
        }
      }),
    );
  });
  const n = t.loft(
    [
      [136, 66, 52],
      [141, 67, 53],
      [180, 61, 48],
      [230, 52, 41],
      [270, 44, 34],
      [284, 34, 28],
    ],
    t.tex(2048, 760, (o, a, l) => {
      o.fillStyle = e.M;
      o.fillRect(0, 0, a, l);
      o.fillStyle = e.S;
      o.fillRect(0, l * 0.88, a, l * 0.12);
      brush(
        o,
        Array.from(
          {
            length: 50,
          },
          (c, h) => [(h * a) / 49, l * 0.88],
        ),
        16,
        e.K,
      );
      for (const c of [0.5, 0.002, 0.998]) {
        brush(
          o,
          [
            [a * c, l * 0.08],
            [a * c + 4, l * 0.5],
            [a * c, l * 0.98],
          ],
          16,
          e.K,
        );
      }
      for (const c of [0.36, 0.52, 0.68]) {
        brush(
          o,
          [
            [a * 0.485, l * c],
            [a * 0.515, l * c],
          ],
          13,
          e.K,
        );
      }
      for (const c of [0.2, 0.32, 0.68, 0.8]) {
        brush(
          o,
          [
            [a * c, l * 0.6],
            [a * c, l * 0.84],
          ],
          12,
          e.K,
        );
      }
    }),
    {
      capMat: t.F('K'),
    },
  );
  const i = [72, 79, 34];
  const r = [93, 410, 58];
  t.pipe([i, [82.5, 241, 46], r], [5.5, 5.5, 5.5], t.F('S'), {
    seg: 12,
    cap: [1, 0],
  });
  t.at([93, 410, 58], [0.05, 0, -0.064], () => {
    const o = 'M300 128 C284 152 284 174 292 194 L308 194 C316 174 316 152 300 128 Z';
    t.slab(
      o,
      9,
      t.slabTex(o, 'C', (a) => a('M300 144 L300 194', null, 'K', 3)),
      {
        ox: 300,
        oy: 196,
        bevel: 2,
      },
    );
    t.pipe(
      [
        [0, 4, 0],
        [0, -12, 0],
        [0, -28, 0],
      ],
      [10, 13, 15],
      t.tex(256, 128, (a, l, c) => {
        a.fillStyle = e.M;
        a.fillRect(0, 0, l, c);
        for (let h = 0; h < 9; h++) {
          brush(
            a,
            [
              [(l * (h + 0.5)) / 9, c * 0.35],
              [(l * (h + 0.5)) / 9, c],
            ],
            7,
            e.K,
          );
        }
      }),
      {
        cap: [0, 0],
        seg: 18,
      },
    );
  });
  buildSleeve(
    t,
    [
      [40, 270, 0],
      [70, 248, 4],
      [84, 228, 20],
      [84, 226, 38],
    ],
    [18, 18, 17, 16],
  );
  t.pipe(
    [
      [84.5, 226, 33],
      [84.5, 227, 42],
    ],
    [17.5, 17.5],
    t.F('S'),
    {
      cap: [0, 0],
      n: 2,
    },
  );
  buildFist(t, [84, 232, 48], [0, 0.2, 0]);
  buildSleeve(
    t,
    [
      [-40, 270, 0],
      [-68, 244, 6],
      [-70, 216, 28],
      [-56, 200, 48],
    ],
    [18, 18, 17, 14],
  );
  t.at([-52, 196, 66], [-0.05, -0.2, 0], () => {
    const o = latheGeometry(
      [
        [0, -9],
        [62, -3],
        [66, 0],
        [63, 4],
        [44, 10],
        [14, 15],
        [0, 16],
      ],
      64,
    );
    const a = o.attributes.uv;
    const l = o.attributes.position;
    for (let c = 0; c < l.count; c++) {
      a.setXY(c, 0.5 + l.getX(c) / 132, 0.5 - l.getZ(c) / 132);
    }
    o.rotateX(Math.PI / 2);
    t.add(
      o,
      t.tex(1056, 1056, (c, h) => {
        const f = h / 2;
        const u = 8;
        c.fillStyle = e.S;
        c.fillRect(0, 0, h, h);
        for (const [p, d] of [
          [55, 'M'],
          [42, 'C'],
        ]) {
          fillPolygon(c, arcPoints(f, f, p * u, 0, TAU, 70), e[d]);
          brush(c, arcPoints(f, f, p * u, 0, TAU, 70), 34, e.K);
        }
        brush(
          c,
          spiralPath(f, f, 35 * u, 4)
            .slice(1)
            .split(' L')
            .map((p) => p.split(' ').map(Number)),
          22,
          e.K,
        );
        fillPolygon(c, arcPoints(f, f, 12 * u, 0, TAU, 30), e.S);
        brush(c, arcPoints(f, f, 12 * u, 0, TAU, 30), 32, e.K);
        for (let p = 0; p < 16; p++) {
          fillPolygon(
            c,
            arcPoints(
              f + 60.5 * u * Math.cos((p * TAU) / 16),
              f + 60.5 * u * Math.sin((p * TAU) / 16),
              19,
              0,
              TAU,
              12,
            ),
            e.K,
          );
        }
      }),
      1,
    );
  });
  t.loft(
    [
      [256, 38, 32],
      [264, 46, 39],
      [278, 44, 38],
      [290, 30, 29],
      [296, 26, 26],
    ],
    t.F('A'),
    {
      n: 3,
    },
  );
  for (const [o, a] of [
    ['M196 342 L184 374 L199 366 L204 344 Z', 0.1],
    ['M200 342 L214 376 L222 362 L208 340 Z', -0.1],
  ]) {
    t.at([0, 4, 40], [-0.12, 0, 0], () =>
      t.slab(o, 6, t.F('A'), {
        hull: 0.9,
      }),
    );
  }
  buildHead(t, 0, 331, 1.12, {
    hair: {
      top: -36,
    },
  });
  t.both(() =>
    t.line(
      [
        [50, 356, 8],
        [48, 322, 16],
        [34, 296, 26],
        [12, 284, 34],
      ],
      1.7,
    ),
  );
  t.at([0, 6, 0], [0, 0, 0], () => {
    const o = t.tex(2048, 1024, (a, l, c) => {
      a.fillStyle = e.S;
      a.fillRect(0, 0, l, c);
      for (const h of [0.28, 0.5, 0.72]) {
        brush(
          a,
          Array.from(
            {
              length: 60,
            },
            (f, u) => [(u * l) / 59, c * h + Math.sin(u * 1.3) * 3],
          ),
          16,
          e.K,
        );
      }
      for (let h = 0; h < 16; h++) {
        brush(
          a,
          [
            [(l * (h + 0.5)) / 16, 0],
            [(l * (h + 0.5)) / 16, c],
          ],
          15,
          e.K,
        );
      }
    });
    t.add(
      latheGeometry(
        [
          [97, 352],
          [96, 360],
          [62, 378],
          [34, 402],
          [16, 428],
          [11, 441],
        ].reduce((a, l, c, h) => {
          if (c) {
            for (let f = 1; f <= 4; f++) {
              a.push([
                h[c - 1][0] + ((l[0] - h[c - 1][0]) * f) / 4,
                h[c - 1][1] + ((l[1] - h[c - 1][1]) * f) / 4,
              ]);
            }
          } else {
            a.push(l);
          }
          return a;
        }, []),
      ),
      o,
    );
    t.add(
      latheGeometry(
        [
          [0, 392],
          [40, 380],
          [97, 352],
        ]
          .reverse()
          .map((a) => a)
          .reverse(),
      ),
      t.tex(1024, 256, (a, l, c) => {
        a.fillStyle = e.W;
        a.fillRect(0, 0, l, c);
        for (let h = 0; h < 24; h++) {
          brush(
            a,
            [
              [(l * (h + 0.5)) / 24, 0],
              [(l * (h + 0.5)) / 24, c],
            ],
            7,
            e.K,
          );
        }
      }),
      0,
    );
    t.loft(
      [
        [436, 16, 16],
        [438, 17, 17],
        [452, 12.5, 12.5],
        [455, 10, 10],
      ],
      t.F('M'),
      {
        n: 3,
        seg: 32,
      },
    );
    t.pipe(
      [
        [0, 452, 0],
        [0, 466, 0],
        [0, 486, 0],
      ],
      [7, 7.5, 1],
      t.F('C'),
      {
        cap: [0, 1],
      },
    );
  });
  return t.done();
}
export const BUILDERS = {
  vua: buildKing,
  hau: buildQueen,
  tuong: buildBishop,
  ma: buildKnight,
  xe: buildRook,
  tot: buildPawn,
};
