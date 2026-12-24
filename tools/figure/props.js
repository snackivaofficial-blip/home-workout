import { THREE, props, v } from './engine.js';
const M = (c, r = .5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const steel = M('#c9ccd2', .28, .85), rubber = M('#26262b', .7), red = M('#c20a10', .5), pad = M('#3a3a42', .62), frame = M('#8b8d95', .4, .6), wood = M('#8a7f78', .8), band = M('#e2141b', .45), wall = M('#55555d', .9);
const put = (g, m, far) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.far = far; props.add(o); return o; };
export const clear = () => { for (const c of [...props.children]) { props.remove(c); c.geometry.dispose(); } };
export const rod = (a, b, r = .012, m = steel, far) => { a = v(a); b = v(b); const d = b.clone().sub(a), o = put(new THREE.CylinderGeometry(r, r, d.length(), 20), m, far); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); return o; };
export const box = (c, s, m = pad, rx = 0) => { const o = put(new THREE.BoxGeometry(...s), m); o.position.set(...c); o.rotation.x = rx * Math.PI / 180; return o; };
const disc = (c, ax, r, w, m) => rod(v(c).addScaledVector(ax, -w / 2), v(c).addScaledVector(ax, w / 2), r, m);
export const barbell = (c, L = 1.5, R = .17) => { c = v(c); const x = v(1, 0, 0); rod([c.x - L / 2, c.y, c.z], [c.x + L / 2, c.y, c.z], .014); for (const s of [-1, 1]) { disc([c.x + s * (L / 2 - .12), c.y, c.z], x, R, .045, rubber); disc([c.x + s * (L / 2 - .12), c.y, c.z], x, R * .42, .05, red); disc([c.x + s * (L / 2 - .075), c.y, c.z], x, R * .72, .035, red); } };
export const dumbbell = (c, a = [1, 0, 0], k = 1) => { const ax = v(a).normalize(); c = v(c); rod(c.clone().addScaledVector(ax, -.1), c.clone().addScaledVector(ax, .1), .015); for (const s of [-1, 1]) { disc(c.clone().addScaledVector(ax, s * .088 * k), ax, .058 * k, .055, rubber); disc(c.clone().addScaledVector(ax, s * .118 * k), ax, .046 * k, .02, red); } };
/** flat bench lying along z (or x) */
export const bench = (z0, z1, x = 0, top = .44, along = 'z', w = .3) => { const L = z1 - z0, m = (z0 + z1) / 2, P = (a, b, c) => along === 'z' ? [a, b, c] : [c, b, a]; box(P(x, top - .035, m), along === 'z' ? [w, .07, L] : [L, .07, w]); for (const z of [z0 + .14, z1 - .14]) { rod(P(x, .03, z), P(x, top - .07, z), .025, frame); rod(P(x - .2, .025, z), P(x + .2, .025, z), .022, frame); } rod(P(x, .1, z0 + .14), P(x, .1, z1 - .14), .02, frame); };
/** seat plus a back rest leaning back by `lean` degrees from upright */
export const seat = (lean, z = 0, top = .44) => { box([0, top - .035, z + .06], [.3, .07, .36]); const t = lean * Math.PI / 180, L = .72, o = box([0, top + .03 + Math.cos(t) * L / 2, z - .135 - Math.sin(t) * L / 2], [.28, L, .06], pad, -lean); rod([0, .03, z + .12], [0, top - .07, z + .12], .025, frame); rod([0, .03, z - .3 - Math.sin(t) * .3], [0, top + .03 + Math.cos(t) * .3, z - .16 - Math.sin(t) * .32], .022, frame); rod([0, .03, z + .12], [0, .03, z - .3 - Math.sin(t) * .3], .022, frame); rod([-.2, .025, z + .12], [.2, .025, z + .12], .022, frame); rod([-.2, .025, z - .3 - Math.sin(t) * .3], [.2, .025, z - .3 - Math.sin(t) * .3], .022, frame); return o; };
export const strap = (a, b, far) => rod(a, b, .008, band, far);
export const handle = (c, ax = [1, 0, 0]) => { const a = v(ax).normalize(); c = v(c); rod(c.clone().addScaledVector(a, -.06), c.clone().addScaledVector(a, .06), .016, rubber); };
export const wallAt = z => box([0, 1, z + .03], [1.1, 2, .05], wall);
export const mat = (z0, z1, w = .62) => box([0, -.006, (z0 + z1) / 2], [w, .012, z1 - z0], M('#5b1216', .9));
export { steel, rubber, red, pad, frame, wood, disc };
export const v3 = (a,b,c) => v(a,b,c);
/** ab wheel: two tyres side by side with foam handles, axle along x */
export const abWheel = (y, z) => { const x = v(1, 0, 0); for (const s of [-1, 1]) { disc([s * .022, y, z], x, y, .036, rubber); disc([s * .022, y, z], x, y * .74, .042, frame); rod([s * .045, y, z], [s * .19, y, z], .0165, rubber); for (const g of [.085, .15]) disc([s * g, y, z], x, .0178, .012, red); } };
/** pull-up bar with foam grips and curved side arms, hung overhead or lying on the floor; `at` maps the bar's own (across, along, up) to the scene */
const gripBar = at => {
  const r = (a, b, t, m) => rod(at(...a), at(...b), t, m);
  r([-.5, 0, 0], [.5, 0, 0], .015, frame); r([-.3, .4, 0], [.3, .4, 0], .02, rubber);
  for (const s of [-1, 1]) {
    r([s * .34, 0, 0], [s * .5, 0, 0], .019, rubber); r([s * .08, 0, 0], [s * .22, 0, 0], .019, rubber);
    const arc = t => [s * (.25 + .05 * Math.sin(t * Math.PI)), t * .4, .13 * Math.sin(t * Math.PI)];
    for (let i = 0; i < 12; i++) r(arc(i / 12), arc((i + 1) / 12), i > 1 && i < 10 ? .02 : .015, i > 1 && i < 10 ? rubber : frame);
  }
};
export const overheadBar = y => { gripBar((x, a, u) => [x, y + a * .55, a * .8 + u * .3]); };
export const floorBar = z => gripBar((x, a, u) => [x, .022 + u, z + .2 - a]);
/** skipping rope from the left handle, over or under the body by `rise`, to the right handle */
export const skippingRope = ([x, y, z], rise, reach) => {
  const n = 40, at = i => { const t = i / n * Math.PI, c = Math.cos(t), s = Math.sin(t) ** .7; return [Math.sign(c) * Math.abs(c) ** .7 * (x + .07), y + rise * s, z + (reach - z) * s]; };
  for (let i = 0; i < n; i++) rod(at(i), at(i + 1), .007, band);
  for (const s of [-1, 1]) rod([s * (x - .06), y, z], [s * (x + .07), y, z], .015, rubber);
};
