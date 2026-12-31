// The matrix under the room: every place can turn into the number of its own brightness, written on the surface where it is. That is how a
// computer sees a picture. The pointer uncovers it, a click sends a ring of numbers over the walls, and in the introduction it takes the whole room.
// The same pass also sets the posters and paints the idea on the walls (poster.js).
import * as THREE from 'three';
import { pass, plain, target } from './light.js';
import { NUMBERS, signs } from './code.js';
import { POSTER, sheets, art } from './poster.js';
const { min, max, exp, tan, PI, hypot, abs } = Math, WAVES = 5, V4 = () => new THREE.Vector4(0, -99, 0, 0);

const PLACE = 'uniform sampler2D depth; uniform vec2 lens, ends; uniform mat4 cam, vp; float far_(vec2 p) { return ends.x * ends.y / (ends.y - (ends.y - ends.x) * texture2D(depth, p).r); } vec3 at_(vec2 p, float z) { return vec3((p * 2. - 1.) * lens * z, -z); } vec3 view_(vec2 p) { float z = far_(p); return vec3((p * 2. - 1.) * lens * z, -z); }\n';
// where the pointer has been, kept on the surfaces while the visitor looks around
const TRAIL = PLACE + `uniform mat4 before; uniform vec4 line; uniform float add, keep, wide; void main() { vec4 q = before * (cam * vec4(view_(v), 1.)); vec2 u = q.xy / q.w * .5 + .5; float old = q.w > 0. && all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.))) ? texture2D(a, u).r * keep : 0.;
  vec2 s = vec2(wide, 1.), p = (v - line.xy) * s, d = (line.zw - line.xy) * s; float r = length(p - d * clamp(dot(p, d) / max(dot(d, d), 1e-6), 0., 1.)); gl_FragColor = vec4(max(old, add * smoothstep(.085, .02, r))); }`;
