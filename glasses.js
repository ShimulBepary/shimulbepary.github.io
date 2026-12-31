// Shimul's own glasses, traced from a photo of them (55-19-145): black browline, dark metal wire, ridged bridge, gold corners.
// Outlines are in millimetres from the middle of a lens; the group is in centimetres of the head (add it to him.head).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { keep } from './kept.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LENS = [[-27, 8.4], [-27, 13.5], [-25.2, 16.8], [-21, 19.1], [-12.7, 20.5], [-3.2, 20.7], [8.7, 20], [19.4, 19.1], [24.1, 17.6], [26.5, 14.1], [27.3, 9], [26.5, 2], [24.1, -6], [21.1, -12.3], [17, -16.9], [9.9, -19.5], [1.5, -20.7], [-8, -20], [-15.1, -18], [-19.8, -13.4], [-23.4, -6], [-26, 2]];
const BROW = [[-29.4, 7.6], [-30.3, 12.4], [-29, 16.8], [-25, 20.6], [-17.6, 23.8], [-8, 25.5], [2.7, 26], [18.2, 24.9], [34.4, 22.4]];
/** Height of the middle of the lenses on the head. */
const GY = 0.15;

export function Glasses(real) {
  const all = new THREE.Group(), add_ = (g, m) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; k.renderOrder = 3.2; all.add(k); }, std = (o) => real(new THREE.MeshStandardMaterial({ envMapIntensity: 3, ...o, transparent: true, blending: THREE.NoBlending }), { probe: true })      /* solid, but drawn after the darkness and the numbers of the face (him.js), before the question mark */;
  const black = std({ color: 0x030304, roughness: 0.75, envMapIntensity: 0.4 }), bridge = std({ color: 0x74777f, metalness: 0.8, roughness: 0.28, envMapIntensity: 8 }), metal = std({ color: 0xb4b7c2, metalness: 0.6, roughness: 0.35 }), gold = std({ color: 0xf0c868, metalness: 1, roughness: 0.3 });
  const parts_ = keep('glasses', () => { const all = [];
  /** A point of the flat outline on the curved, slightly tilted front of the frame. */
  const at = (x, y, z, side) => V(side * (37 + x) / 10, GY + y / 10, 9.35 - 0.031 * ((37 + x) / 10) ** 2 + y * 0.012 + z);
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(([x, y]) => V(x, y, 0)), closed, 'centripetal'), shape = (p) => new THREE.Shape(p.map((q) => new THREE.Vector2(q.x, q.y)));
  const add = (g, m) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); all.push([g, m]); };
  const place = (g, side) => {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, a = p.array;
    for (let i = 0; i < p.count; i++) { const q = at(p.getX(i), p.getY(i), p.getZ(i) / 10, side); p.setXYZ(i, q.x, q.y, q.z); }
    if (side < 0) for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) [a[i + k], a[i + 3 + k]] = [a[i + 3 + k], a[i + k]];      // mirrored: turn every triangle round
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); const s = toCreasedNormals(mergeVertices(g, 1e-4), 0.7); return s;
  };
  const lens = curve(LENS, true).getPoints(160).slice(0, -1);
  for (const side of [-1, 1]) {
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lens.filter((_, i) => i % 2 === 0).map((q) => at(q.x, q.y, 0.05, side)), true), 240, 0.062, 12, true), metal);
    const up = curve(BROW).getPoints(60), low = curve(LENS.slice(0, 11)).getPoints(60).reverse().map((q) => V(q.x * 0.985, q.y - 0.5, 0));
    add(place(new THREE.ExtrudeGeometry(shape([...up, V(35.2, 19.5), V(34.9, 15.9), V(33, 12.4), V(32.2, 7.6), V(28.4, 7.4), ...low]), { depth: 2.2, bevelEnabled: true, bevelThickness: 1.1, bevelSize: 0.55, bevelOffset: -0.35, bevelSegments: 6, steps: 1 }), side), black);
    const corner = new RoundedBoxGeometry(3.6, 1.5, 3.9, 3, 0.35); corner.translate(33.9, 18.3, 2); add(place(corner, side), gold);
    const arm = new THREE.BoxGeometry(0.24, 0.62, 1, 1, 2, 40), p = arm.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getZ(i), b = Math.max(0, t - 0.78) / 0.22; p.setXYZ(i, side * (7.02 + 0.85 * Math.min(1, t * 1.3)) + p.getX(i), GY + 1.62 + p.getY(i) * (1 - 0.25 * t) - 3 * b * b, 7.9 - t * 10.6); }
    arm.computeVertexNormals(); add(arm, black);
  }
  for (const y of [-0.13, 0, 0.13]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.86, -0.4, 0, 0.4, 0.86].map((x) => V(x, GY + 1.45 + y + 0.1 * (1 - (x / 0.86) ** 2), 9.42 + (y ? 0 : 0.05)))), 30, 0.085, 12), bridge);
  return [black, bridge, metal, gold].map((m) => mergeVertices(mergeGeometries(all.filter(([, k]) => k === m).map(([g]) => g)), 1e-5)); }); [black, bridge, metal, gold].forEach((m, i) => add_(parts_[i], m));      // one drawing for each material
  all.scale.y = 1.108; all.position.y = GY * (1 - all.scale.y); return all;      // the head is made a little shorter, the glasses are not
}
