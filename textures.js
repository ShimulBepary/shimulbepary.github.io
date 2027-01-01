// Materials painted by the graphics card when the page opens: oak boards, walnut, wall paint, linen, wool, used plastic, brushed metal. No picture files.
import * as THREE from 'three';
const common = `
varying vec2 v; uniform int looks_, five_; /* as numbers from outside: a loop with a fixed end gets written out in full by the graphics driver, and one pattern took a second of a first visit */ uniform vec2 metres;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n(vec2 p, vec2 e) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(mod(i, e)), h(mod(i + vec2(1, 0), e)), f.x), mix(h(mod(i + vec2(0, 1), e)), h(mod(i + 1., e)), f.x), f.y); }
float fbm(vec2 p, vec2 e) { float s = 0., a = .5; for (int i = 0; i < five_; i++) { s += a * n(p, e); p *= 2.; e *= 2.; a *= .5; } return s / .97; }
`;
const KINDS = {
  // fourteen boards, each one different; c colour, t height in millimetres, r roughness
  oak: `void surf(vec2 u, out vec3 c, out float t, out float r) {
    float x = u.x * 14., b = floor(x), fx = fract(x), y = u.y * 2. + h(vec2(b, 3.)), j = mod(floor(y), 2.), fy = fract(y), id = h(vec2(b, j + 7.)), k = id * 61.; vec2 wide = vec2(1e4, 1.);
    float warp = fbm(vec2(fx * 1.6 + k, u.y * 5.), wide * vec2(1, 5)), arch = abs(fx - .5 + (n(vec2(k, u.y * 3.), wide * vec2(1, 3)) - .5) * .9) * 1.5, ring = .5 + .5 * sin((arch * arch * 9. + warp * 3.4 + id * 6.) * 6.2832), fine = n(vec2(fx * 95. + k, u.y * 26.), wide * vec2(1, 26)), pore = smoothstep(.72, .95, n(vec2(fx * 150. + k, u.y * 60.), wide * vec2(1, 60))) * (.4 + .6 * ring), knot = 0.;
    float gap = smoothstep(.0, .016, min(fx, 1. - fx)) * smoothstep(0., .0016, min(fy, 1. - fy)), bevel = smoothstep(.0, .035, min(fx, 1. - fx));
    c = mix(vec3(.225, .122, .058), vec3(.40, .245, .130), .25 + .55 * warp + .2 * fine) * (.72 + .5 * id) * (1. - .22 * ring) * (1. - .4 * pore); c = mix(c * .16, c, gap); t = gap * .7 + bevel * .5 + fine * .05 - pore * .07; r = .40 + .16 * fine + .10 * ring + .35 * (1. - gap); }`,
  walnut: `void surf(vec2 u, out vec3 c, out float t, out float r) {
    float warp = fbm(u * vec2(3., 6.), vec2(3, 6)), ring = .5 + .5 * sin((u.y * 9. + warp * 2.6) * 6.2832), fine = n(u * vec2(26., 340.), vec2(26, 340)), pore = smoothstep(.7, .95, n(u * vec2(60., 480.), vec2(60, 480))), cloud = fbm(u * vec2(2., 4.) + 9., vec2(2, 4));
    c = mix(vec3(.060, .030, .017), vec3(.215, .118, .066), .2 + .45 * cloud + .3 * ring * fine + .12 * fine) * (1. - .45 * pore); t = fine * .04 - pore * .06; r = .42 + .14 * fine + .12 * pore; }`,
  plaster: `void surf(vec2 u, out vec3 c, out float t, out float r) { float a = fbm(u * 60., vec2(60)), b = fbm(u * 7., vec2(7)), d = n(u * 330., vec2(330)); c = vec3(.94 + .06 * b + .03 * (a - .5)); t = a * .55 + d * .10 + b * .5; r = .86 + .1 * a; }`,
  linen: `void surf(vec2 u, out vec3 c, out float t, out float r) {
    vec2 g = u * 64., w = vec2(n(vec2(floor(g.y), g.x * .5), vec2(64, 32)), n(vec2(floor(g.x) + 200., g.y * .5), vec2(264, 32))); float a = abs(sin(g.y * 3.1416)) * (.6 + .5 * w.x), b = abs(sin(g.x * 3.1416)) * (.6 + .5 * w.y), over = step(.5, fract((floor(g.x) + floor(g.y)) * .5)); t = mix(max(a, b * .7), max(b, a * .7), over) * .16; c = vec3(.72 + .3 * t / .16 * .8) * (.94 + .12 * mix(w.x, w.y, over)); r = 1.; }`,
  // moulded plastic that hands have touched: a fine pebble, a few hair scratches, places where fingers left it shinier
  flat: `float hair(vec2 u, float a, float k) { vec2 q = mat2(1., a, -a, 1.) * u; float y = q.y * k, id = floor(y); return smoothstep(.05, .0, abs(fract(y) - .5 + .1 * sin(q.x * 9. + id))) * step(.86, h(vec2(mod(id, k), a * 5.))) * smoothstep(.45, .8, n(vec2(q.x * 5. + id * 3.7, id), vec2(1e4))); }
    void surf(vec2 u, out vec3 c, out float t, out float r) { float p = n(u * 230., vec2(230)), q = n(u * 120. + 5., vec2(120)), touch = smoothstep(.50, .72, fbm(u * 5., vec2(5))), scratch = max(hair(u, 0., 22.), hair(u.yx, 0., 17.)); c = vec3(.93 + .07 * q + .10 * scratch); t = (p * .6 + q * .4) * .045 - scratch * .02; r = .84 - .30 * touch + .16 * p; }`,
  metal: `void surf(vec2 u, out vec3 c, out float t, out float r) { float a = n(u * vec2(9., 420.), vec2(9, 420)), b = n(u * vec2(4., 160.) + 3., vec2(4, 160)), dust = smoothstep(.45, .8, fbm(u * 6., vec2(6))); c = vec3(.90 + .10 * a); t = (a * .6 + b * .4) * .02; r = .80 + .22 * a + .16 * dust; }`,
  wool: `void surf(vec2 u, out vec3 c, out float t, out float r) { vec2 g = u * vec2(12., 24.); float s = abs(fract(g.x) - .5), y = fract(g.y + s * 1.4 - .35), rope = sin(y * 3.1416) * smoothstep(.5, .3, s) * smoothstep(.0, .12, s), f = n(u * 400., vec2(400)); t = rope * 2.2 + f * .25; c = vec3(.5 + .5 * rope) * (.85 + .3 * f); r = 1.; }`,
};
/** list: name, size in pixels, metres covered by one repeat. Their programs are built side by side first: asking for one that is not ready would stop every picture on the page, also the opening. */
export async function Surfaces(renderer, small, list, breathe) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), plane = new THREE.PlaneGeometry(2, 2), aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const all = list.map(([kind, size, metres]) => {
    if (small) size /= 2; const quad = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms: { looks_: { value: 1 }, five_: { value: 5 }, metres: { value: new THREE.Vector2(...metres) } }, depthTest: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: common + KINDS[kind] + `
      void main() { vec3 c, q; float t, r, a, b, s, z; vec2 e = vec2(1. / ${size.toFixed(1)}, 0.);
        for (int i = 0; i < looks_; i++) { surf(i == 0 ? v : fract(v + (i == 1 ? e : e.yx)), q, z, s); if (i == 0) { c = q; t = z; r = s; } else if (i == 1) a = z; else b = z; }
        if (looks_ == 1) { gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), 1.); return; }
        vec3 k = normalize(vec3((t - a) * .001 / (e.x * metres.x), (t - b) * .001 / (e.x * metres.y), 1.)); gl_FragColor = vec4(k * .5 + .5, r); }` })); quad.frustumCulled = false; scene.add(quad); return { kind, size, metres, quad }; });
  const first = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); renderer.setRenderTarget(first); await renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); first.dispose(); const made = {};
  for (const { kind, size, metres, quad } of all) { await breathe(); const m = quad.material, out = []; for (const o of all) o.quad.visible = o.quad === quad;
    for (const p of [0, 1]) { const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso }); m.uniforms.looks_.value = p ? 3 : 1; renderer.setRenderTarget(rt); renderer.render(scene, cam); rt.texture.repeat.set(1 / metres[0], 1 / metres[1]); out.push(rt.texture); }
    renderer.setRenderTarget(null); m.dispose(); made[kind] = { map: out[0], normalMap: out[1] };
  }
  return made;
}
