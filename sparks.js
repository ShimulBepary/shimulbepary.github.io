// Small lights that fly off when something is touched, and the soft round dot they are drawn with.
import * as THREE from 'three';
import { GLOW } from './light.js';
export function Sparks(scene, calm) {
  const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), c = cv.getContext('2d', { willReadFrequently: true }), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of [[0, 1], [0.18, 0.75], [0.5, 0.16], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const MOST = 90, dot = new THREE.CanvasTexture(cv), all = Array.from({ length: MOST }, () => ({ life: 0, p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), c: new THREE.Color() })), at = new Float32Array(MOST * 3), col = new Float32Array(MOST * 3), cloud = new THREE.BufferGeometry(); cloud.setAttribute('position', new THREE.BufferAttribute(at, 3)); cloud.setAttribute('color', new THREE.BufferAttribute(col, 3)); let next = 0, live = false;
  const points = new THREE.Points(cloud, new THREE.PointsMaterial({ map: dot, size: 0.045, vertexColors: true, ...GLOW, depthWrite: false, transparent: true })); points.frustumCulled = false; points.visible = false; scene.add(points);
  return {
    dot,
    burst(p, n = 20, colour = 0xa9c2ff, speed = 0.5) { if (calm) return; for (let i = 0; i < n; i++) { const s = all[next = (next + 1) % MOST]; s.life = 0.7 + Math.random() * 0.6; s.p.copy(p); s.v.randomDirection().multiplyScalar(speed * (0.4 + Math.random() * 0.8)); s.v.y += speed * 0.5; s.c.set(i % 3 ? colour : 0xffffff); } live = points.visible = true; },
    step(dt) { if (!live) return; live = false; all.forEach((s, i) => { if (s.life > 0) { s.life -= dt; live = true; s.v.multiplyScalar(1 - dt * 1.9); s.v.y -= dt * 0.35; s.p.addScaledVector(s.v, dt); } const k = Math.max(0, s.life) ** 1.4; at.set([s.p.x, s.p.y, s.p.z], i * 3); col.set([s.c.r * k, s.c.g * k, s.c.b * k], i * 3); }); cloud.attributes.position.needsUpdate = cloud.attributes.color.needsUpdate = true; points.visible = live; },
  };
}
