import * as THREE from '/three/build/three.module.js';
export { THREE };
const v = (a, b, c) => a?.isVector3 ? a.clone() : Array.isArray(a) ? new THREE.Vector3(...a) : new THREE.Vector3(a, b, c), D = Math.PI / 180;
const get = async (f, T) => new T(await (await fetch(f)).arrayBuffer());
const rig = await (await fetch('rig.json')).json();
const load = async n => ({ pos: await get(n + '.pos', Float32Array), quad: await get(n + '.quad', Uint32Array), bi: await get(n + '.bi', Uint8Array), bw: await get(n + '.bw', Float32Array) });
const body = await load('body'), eyes = await load('eyes');
const B = rig.bones, order = rig.order, H = {}; for (const b of order) H[b] = v(B[b].head);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const band = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
const tris = q => { const o = new Uint32Array(q.length / 4 * 6); for (let i = 0, j = 0; i < q.length; i += 4) { o.set([q[i], q[i + 1], q[i + 2], q[i], q[i + 2], q[i + 3]], j); j += 6; } return o; };

// ---------- mesh, muscle regions (measured on the figure at rest) ----------
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(body.pos.slice(), 3)); geo.setIndex(new THREE.BufferAttribute(tris(body.quad), 1)); geo.computeVertexNormals();
const N0 = geo.attributes.normal.array.slice(), nv = body.pos.length / 3;
geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
export const MUS = ['neck', 'traps', 'shoulders', 'chest', 'back', 'lowback', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'glutes', 'quads', 'hams', 'inner', 'calves'];
const mask = Object.fromEntries(MUS.map(m => [m, new Float32Array(nv)])), cloth = new Float32Array(nv), hair = new Float32Array(nv), lips = new Float32Array(nv), brow = new Float32Array(nv);
{
  const seg = (P, a, b) => { const d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const q = P.clone().sub(a), t = q.dot(d); return { t: t / L, r: q.addScaledVector(d, -t) }; };
  const S = H['upperarm01.L'], E = H['lowerarm01.L'], Wr = H['wrist.L'], Hp = H['upperleg01.L'], K = H['lowerleg01.L'], An = H['foot.L'];
  const ud = E.clone().sub(S).normalize(), flex = v(0, 0, 1).addScaledVector(ud, -ud.z).normalize();
  const P = v(0, 0, 0), grp = order.map(b => /upperarm|shoulder01|clavicle/.test(b) ? 1 : /lowerarm/.test(b) ? 2 : /wrist|finger|metacarpal/.test(b) ? 3 : /upperleg/.test(b) ? 4 : /lowerleg/.test(b) ? 5 : /foot|toe/.test(b) ? 6 : /^head|eye|jaw|oris|oculi|levator|temporal|tongue|risorius|special|orbic/.test(b) ? 7 : /neck/.test(b) ? 8 : 0);
  for (let i = 0; i < nv; i++) {
    const X = body.pos[i * 3], y = body.pos[i * 3 + 1], z = body.pos[i * 3 + 2], x = Math.abs(X), nz = N0[i * 3 + 2], nx = N0[i * 3 + 0] * Math.sign(X || 1);
    const g = new Float32Array(9); for (let k = 0; k < 6; k++) g[grp[body.bi[i * 6 + k]]] += body.bw[i * 6 + k];
    P.set(x, y, z);
    const torso = g[0] + g[1] + g[8] + g[4] * .7, limbArm = g[1], thigh = g[4];
    const ua = seg(P, S, E), fa = seg(P, E, Wr), th = seg(P, Hp, K), sh = seg(P, K, An);
    const fl = ua.r.clone().normalize().dot(flex);
    const set = (m, w) => mask[m][i] = Math.max(0, Math.min(1, w));
    const armOut = ss(.17, .215, x);
    set('biceps', (limbArm + g[2]) * band(.26, .42, .9, 1.02, ua.t) * ss(.02, .4, fl) * armOut);
    set('triceps', (limbArm + g[2]) * band(.16, .34, .86, 1, ua.t) * ss(.05, .4, -fl) * armOut);
    set('forearms', (g[2] + g[1] * .6 + g[3] * .3) * band(.0, .12, .62, .82, fa.t) * (ua.t > .85 ? 1 : 0));
    const dd = Math.hypot((x - .222) / .085, (y - .548) / .098, (z - .012) / .105);
    set('shoulders', (g[1] + g[0]) * (1 - ss(.82, 1.12, dd)) * ss(.135, .175, x) * (1 - ss(.36, .5, ua.t)));
    const cy = .455 + .25 * Math.max(0, x - .06), ce = Math.hypot((x - .092) / .1, (y - cy) / (y > cy ? .098 : .082));
    set('chest', torso * ss(.0, .3, nz) * ss(.02, .05, z) * (1 - ss(.86, 1.06, ce)) * ss(.004, .014, x));
    set('abs', torso * ss(.1, .4, nz) * (1 - ss(.066, .088, x)) * band(.165, .185, .345, .37, y + x * .2));
    set('obliques', torso * ss(.074, .1, x) * band(.13, .165, .32, .365, y) * ss(-.045, .0, z) * (1 - ss(.0, .1, g[1])));
    set('back', torso * (1 - ss(.0, .25, nz)) * (1 - ss(.02, .06, z)) * band(.21 + Math.max(0, .09 - x) * .6, .27 + Math.max(0, .09 - x) * .6, .44, .5, y) * ss(.012, .03, x) * (1 - ss(.19, .23, x)));
    const tr = .175 - Math.max(0, .575 - y) * .62;
    set('traps', torso * (1 - ss(.1, .4, nz)) * band(.33, .4, .66, .7, y) * (1 - ss(tr - .03, tr, x)) * (1 - ss(.03, .06, z)));
    set('lowback', torso * (1 - ss(-.2, .2, nz)) * (1 - ss(-.0, .03, z)) * band(.13, .17, .3, .36, y) * (1 - ss(.06, .09, x)) * ss(.002, .012, x));
    set('glutes', (g[0] + g[4]) * (1 - ss(-.15, .25, nz)) * band(-.045, .0, .14, .185, y) * ss(.004, .02, x) * (1 - ss(-.02, .02, z)));
    const rr = th.r.clone().normalize();
    set('quads', thigh * band(.1, .24, .86, .97, th.t) * ss(-.05, .35, rr.z + rr.x * .35));
    set('hams', (thigh + g[5] * .5) * band(.2, .32, .9, 1.02, th.t) * ss(.1, .45, -rr.z));
    set('inner', thigh * band(.04, .14, .62, .8, th.t) * ss(.25, .65, -rr.x) * ss(-.75, -.4, rr.z) * (1 - ss(.55, .85, rr.z)));
    const cr = sh.r.clone().normalize();
    set('calves', (g[5] + g[4] * .4) * band(.02, .12, .5, .66, sh.t) * ss(-.3, .2, -cr.z + Math.abs(cr.x) * .25));
    set('neck', (g[8] + g[0] * .6 + g[7] * .4) * band(.615, .65, .72, .75, y) * ss(.012, .03, x) * (1 - ss(.075, .1, x)) * ss(-.05, .0, z));
    cloth[i] = (g[0] + g[4]) * (1 - ss(.176, .182, y + z * .08)) * (1 - ss(.436, .45, th.t)) * (y < .19 ? 1 : 0);
    hair[i] = g[7] * ss(.846, .858, y + Math.min(.02, Math.max(0, -z + .03)) * 3.6 - Math.max(0, z - .1) * .25);
    if (z > .1 && y < .8) lips[i] = g[7] * (1 - ss(.7, 1.1, Math.hypot(x / .024, (y - .752) / .009)));
    brow[i] = z > .1 ? band(.0, .008, .048, .056, x) * (1 - ss(.0035, .0065, Math.abs(y - .8265 - .12 * Math.min(x, .035) + Math.max(0, x - .035) * .4))) : 0;
  }
}
const C = (h) => new THREE.Color(h);
const SK = { m: C('#b98261'), f: C('#c08a68') }, SHORT = C('#33343a'), RED = C('#e00d12'), PINK = C('#c9564a'), HAIR = C('#1c1512');
export function paint(m = [], a = []) {
  const c = geo.attributes.color.array, q = C(0), s = SK.m;
  for (let i = 0; i < nv; i++) {
    q.copy(s).lerp(C2.lip, lips[i] * .5).lerp(HAIR, Math.min(1, hair[i] * .95 + brow[i] * .75)).lerp(SHORT, cloth[i]);
    let A = 0, M = 0; for (const k of a) A = Math.max(A, mask[k][i]); for (const k of m) M = Math.max(M, mask[k][i]);
    q.lerp(PINK, A * .72 * (1 - M)).lerp(RED, M * .93);
    c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b;
  }
  geo.attributes.color.needsUpdate = true;
}
const C2 = { lip: C('#8d4a3d') };

