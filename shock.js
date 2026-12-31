// The force of a jump: lights are drawn in, then a ring runs over the floor and throws dust with it. Metres.
import * as THREE from 'three';
import { GLOW } from './light.js';
export function Shock(dot) {
  const N = 240, u = { t: { value: 9 }, power: { value: 0 }, charge: { value: 0 }, time: { value: 0 }, size: { value: 900 }, map: { value: dot } }, group = new THREE.Group(), more = { uniforms: u, transparent: true, depthWrite: false, ...GLOW };
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...more, vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 q; uniform float t, power, charge, time;
    void main() { float r = length(q), a = atan(q.y, q.x), R = 2.3 * (1. - exp(-2.7 * t)), d = r - R, ray = pow(abs(sin(a * 23. + 2.7 * sin(a * 7.))), 5.), w = .018 + .05 * t;
      float x = (exp(-d * d / (w * w)) * 1.6 + (d < 0. ? exp(d * 5.) * mix(.08, .55, ray) * smoothstep(.0, .35, r) : 0.)) * exp(-t * 2.3) * power; vec3 c = mix(vec3(.30, .50, 1.), vec3(1., .80, .48), exp(-t * 5.)) * x * 1.5;
      float k = fract(time * 1.5), e = r - mix(1.25, .18, k * k); c += vec3(.35, .55, 1.) * charge * (exp(-e * e * 900.) * k * .7 + .30 * exp(-r * r * 7.)); gl_FragColor = vec4(c, 1.); }` }));
  const seed = new Float32Array(N * 4).map(() => Math.random()), cloud = new THREE.BufferGeometry(); cloud.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); cloud.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const dust = new THREE.Points(cloud, new THREE.ShaderMaterial({ ...more, vertexShader: `attribute vec4 seed; uniform float t, power, charge, time, size; varying vec3 c;
    void main() { float a = seed.x * 6.2832, out_ = .15 + (.35 + 1.5 * seed.y) * (1. - exp(-3.1 * t)); vec3 p = vec3(cos(a) * out_, .03 + seed.z * seed.z * .85 * (1. - exp(-2.4 * t)) - .10 * t * t * seed.w, sin(a) * out_); float l = power * exp(-t * (1.2 + 1.6 * seed.w)) * step(0., p.y), s = mix(.010, .034, seed.w * seed.w);
      if (charge > 0.) { float k = fract(seed.y + time * (.9 + .7 * seed.w)), g = mix(1.15, .10, k * k); a += k * 1.6; p = vec3(cos(a) * g, mix(seed.z * 1.5, .62, k), sin(a) * g); l = charge * sin(3.1416 * k) * .8; s = mix(.006, .016, seed.w); }
      c = mix(vec3(.42, .62, 1.), vec3(1., .82, .5), step(.62, seed.x * 7. - floor(seed.x * 7.))) * l; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = s * size / max(.2, -v.z); }`, fragmentShader: 'uniform sampler2D map; varying vec3 c; void main() { gl_FragColor = vec4(c * texture2D(map, gl_PointCoord).a, 1.); }' })); dust.frustumCulled = ring.frustumCulled = false; group.add(ring, dust); group.visible = false;
  return { group, u };
}
