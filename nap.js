// Keeps the kitty's place on the sill until she has loaded: photographs of her asleep, one from each of twelve places in the room (tools/nap.mjs takes them). The one taken
// nearest to where the visitor looks from is shown, so she seems to lie there from the first moment.
import * as THREE from 'three';
/** Where she lies, how much of the sill one picture shows (metres), and where they were taken: four from across the room, eight on a bow around her. Rows of four in the file, from the top left. */
export const AT = [-2.635, 1.055, 1.22], WIDE = 0.32, HIGH = 0.24, EYES = [[1.15, 1.46, 3.11], [-0.20, 1.46, 2.90], [0.90, 1.46, 0.95], [-0.90, 1.46, 1.95], ...[-60, -42, -26, -10, 6, 22, 40, 60].map((a) => [AT[0] + Math.cos(a * Math.PI / 180), 1.46, AT[2] + Math.sin(a * Math.PI / 180)])];
const NEAR = 0.14 /* the picture stands in front of her middle, or the sill would hide her paws */;
export function Nap(url) {
  const middle = new THREE.Vector3(...AT), from = EYES.map((e) => new THREE.Vector3(...e).sub(middle).normalize()), way = new THREE.Vector3(), map = new THREE.TextureLoader().load(url) /* until it is there, nothing shows */; map.colorSpace = THREE.SRGBColorSpace; map.repeat.set(1 / 4, 1 / 3); map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH), new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(0.8) /* the corners of a real thing are darker */, transparent: true, alphaTest: 0.02, fog: false })); mesh.userData.stays = true;
  return { mesh, step(eye) { way.set(...eye).sub(middle); const far = way.length(); way.divideScalar(far); let best = 0; from.forEach((d, i) => { if (d.dot(way) > from[best].dot(way)) best = i; }); map.offset.set((best % 4) / 4, (2 - (best >> 2)) / 3);
    mesh.position.copy(middle).addScaledVector(way, NEAR); mesh.scale.setScalar(Math.max(0.1, (far - NEAR) / far)); mesh.lookAt(...eye); }, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); map.dispose(); } };
}