// ---------- posing ----------
const basis = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(), z = x.clone().cross(y); return new THREE.Matrix4().makeBasis(x, y, z); };
const frameRot = (a0, b0, a1, b1) => new THREE.Quaternion().setFromRotationMatrix(basis(a1, b1).multiply(basis(a0, b0).transpose()));
const eul = ([p = 0, y = 0, r = 0] = []) => new THREE.Quaternion().setFromEuler(new THREE.Euler(p * D, y * D, r * D, 'YXZ'));
const slerp = (a, b, t) => a.clone().slerp(b, t);
const mir = a => a && [-a[0], a[1], a[2]];
const rest = {};
for (const s of ['L', 'R']) {
  const u = H['upperarm01.' + s], e = H['lowerarm01.' + s], w = H['wrist.' + s], h = H['upperleg01.' + s], k = H['lowerleg01.' + s], f = H['foot.' + s];
  const f0 = H[`finger3-1.${s}`].clone().sub(w).normalize(), t0 = H[`finger2-1.${s}`].clone().sub(H[`finger5-1.${s}`]).normalize();
  let n0 = f0.clone().cross(t0).normalize(); const tip = v(B[`finger3-3.${s}`].tail).sub(H[`finger3-1.${s}`]).normalize(); if (n0.dot(tip) < 0) n0.negate();
  const ud = e.clone().sub(u), fd = w.clone().sub(e), td = k.clone().sub(h), sd = f.clone().sub(k);
  const toe = H[`toe2-1.${s}`] || H[`toe1-1.${s}`]; const td0 = toe.clone().sub(f); td0.y = 0;
  rest[s] = { ud, fd, la: ud.length(), lf: fd.length(), ax: ud.clone().cross(fd).normalize(), f0, t0, n0, td, sd, lt: td.length(), ls: sd.length(), kx: td.clone().cross(v(0, 0, -1)).normalize(), toe0: td0.normalize() };
}
function limb(a, target, l1, l2, pole) {
  const d = target.clone().sub(a); let L = d.length(); const max = l1 + l2 - .0015; if (L > max) L = max; if (L < Math.abs(l1 - l2) + .01) L = Math.abs(l1 - l2) + .01; d.normalize();
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  const j = a.clone().addScaledVector(d, l1 * c).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - c * c)));
  return { j, end: a.clone().addScaledVector(d, L), p, d, miss: target.distanceTo(a.clone().addScaledVector(d, L)) };
}
export const report = [];
export function pose(o) {
  const R = {}, T = {}; // rotation and world head position of each bone
  const root = eul(o.hips), chest = eul(o.chest || o.hips), head = eul(o.head || o.chest || o.hips);
  const place = b => { const p = B[b].parent; T[b] = p ? T[p].clone().add(H[b].clone().sub(H[p]).applyQuaternion(R[p])) : v(o.p); };
  const main = {}; ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'].forEach((b, i) => main[b] = slerp(root, chest, [.1, .35, .65, .9, 1][i]));
  ['neck01', 'neck02', 'neck03', 'head'].forEach((b, i) => main[b] = slerp(chest, head, [.25, .5, .75, 1][i])); main.root = root;
  // hip centre is given by the user as the midpoint between the hip joints
  const hipMid = H['upperleg01.L'].clone().setX(0), off = hipMid.clone().sub(H.root).applyQuaternion(root);
  const out = {};
  const run = clav => {
    for (const b of order) {
      if (b === 'root') { T[b] = v(o.p).sub(off); R[b] = root; continue; }
      place(b); R[b] = main[b] || (clav && clav[b]) || R[B[b].parent];
    }
  };
  run();
  const cl = q => T.spine01.clone().add(v(q).sub(H.spine01).applyQuaternion(chest)), cd = q => v(q).applyQuaternion(chest).toArray();
  out.at = q => cl(q).toArray();
  const loc = A => { if (!A || !A.local) return A; const n = { ...A }; for (const k of ['g', 'w']) if (A[k]) n[k] = cl(A[k]).toArray(); for (const k of ['thumb', 'pole', 'f']) if (A[k]) n[k] = cd(A[k]); return n; };
  const arms = { L: o.L || o.arms, R: o.R || (o.arms && { ...o.arms, g: mir(o.arms.g), w: mir(o.arms.w), thumb: mir(o.arms.thumb), pole: mir(o.arms.pole), f: mir(o.arms.f) }) };
  const legs = { L: o.LL || o.legs, R: o.RL || (o.legs && { ...o.legs, a: mir(o.legs.a), toe: mir(o.legs.toe), pole: mir(o.legs.pole), up: mir(o.legs.up) }) };
  for (const s of ['L', 'R']) {
    const q = rest[s], A = loc(arms[s]); if (!A) continue; const sg = s === 'L' ? 1 : -1;
    let clavR = R['clavicle.' + s], res, hq, el;
    for (let it = 0; it < 6; it++) {
      // shoulder joint with the current collar bone
      const c = T['clavicle.' + s], sh = 'shoulder01.' + s, up = 'upperarm01.' + s;
      const ps = c.clone().add(H[sh].clone().sub(H['clavicle.' + s]).applyQuaternion(clavR)), pu = ps.clone().add(H[up].clone().sub(H[sh]).applyQuaternion(clavR));
      const pole = v(A.pole || [sg, -1, -.3]); let W = A.w ? v(A.w) : v(A.g);
      if (A.g) { // move from the grip to the wrist
        const fd = el ? (A.f ? v(A.f) : v(A.g).sub(el)) : v(A.g).sub(pu); fd.normalize();
        const t = v(A.thumb || [0, 0, 1]).normalize(); if (!A.f) fd.addScaledVector(t, -fd.dot(t)).normalize(); else t.addScaledVector(fd, -t.dot(fd)).normalize();
        const n = fd.clone().cross(t).multiplyScalar(Math.sign(q.f0.clone().cross(q.t0).dot(q.n0)));
        hq = frameRot(q.f0, q.t0, fd, t); const k = A.open ? [.075, .012] : [.088, .032]; W = v(A.g).addScaledVector(fd, -k[0]).addScaledVector(n, -k[1]);
      }
      res = limb(pu, W, q.la, q.lf, pole); el = res.j; res.pu = pu;
      const ud = res.j.clone().sub(pu).normalize(), e = Math.asin(Math.max(-1, Math.min(1, ud.clone().applyQuaternion(chest.clone().invert()).y)));
      const fw = ud.clone().applyQuaternion(chest.clone().invert()).z;
      const lift = (A.shrug ?? 0) + Math.max(0, e / D + 25) * .27, prot = Math.max(-12, Math.min(16, fw * 14));
      clavR = chest.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -sg * prot * D, sg * lift * D)));
    }
    if (res.miss > .012) report.push(`${s} hand short by ${(res.miss * 100).toFixed(1)}cm`);
    const ud = res.j.clone().sub(res.pu), fd = res.end.clone().sub(res.j), ax = ud.clone().cross(fd); if (ax.lengthSq() < 1e-5) ax.copy(ud.clone().cross(res.p).negate()); ax.normalize();
    const uq = frameRot(q.ud, q.ax, ud, ax), fq = frameRot(q.fd, q.ax, fd, ax); hq = hq || fq;
    const swing = new THREE.Quaternion().setFromUnitVectors(q.ud.clone().applyQuaternion(clavR).normalize(), ud.clone().normalize()).multiply(clavR);
    const c = { ['clavicle.' + s]: clavR, ['shoulder01.' + s]: clavR, ['upperarm01.' + s]: slerp(swing, uq, .55), ['upperarm02.' + s]: uq, ['lowerarm01.' + s]: fq, ['wrist.' + s]: hq };
    const hs = new THREE.Quaternion().setFromUnitVectors(fd.clone().normalize(), q.fd.clone().normalize().applyQuaternion(hq)).invert().multiply(hq); // hand twist only
    c['lowerarm02.' + s] = slerp(fq, hs, .55);
    // fingers
    const curl = A.open ? [4, 6, 4] : A.curl || [58, 78, 42], hinge = q.f0.clone().cross(q.n0).normalize();
    for (let f = 2; f <= 5; f++) { let acc = 0; for (let k = 1; k <= 3; k++) { acc += curl[k - 1]; c[`finger${f}-${k}.${s}`] = hq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(hinge, acc * D)); } }
    if (!A.open) { const th = q.f0.clone(); [1, 2, 3].forEach(k => c[`finger1-${k}.${s}`] = hq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(hinge, [18, 42, 70][k - 1] * D)).multiply(new THREE.Quaternion().setFromAxisAngle(th, sg * [8, 14, 18][k - 1] * D))); }
    Object.assign(main, c);
    out[s] = { elbow: res.j.toArray(), wrist: res.end.toArray(), shoulder: res.pu.toArray() };
  }
  for (const s of ['L', 'R']) {
    const q = rest[s], G = legs[s]; if (!G) continue;
    const h = T['upperleg01.' + s], r = limb(h, v(G.a), q.lt, q.ls, v(G.pole || [0, 0, 1]));
    if (r.miss > .012) report.push(`${s} foot short by ${(r.miss * 100).toFixed(1)}cm`);
    const td = r.j.clone().sub(h), sd = r.end.clone().sub(r.j), ax = td.clone().cross(sd); if (ax.lengthSq() < 1e-5) ax.copy(td.clone().cross(r.p).negate()); ax.normalize();
    const tq = frameRot(q.td, q.kx, td, ax), sq = frameRot(q.sd, q.kx, sd, ax);
    const up = v(G.up || [0, 1, 0]), toe = v(G.toe || [0, 0, 1]), fq = frameRot(v(0, 1, 0), q.toe0, up, toe);
    const sw = new THREE.Quaternion().setFromUnitVectors(q.td.clone().applyQuaternion(root).normalize(), td.clone().normalize()).multiply(root);
    Object.assign(main, { ['upperleg01.' + s]: slerp(sw, tq, .6), ['upperleg02.' + s]: tq, ['lowerleg01.' + s]: sq, ['lowerleg02.' + s]: sq, ['foot.' + s]: fq });
    if (G.toes) for (const b of order) if (new RegExp(`^toe\\d-1\\.${s}$`).test(b)) main[b] = fq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), -G.toes * D));
    out[s + 'L'] = { knee: r.j.toArray(), ankle: r.end.toArray(), hip: h.toArray() };
  }
  run();
  // skin
  const M = order.map(b => { const m = new THREE.Matrix4().makeRotationFromQuaternion(R[b]); m.setPosition(T[b].clone().sub(H[b].clone().applyQuaternion(R[b]))); return m.elements; });
  const skin = (src, dst) => { const { pos, bi, bw } = src; for (let i = 0, n = pos.length / 3; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 6; k++) { const w = bw[i * 6 + k]; if (!w) continue; const m = M[bi[i * 6 + k]]; X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); } dst[i * 3] = X; dst[i * 3 + 1] = Y; dst[i * 3 + 2] = Z; } };
  skin(body, geo.attributes.position.array); geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  const n = geo.attributes.normal.array, p = geo.attributes.position.array; for (let i = 0; i < nv; i++) if (cloth[i] > .5) { p[i * 3] += n[i * 3] * .007; p[i * 3 + 1] += n[i * 3 + 1] * .007; p[i * 3 + 2] += n[i * 3 + 2] * .007; }
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  skin(eyes, eg.attributes.position.array); eg.attributes.position.needsUpdate = true; eg.computeVertexNormals();
  let lo = 9; for (let i = 0; i < nv; i++) lo = Math.min(lo, p[i * 3 + 1]);
  out.low = lo; return out;
}
// ---------- scene ----------
export const scene = new THREE.Scene(), W = 720;
export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, W); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.setClearColor(0, 0);
document.body.append(renderer.domElement);
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56, metalness: 0 });
const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(eyes.pos.slice(), 3)); eg.setIndex(new THREE.BufferAttribute(tris(eyes.quad), 1));
{ const c = new Float32Array(eyes.pos.length), n = eyes.pos.length / 3; let zm = -9; for (let i = 0; i < n; i++) zm = Math.max(zm, eyes.pos[i * 3 + 2]); for (let i = 0; i < n; i++) { const k = eyes.pos[i * 3 + 2] > zm - .003 ? .03 : .8; c.set([k, k, k], i * 3); } eg.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
const em = new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25 })); em.frustumCulled = false; scene.add(em);
scene.add(new THREE.HemisphereLight('#ffffff', '#5a4a48', 1.15));
const key = new THREE.DirectionalLight('#fff4ea', 3.1), fill = new THREE.DirectionalLight('#dfe8ff', .9), rim = new THREE.DirectionalLight('#ffffff', 2.6), rim2 = new THREE.DirectionalLight('#ff6a5c', 1.3);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .012; Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .1, far: 9 });
for (const l of [key, fill, rim, rim2]) scene.add(l, l.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: .55 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(18, 1, .1, 50);
export const props = new THREE.Group(); scene.add(props);
/** az 0 = camera in front of the figure, 90 = camera at its left side. */
export function shoot({ az = 30, el = 8, at = [0, .85, 0], h = 2 }) {
  const t = v(at), r = h / 2 / Math.tan(9 * D), dir = (a, e) => v(Math.sin(a * D) * Math.cos(e * D), Math.sin(e * D), Math.cos(a * D) * Math.cos(e * D));
  cam.position.copy(t).addScaledVector(dir(az, el), r); cam.lookAt(t); cam.updateProjectionMatrix();
  const L = (l, a, e) => { l.position.copy(t).addScaledVector(dir(a, e), 4); l.target.position.copy(t); }; L(key, az - 38, 48); L(fill, az + 50, 12); L(rim, az + 155, 40); L(rim2, az - 140, 15);
  renderer.render(scene, cam);
}
// automatic framing: both halves of a movement share one camera
export function extents(az, el, extra = []) {
  const R = v(Math.cos(az * D), 0, -Math.sin(az * D)), F = v(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D)), U = F.clone().cross(R), o = [9, -9, 9, -9, 9, -9], q = v(0, 0, 0);
  const add = () => { [R, U, F].forEach((a, i) => { const d = q.dot(a); o[i * 2] = Math.min(o[i * 2], d); o[i * 2 + 1] = Math.max(o[i * 2 + 1], d); }); };
  const p = geo.attributes.position.array; for (let i = 0; i < p.length; i += 21) { q.set(p[i], p[i + 1], p[i + 2]); add(); }
  props.updateMatrixWorld(true); props.traverse(m => { if (!m.isMesh || m.userData.far) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); add(); } });
  return { o, R, U, F };
}
export { v };
