// Real hair: thousands of single hairs. The sculpt gives about fifteen hundred combed guides in small bunches; every hair grows between
// three guides of its bunch. Light runs along a hair as it does in life: a white gleam, a warmer one behind it, and a glow from behind.
import * as THREE from 'three';
const P = 18, ROW = 113;      // points per hair, hairs per texture row: the same numbers as in unpack.js

/** raw: { data }, the points of all hairs as unpack.js combs them, for exactly this count. Lights: up to nine, set with light(). */
export function Hair(raw, count, calm) {
  const W = ROW * P, H = Math.ceil(count / ROW), data = raw.data;
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(), p = [], idx = []; const parts = [1, 2, 3].map((s) => { const start = idx.length; for (let i = 0; i < P - 1; i += s) { const j = Math.min(P - 1, i + s); idx.push(i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2); } return [start, idx.length - start]; }); /* the same hair with every point, every second, every third */ for (let i = 0; i < P; i++) p.push(i, -1, 0, i, 1, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.setDrawRange(...parts[0]); g.instanceCount = count;
  const uniforms = { map: { value: map }, res: { value: new THREE.Vector2(1, 1) }, wide: { value: 1 }, sway: { value: new THREE.Vector3() }, lampAt: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, lamp: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, alphaToCoverage: true, vertexShader: `
    uniform sampler2D map; uniform vec2 res; uniform float wide; uniform vec3 sway; varying vec3 vAt, vAlong, vOut; varying float vDeep, vRnd, vPart, vSide, vCover;
    vec4 hair(int i) { int h = gl_InstanceID; vec4 q = texelFetch(map, ivec2((h % ${ROW}) * ${P} + clamp(i, 0, ${P - 1}), h / ${ROW}), 0); float t = float(i) / ${P - 1}.; q.xyz += sway * t * t * smoothstep(.0, 1.6, q.w); return q; }
    void main() {
      int i = int(position.x); vec4 q = hair(i); vec3 t = hair(min(i + 1, ${P - 1})).xyz - hair(max(i - 1, 0)).xyz; vPart = position.x / ${P - 1}.; vSide = position.y; vDeep = q.w; vRnd = fract(float(gl_InstanceID) * .6180339);
      vec4 w = modelMatrix * vec4(q.xyz, 1.); vAt = w.xyz; vAlong = normalize(mat3(modelMatrix) * t); vOut = normalize(mat3(modelMatrix) * ((q.xyz - vec3(0., 3.4, -1.2)) / vec3(55., 67., 81.)));
      vec4 a = projectionMatrix * viewMatrix * w, b = projectionMatrix * viewMatrix * (w + vec4(vAlong * .002, 0.)); vec2 d = normalize((b.xy / b.w - a.xy / a.w) * res + 1e-7);
      float r = .030 * wide * length(modelMatrix[0].xyz) * (.75 + .5 * vRnd) * (1. - .75 * smoothstep(.55, 1., vPart)) * projectionMatrix[1][1] / a.w * res.y * .5, px = max(r, .55); vCover = r / px; a.xy += vec2(-d.y, d.x) * position.y * px / res * 2. * a.w; gl_Position = a;
    }`, fragmentShader: `
    uniform vec3 lamp[9], lampAt[9]; varying vec3 vAt, vAlong, vOut; varying float vDeep, vRnd, vPart, vSide, vCover;
    float gleam(vec3 t, vec3 h, float e) { float d = dot(t, h); return pow(max(0., 1. - d * d), e) * smoothstep(-1., 0., d); }
    void main() {
      vec3 v = normalize(cameraPosition - vAt), t = normalize(vAlong), n = normalize(vOut), t1 = normalize(t - n * (.10 + (vRnd - .5) * .16)), t2 = normalize(t + n * (.16 + (vRnd - .5) * .22)), sum = vec3(0.); float open = smoothstep(.1, 2.7, vDeep), ao = mix(.30, 1., open * open), round_ = sqrt(max(0., 1. - vSide * vSide * .8));
      vec3 base = mix(vec3(.0062, .0050, .0046), vec3(.0125, .0098, .0088), vRnd * vRnd);
      for (int i = 0; i < 9; i++) {
        vec3 l = normalize(lampAt[i] - vAt), h = normalize(l + v); float nl = dot(n, l), lit = smoothstep(-.30, .65, nl), tl = dot(t, l), wrap = sqrt(max(0., 1. - tl * tl));
        vec3 c = base * wrap * (.25 + .75 * lit) + (vec3(.046) * gleam(t1, h, 150.) + vec3(.030, .0245, .0215) * gleam(t2, h, 26.)) * lit * (.55 + .9 * vRnd) + vec3(.0042, .0032, .0028) * pow(max(0., dot(-v, l)), 5.) * smoothstep(1.4, 3., vDeep);
        sum += lamp[i] * c;
      }
      sum /= 1. + 14. * dot(sum, vec3(.3, .5, .2));      // black hair stays black under the big bright words, with its gleam
      gl_FragColor = vec4(sum * ao * round_, min(1., vCover) * (.96 - smoothstep(.96, 1., vPart) * .5));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); mesh.frustumCulled = false; const pull = new THREE.Vector3();
  return {
    mesh, uniforms,
    /** Lamp i as the head sees it: where it is (world) and how much light arrives. */
    light(i, where, colour) { uniforms.lampAt.value[i].copy(where); uniforms.lamp.value[i].copy(colour); },
    /** Far away a hair is thinner than a pixel and would break into dots: draw fewer and thicker ones, so that each covers whole pixels. The stray ones go first. few: on a phone, where every point counts. */
    look(distance, w, h, few) { const thin = 0.0003 / Math.tan(0.44) / distance * h * 0.5, wide = Math.max(20000 / count, Math.min(6, (few ? 0.66 : 0.42) / thin)); if (few) g.setDrawRange(...parts[thin > 0.5 ? 0 : thin > 0.26 ? 1 : 2]); g.instanceCount = Math.floor(Math.min(count, 20000 / wide * 1.15)); uniforms.wide.value = wide; uniforms.res.value.set(w, h); },
    /** A soft spring: the hair follows the head and the wind a moment later. force in centimetres. */
    move(dt, force) { if (calm) return; const x = uniforms.sway.value; for (const k of ['x', 'y', 'z']) { pull[k] += ((force[k] - x[k]) * 90 - pull[k] * 7) * dt; x[k] += pull[k] * dt; if (Math.abs(x[k]) > 5) { x[k] = Math.sign(x[k]) * 5; pull[k] = 0; } } },
  };
}