const LOOK = PLACE + NUMBERS + `uniform sampler2D trail, art; uniform mat4 spot; uniform vec4 waves[${WAVES}], force[${WAVES}], take, heal; uniform float time, level, beat, big, idea, layers; uniform mat3 faceAt;
  float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }

#ifdef PRINTS
  ${POSTER}
#endif
  void main() { vec4 pic = texture2D(a, v); vec2 dx = vec2(px.x, 0.), dy = vec2(0., px.y); vec3 l_ = view_(v - dx), r_ = view_(v + dx), d_ = view_(v - dy), u_ = view_(v + dy); float z = far_(v), i0 = 1. / z, ih = -.5 / l_.z - .5 / r_.z, iv = -.5 / d_.z - .5 / u_.z;
    if (abs(i0 - ih) * z > .02 && abs(l_.z - r_.z) < .03 * z) z = 1. / ih; else if (abs(i0 - iv) * z > .02 && abs(d_.z - u_.z) < .03 * z) z = 1. / iv; i0 = 1. / z;      // hair-thin gaps between two walls: look past them
    vec3 p = at_(v, z), L = p - l_, R = r_ - p, D = p - d_, U = u_ - p, n = normalize(mat3(cam) * cross(abs(L.z) < abs(R.z) ? L : R, abs(D.z) < abs(U.z) ? D : U)), P = (cam * vec4(p, 1.)).xyz; float l = lum(pic.rgb), who = fract(pic.a), me = pic.a < 1.01 ? step(.02, who) * step(who, .975) : step(pic.a, 2.3) * max(step(.02, who) * step(who, .42), step(.935, who) * step(who, .975)), own = smoothstep(6., 14., pic.a), mpp = 2. * lens.y * z * px.y;
    // creases and outlines: 1 / distance is flat on every flat thing, so where it bends there is an edge
    vec2 w = vec2(1.6); float bend = abs(1. / far_(v - dx * w.x) + 1. / far_(v + dx * w.x) - 2. * i0) + abs(1. / far_(v - dy * w.y) + 1. / far_(v + dy * w.y) - 2. * i0), e = smoothstep(.0016, .010, bend * z) * smoothstep(30., 8., z);
    vec3 q_ = abs(n), ex = vec3(1., 0., 0.), ey = vec3(0., 0., -1.); float side = 1.; if (q_.x > max(q_.y, q_.z)) { ex = vec3(0., 0., -sign(n.x)); ey = vec3(0., 1., 0.); side = 0.; } else if (q_.z > q_.y) { ex = vec3(sign(n.z), 0., 0.); ey = vec3(0., 1., 0.); side = 2.; } vec2 g = vec2(dot(P, ex), dot(P, ey));
    vec3 c = pic.rgb;

#ifdef PRINTS
    if (layers > 0.) { /* what a picture made in a computer is built from: its mesh, the direction of every surface, the distance, and all of it together. On every drum the next one wipes over the last */
      float at = layers - 1., i = min(3., floor(at)), go = smoothstep(0., .42, at - i) * 1.5 - .2, x = v.x + (v.y - .5) * .28, n0 = step(x, go) > .5 ? i : i - 1., band = smoothstep(.006, .0, abs(x - go)) * step(.001, at - i) * step(at - i, .42); vec3 nv = transpose(mat3(cam)) * n; vec2 mesh = fract(vec2(g.x + g.y, g.x - g.y) / .16), mq = fract(g / .113); float th = .010 + mpp * 6., tri = max(step(min(mq.x, 1. - mq.x), th), max(step(min(mq.y, 1. - mq.y), th), step(abs(mq.x - mq.y), th * 1.4)));
      vec3 k = n0 < .5 ? vec3(.022, .030, .058) + vec3(.34, .52, 1.) * tri * smoothstep(7., 1., z) * (me > .5 ? 1.0 : .42) + vec3(.62, .78, 1.) * e * .8 + l * .10 : n0 < 1.5 ? pow(nv * .5 + .5, vec3(.9)) * vec3(.92, .88, 1.) * (.86 + .14 * l) : n0 < 2.5 ? vec3(1. - smoothstep(.9, 5.2, z)) * vec3(.94, .96, 1.) + .02 : c; if (who > .97) k = mix(k, c, .6); k += vec3(1., .85, .50) * band; gl_FragColor = vec4(mix(k, c, own), pic.a); return; }
    if (poster.x > .5) { gl_FragColor = vec4(poster_(v, c, me, e, z), 1.); return; }
    if (idea > 0.) { vec4 s = spot * vec4(P, 1.); vec2 u = s.xy / s.w * .5 + .5; vec2 in2 = step(vec2(0.), u) * step(u, vec2(1.)), m2 = texture2D(art, u).rg * in2.x * in2.y * step(0., s.w) * (1. - me) * (1. - own) * smoothstep(0., .12, idea * 1.3 - distance(u, vec2(.5))); vec3 lit = vec3(.42 + 1.1 * pow(l, .75)) * max(1., idea); c = mix(c, vec3(1., .70, .22) * lit, m2.y * .96); c = mix(c, vec3(1., .97, .90) * lit * 1.08, m2.x * .97); }

#endif
    // the sheet of numbers on this surface; a cell is one number and turns over as a whole
    float H = .046, W = H * 2.7; vec2 q = vec2(g.x / W, -g.y / H), id = floor(q), f = q - id; vec3 C = P + ex * ((id.x + .5) * W - g.x) - ey * ((id.y + .5) * H + g.y); vec4 s4 = vp * vec4(C, 1.); vec2 at = s4.xy / s4.w * .5 + .5; float same = step(abs(far_(at) - s4.w), .10 + .03 * z); vec3 real = mix(pic.rgb, texture2D(a, at).rgb, same); float h = hash(vec3(id, side + 3.)), val = lum(real);
    float t = texture2D(trail, mix(v, at, same)).r, m = smoothstep(h * .55, h * .55 + .22, t) * .92 * step(z, 12.), hot = 0., ring_ = 0.;      // not on the sky: there is nothing to write on

    for (int i = 0; i < ${WAVES}; i++) { if (force[i].x < .004) continue; float back = waves[i].w - distance(C, waves[i].xyz) - h * .10; float far_ = waves[i].w - distance(p, waves[i].xyz); ring_ = max(ring_, min(1., smoothstep(-.02, .14, far_) * exp(-max(0., far_) / force[i].y) * force[i].x * 1.5)); hot = max(hot, step(0., back) * exp(-back * 16.) * force[i].x); }
    float d = take.w - distance(C, take.xyz) - h * .42, all_ = smoothstep(0., .10, d); hot = max(hot, all_ * exp(-max(0., d) * 5.) * step(.01, take.w)); float b_ = heal.w - distance(C, heal.xyz) - h * .42; all_ *= 1. - smoothstep(0., .08, b_) * step(.01, heal.w); hot = max(hot, exp(-b_ * b_ * 30.) * step(.01, heal.w) * all_); all_ *= 1. - me * (1. - .85 * beat); m = max(m * (1. - .6 * me), all_);
    { vec3 h_ = faceAt * vec3(v * 2. - 1., 1.); if (h_.z != 0.) m *= 1. - me * (1. - smoothstep(.95, 1.25, length(h_.xy / h_.z / vec2(.56, .72)))); } /* the face stays black with its question mark, numbers or not */
    if (max(m, ring_) < .01) { gl_FragColor = vec4(c, pic.a); return; }
    float turn = floor(time * (.5 + .9 * h) + h * 9.), u = eased((fract(time * (.5 + .9 * h) + h * 9.) - .55) * 2.4), shake = .10 + .5 * hot, v0 = clamp(val * 1.15 + (hash(vec3(id, turn)) - .5) * shake, 0., .99), v1 = clamp(val * 1.15 + (hash(vec3(id, turn + 1.)) - .5) * shake, 0., .99), lod = clamp(log2(64. * mpp / max(.35, abs(dot(n, normalize(P - cam[3].xyz)))) / H) - 1.1, 0., 5.), ink = z < 12. ? number(f, v0, v1, u, lod) : 0.;
    vec3 hue = mix(vec3(.60, .74, 1.), real / max(.06, max(real.r, max(real.g, real.b))), .5), paper = mix(pic.rgb * .22, pic.rgb * .10 + vec3(.006, .010, .024), all_); float bright = .20 + 1.75 * pow(val, .62) + .22 * sin(3.14159 * u) + all_ * beat * .9 * pow(.5 + .5 * sin(distance(C, take.xyz) * 7. - time * 9.), 6.);
    vec3 k = paper + (hue * bright * mix(1., level, all_) + vec3(1., .86, .56) * hot * 1.1) * ink * 1.25 + vec3(.45, .60, 1.) * e * (.26 + .20 * hot) * all_ * level; vec3 all = mix(c, k, m); all = mix(all, all * .80 + (hue * bright + vec3(1., .86, .56) * hot * 1.1) * ink * 1.25, ring_ * (1. - m) * (1. - .6 * me)); /* a ring writes its numbers in light over the room; dark boxes behind them looked like a broken picture */ gl_FragColor = vec4(mix(all, c, own), pic.a); }`;

