// The light pieces that stand on the board, built beforehand by tools/bake.mjs.

import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NoColorSpace, ShaderMaterial, TextureLoader,
} from 'three';
import { GOM, PAL, SON, deco, hullMat, light, paint, setDetail, setGom, setSon } from './art/core.js';

export const KINDS = { k: 'vua', q: 'hau', r: 'xe', b: 'tuong', n: 'ma', p: 'tot' };

// Printed paper shades in flat steps; skin has softer, warmer ones.
function printMaterial(map) {
  const lamp = `vec3(${light.toArray().map((v) => v.toFixed(3))})`;
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { map: { value: map } },
    vertexShader: `attribute float skin; varying vec2 vU; varying vec3 vN; varying float vS;
      void main() { vU = uv; vS = skin; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vN; varying float vS;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float l = dot(n, ${lamp});
        float s = mix(.70, .88, smoothstep(-.14, -.08, l)); s = mix(s, 1., smoothstep(.26, .32, l));
        vec3 paper = mix(vec3(s * .96, s * .93, s), vec3(1.), step(.999, s));
        vec3 warm = mix(mix(vec3(.90, .74, .60), vec3(.965, .865, .765), smoothstep(-.42, -.22, l)), vec3(1.), smoothstep(-.02, .16, l));
        gl_FragColor = vec4(texture2D(map, vU).rgb * mix(paper, warm, step(.5, vS)), 1.);
      }`,
  });
}

function sideMaterial(side, map) {
  if (!GOM[side] && !SON[side]) return printMaterial(map);
  setGom(!!GOM[side]);
  setSon(side);
  setDetail(0.5); // without the fine cracks and gold dust, which only show close up
  const material = paint(map, DoubleSide);
  setDetail(1);
  return material;
}

// The dark outline is the same shape turned inside out and grown a little.
function outlineMaterial(side) {
  const [width, wave] = GOM[side]
    ? ['2.0', '1. + .22 * sin(position.y * .11 + position.x * .07)']
    : ['2.7', '1. + .28 * sin(position.y * .21 + position.x * .13) * cos(position.z * .17)'];
  const ink = GOM[side] ? new Color().setStyle(PAL[side].K, LinearSRGBColorSpace) : new Color(0.114, 0.09, 0.078);
  return new ShaderMaterial({
    side: hullMat.side,
    uniforms: { ink: { value: ink } },
    vertexShader: `void main() { float w = ${width} * (${wave}); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * w * 2.0159, 1.); }`,
    fragmentShader: 'uniform vec3 ink; void main() { gl_FragColor = vec4(ink, 1.); }',
  });
}

function geometry(bytes, base, { count, indices, position, normal, uv, index }) {
  const packed = new Int16Array(bytes, base + position, count * 3);
  const places = new Float32Array(count * 3);
  for (let i = 0; i < places.length; i++) places[i] = packed[i] / 40;
  const normals = new Int8Array(bytes, base + normal, count * 4);
  const skin = new Uint8Array(count);
  const directions = new Int8Array(count * 4); // three bytes and a filler, which graphics chips like better
  for (let i = 0; i < count * 4; i++) if (i % 4 < 3) directions[i] = normals[i]; else skin[i >> 2] = normals[i] ? 255 : 0;
  const result = new BufferGeometry();
  result.setAttribute('position', new BufferAttribute(places, 3));
  result.setAttribute('normal', new BufferAttribute(directions, 4, true));
  result.setAttribute('uv', new BufferAttribute(new Uint16Array(bytes, base + uv, count * 2), 2, true));
  result.setAttribute('skin', new BufferAttribute(skin, 1, true));
  result.setIndex(new BufferAttribute(new Uint16Array(bytes, base + index, indices), 1));
  return result;
}

// Loads the six pieces of a side, 'son' for example. Returns a map of kind -> Group to clone.
export async function loadSide(side) {
  const url = (type) => new URL(`./models/${side}.${type}`, import.meta.url).href;
  const [bytes, map] = await Promise.all([
    fetch(url('bin')).then((response) => {
      if (!response.ok) throw new Error(`Could not load the pieces of ${side}`);
      return response.arrayBuffer();
    }),
    new TextureLoader().loadAsync(url('webp')),
  ]);
  map.flipY = false;
  map.colorSpace = NoColorSpace;
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 4;

  const size = new DataView(bytes).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)));
  const outline = outlineMaterial(side);
  const shared = GOM[side] || SON[side] ? null : sideMaterial(side, map);
  const models = {};
  for (const [kind, parts] of Object.entries(header)) {
    const model = new Group();
    const body = new Mesh(geometry(bytes, 4 + size, parts.body), shared ?? sideMaterial(side, map));
    model.add(body);
    deco(model, kind, side); // painted flowers and gilded bamboo
    if (parts.outline) {
      const rim = new Mesh(geometry(bytes, 4 + size, parts.outline), outline);
      rim.raycast = () => {}; // the body is enough to touch
      model.add(rim);
    }
    models[kind] = model;
  }
  return {
    models,
    dispose() {
      map.dispose();
      for (const model of Object.values(models)) model.traverse((mesh) => { mesh.geometry?.dispose(); mesh.material?.dispose(); });
    },
  };
}
