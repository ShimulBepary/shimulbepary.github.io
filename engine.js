// The physics engine (Rapier, Apache-2.0). Its very first step makes the browser translate most of it, and that would stop the page for up to a second on a phone. So a second thread takes that step
// first: the browser keeps what it has translated, for the page as well. Where there is no second thread the page does it all by itself.
const FROM = 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs', ready = async () => { const M = await import(FROM), R = M.World ? M : M.default; await R.init(); return R; };
export const engine = async () => { let w; await new Promise((go) => { try { w = new Worker(import.meta.url, { type: 'module' }); w.onmessage = w.onerror = go; } catch { go(); } }); try { return await ready(); } finally { w?.terminate(); /* not sooner: with the thread goes what it has translated */ } };
if (typeof document === 'undefined') ready().then((R) => {
  const world = new R.World({ x: 0, y: -9.81, z: 0 }), events = new R.EventQueue(true), { cuboid, ball, convexHull } = R.ColliderDesc; world.timestep = 1e-4; world.createCollider(cuboid(3, 0.1, 3), world.createRigidBody(R.RigidBodyDesc.fixed()));
  for (const [i, c] of [cuboid(0.1, 0.1, 0.1), ball(0.1), convexHull(new Float32Array([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0, 0, 0.1, 0.1, 0.1, 0.1]))].entries()) world.createCollider(c, world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(i * 0.5, 0.15, 0)));
  for (let i = 0; i < 3; i++) world.step(events);
}).catch(() => {}).then(() => postMessage(1));