export function Matrix({ small }) {
  const place = () => ({ depth: { value: null }, lens: { value: new THREE.Vector2() }, ends: { value: new THREE.Vector2() }, cam: { value: new THREE.Matrix4() }, vp: { value: new THREE.Matrix4() } }), letters = new THREE.CanvasTexture(signs()); letters.flipY = false;
  const paint = pass(TRAIL, plain({ ...place(), before: { value: new THREE.Matrix4() }, line: { value: new THREE.Vector4() }, add: { value: 0 }, keep: { value: 1 }, wide: { value: 1 } })), u = paint.uniforms;
  const look = pass(LOOK, plain({ ...place(), letters: { value: letters }, trail: { value: null }, sheet: { value: null }, faceMark: { value: null }, faceAt: { value: new THREE.Matrix3() }, art: { value: null }, spot: { value: new THREE.Matrix4() }, idea: { value: 0 }, layers: { value: 0 }, poster: { value: new THREE.Vector4() }, hand: { value: new THREE.Vector2() }, waves: { value: Array.from({ length: WAVES }, V4) }, force: { value: Array.from({ length: WAVES }, () => new THREE.Vector4()) }, take: { value: V4() }, heal: { value: V4() }, time: { value: 0 }, level: { value: 1 }, beat: { value: 0 }, big: { value: 1 } }), { defines: { PRINTS: '' } }), q = look.uniforms, only = pass(LOOK, q);      // only: the numbers without the pictures, a third of the program
  const out = target(0), old = [target(0), target(0)], waves = Array.from({ length: WAVES }, () => ({ t: 9, power: 0, far: 0, long: 1 })), was = new THREE.Matrix4(), now = new THREE.Matrix4(); let next = 0, warm = 0, strokes = null, dt = 0, fresh = true, papers = null, painted = null;
  const round_ = (a) => Math.round(a * 50) / 50, papers_ = (aspect) => { if (papers?.aspect !== aspect) { papers?.list.forEach((t) => t.dispose()); papers = { aspect, list: sheets(aspect) }; } return papers.list; }, painted_ = (kind, aspect) => { if (painted?.kind !== kind || painted.aspect !== aspect) { painted?.map.dispose(); painted = { kind, aspect, map: art(kind, aspect) }; } return painted.map; };
  return {
    all: [paint, only], later: [look], take: q.take.value, heal: q.heal.value, poster: q.poster.value, hand: q.hand.value, get idea() { return q.idea.value; }, set idea(k) { q.idea.value = k; }, /** The layers a picture is made of: 0 none, from 1 to 5 one after the other. */ set layers(k) { q.layers.value = k; },
    /** Paints a drawing on the room that is whole only for a camera at p that looks at l. */
    paint(kind, p, l, fov, aspect) { const c = new THREE.PerspectiveCamera(fov, aspect, 0.05, 40); c.position.set(...p); c.lookAt(...l); c.updateMatrixWorld(); q.spot.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); q.art.value = painted_(kind, round_(aspect)); },
    /** Prints the posters for a picture of this shape, while nobody waits for them. */
    papers(aspect) { return papers_(round_(aspect)); }, get painted() { return q.art.value; }, get level() { return q.level.value; }, set level(k) { q.level.value = k; }, set beat(k) { q.beat.value = k; },
    get on() { return !!strokes || warm > 0.01 || q.take.value.w > 0 || q.poster.value.x > 0 || q.idea.value > 0 || q.layers.value > 0 || waves.some((w) => w.t < w.long); },
    /** The question mark in front of the face (him.js), for the posters. */ face: null,
    size(w, h) { out.setSize(w, h); const k = Math.round(small ? 72 : 108); for (const t of old) t.setSize(Math.max(2, Math.round(k * w / h)), k); fresh = true; },
    /** The pointer went from a to b (0 to 1, y upwards). k: how strongly. */
    brush(ax, ay, bx, by, k) { strokes = strokes ? [strokes[0], strokes[1], bx, by, max(strokes[4], k)] : [ax, ay, bx, by, k]; },
    /** A ring of numbers over everything, from a point of the room. */
    ring(p, power = 1, far = 2.6, long = 1.7) { const i = next++ % WAVES, w = waves[i]; w.t = 0; w.power = power; w.far = far; w.long = long; q.waves.value[i].set(p.x, p.y, p.z, 0); },
    step(d) { dt = d; waves.forEach((w, i) => { w.t += d; const k = min(1, w.t / w.long); q.waves.value[i].w = w.far * (1 - (1 - k) ** 2.4); q.force.value[i].set(k < 1 ? w.power * (1 - k) ** 0.8 : 0, 0.10 + 0.32 * k * w.far * 0.4, 0, 0); }); },
    draw({ run, picture, full, camera, time, ratio }) {
      if (out.width !== picture.width || out.height !== picture.height) this.size(picture.width, picture.height); const t = tan(camera.fov * PI / 360); now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      for (const x of [u, q]) { x.depth.value = full.depthTexture; x.lens.value.set(t * camera.aspect, t); x.ends.value.set(camera.near, camera.far); x.cam.value.copy(camera.matrixWorld); x.vp.value.copy(now); }
      const keep = exp(-dt * 2.6), k = strokes?.[4] ?? 0; warm = max(warm * keep, k); if (fresh) { was.copy(now); warm = max(k, 0); }
      if (warm > 0.01) { if (strokes) u.line.value.set(...strokes.slice(0, 4)); u.add.value = k; u.keep.value = fresh ? 0 : keep; u.before.value.copy(was); u.wide.value = camera.aspect; run(paint, old[0], old[1]); old.reverse(); }
      strokes = null; fresh = false; was.copy(now); if (!this.on) return picture; q.trail.value = old[0].texture; if (q.poster.value.x > 0) { q.sheet.value = papers_(round_(camera.aspect))[q.poster.value.x - 1]; } { const f = this.face, e = f && was.clone().multiply(f.matrixWorld).elements; if (f) { q.faceMark.value = f.material.map; if (f.material.color.r > 0.02) q.faceAt.value.set(e[0], e[4], e[12], e[1], e[5], e[13], e[3], e[7], e[15]).invert(); else q.faceAt.value.multiplyScalar(0); } } q.time.value = time; q.big.value = ratio; run(q.poster.value.x > 0 || q.idea.value > 0 || q.layers.value > 0 ? look : only, picture, out); return out;
    },
    /** Without the pass: the trail is forgotten. */
    rest() { fresh = true; },
  };
}
