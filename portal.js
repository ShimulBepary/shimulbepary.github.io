// The way out, behind the entrance door: a shaft of turning frames, the same ones the room was folded from, with code running down their sides.
// Whoever walks into it goes back to the page they came from.
import * as THREE from 'three';
import { ENTRY } from './furniture.js';
import { signs, NUMBERS, WEIGHTS } from './code.js';
import { kept } from './start.js';
const W = ENTRY.x1 - ENTRY.x0, H = ENTRY.y1, Z = -0.128;

export function Portal(calm) {
  const letters = new THREE.CanvasTexture(signs()); letters.flipY = false;
  const uniforms = { letters: { value: letters }, time: { value: 0 }, eye: { value: new THREE.Vector3() }, k: { value: 0 }, rush: { value: 0 }, more_: { value: 0 } /* always 0, see textures.js */ }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 at; uniform float time, k, rush; uniform int more_; uniform vec3 eye; ${NUMBERS}${WEIGHTS}
    float frame(vec2 p, vec2 b, float r) { p = abs(p) - b + r; return length(max(p, 0.)) + min(max(p.x, p.y), 0.) - r; }
    mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
    void main() {
      vec2 mid = vec2(${((ENTRY.x0 + ENTRY.x1) / 2).toFixed(3)}, ${(H / 2).toFixed(3)}), half_ = vec2(${(W / 2).toFixed(3)}, ${(H / 2).toFixed(3)}), p = at.xy - mid; vec3 d = normalize(at - eye); vec2 way = d.xy / max(.12, abs(d.z)); way *= min(1., 1.5 / length(way));
      vec3 blue = vec3(.42, .60, 1.), gold = vec3(1., .70, .34), c = vec3(0.);
      float flow = time * .42 + rush * 5., step_ = .34; for (int i = 0; i < 15 + more_; i++) {      // frames, one behind the other, each turned a little further, like the layers of a cube
        float n = float(i) + 1. - fract(flow), id = floor(flow) + float(i), z = n * step_, near = smoothstep(0., .5, n) * exp(-n * .19); vec2 q = p + way * z; float slow = floor(time * .22 + id * .137), part = fract(time * .22 + id * .137), a = .10 * n + 1.5708 * (slow + smoothstep(.62, 1., part)); q = turn(a * step(.5, n)) * q / mix(half_, vec2(.40), smoothstep(0., 2.2, n));
        float e = abs(frame(q, vec2(.96), .16)), line = .012 / (e + .010) - .05; vec3 col = mix(blue, gold, smoothstep(2., 11., n)); c += col * max(0., line) * near * .42; c += col * exp(-e * 9.) * near * .10;
        vec2 g = floor((q + 9.) * 7.); float dust = hash(vec3(g, id)); vec2 f = fract((q + 9.) * 7.) - .5; c += mix(vec3(1.), gold, dust) * step(.93, dust) * (1. - smoothstep(.02, .16, length(f))) * near * .9;
      }
      // the sides of the shaft carry the code
      for (int s = 0; s < 2; s++) { float w = (sign(way[s]) * half_[s] - p[s]) / (abs(way[s]) > 1e-3 ? way[s] : 1e-3); vec2 o = p + way * w; if (w > 0. && abs(o[1 - s]) < half_[1 - s] * 1.2 && w < 5.) { float on = sign(way[s]), far_ = w * .8 - rush * 3. - time * .10; vec2 q = weights(s == 0 ? vec2(-on * far_, o.y + 9.) : vec2(far_, on * o.x + 9.), .085, 4. + float(s), time); c += (vec3(.42, .60, 1.) * q.x * .8 + vec3(1., .78, .42) * q.y * .8) * exp(-w * .6); } }
      vec2 heart = p + way * 5.; float r = length(heart / vec2(.8, 1.2)); c += mix(gold, vec3(1., .93, .82), exp(-r * 3.)) * (exp(-r * 1.6) * .8 + .9 * exp(-r * 5.)) * (1. + rush * 2.);
      float rim = -frame(p, half_, .01); c += mix(blue, vec3(.8, 1., .95), .4) * (exp(-rim * 34.) * (1.1 + .5 * sin(at.y * 23. + time * 4.) * sin(at.y * 9. - time * 2.6)) + exp(-rim * 9.) * .20); c = mix(c, vec3(.82, .93, 1.) * 1.6, smoothstep(.55, 1., rush)); gl_FragColor = vec4(c * k, 1.);
    }` })); mesh.position.set((ENTRY.x0 + ENTRY.x1) / 2, H / 2, Z);
  return { mesh, get rush() { return uniforms.rush.value; }, set rush(v) { uniforms.rush.value = v; }, step(time, open, eye) { mesh.visible = open > 0.004; uniforms.k.value = 0.25 + 0.75 * Math.min(1, open * 1.4); uniforms.time.value = calm ? 8 : time; uniforms.eye.value.copy(eye); } };
}

/** Where the visitor came from. Only a web page elsewhere counts; it is remembered for as long as this tab is open. */
const cameFrom = () => { try { const u = new URL(document.referrer); if (/^https?:$/.test(u.protocol) && u.origin !== location.origin) kept('from', u.href); } catch { /* opened directly */ } return kept('from') ?? ''; };
export const from = cameFrom(), host = from && new URL(from).host.replace(/^www\./, '');
/** Leaves the page the way it was entered. missed() is called when there is nowhere to go. */
export function leave(missed) {
  if (!from) return missed();      // a typed address: the page before this one may be anything
  const own = window.navigation?.entries?.().length ?? 1, here = window.navigation?.currentEntry?.index ?? 0; let gone = false; addEventListener('pagehide', () => (gone = true), { once: true });
  if (history.length > own) history.go(-1 - here); else location.href = from;
  setTimeout(() => { if (gone || document.hidden) return; if (history.length > own) location.href = from; else missed(); }, 1500);
}
