/* The player's own hands on the edge of what is being climbed (v14). walk.js decides where the body goes; this is only the picture:
   both hands come up from below, hold on to the edge while the body rises past it, and let go. They live in the hands' scene; a box
   nobody sees stands there in place of the thing being climbed, so the fingers disappear behind its edge. */
window.CLIMB = (() => {
const T = window.THREE, V3 = T.Vector3, Qn = T.Quaternion, M4 = T.Matrix4, ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const HOLD = [[30, 30, 20, 22], [6, 30, 34, 18], [1, 27, 35, 19], [-4, 29, 35, 19], [-10, 34, 36, 20]], WAY = [[24, 6, 16, 16], [7, 10, 16, 8], [1, 8, 16, 8], [-5, 10, 17, 9], [-12, 14, 18, 10]]; // fingers on the edge, and on the way to it
function view(cam) {
  const root = new T.Group(), V = { root, arms: {}, key: '' }; cam.add(root); root.visible = false;
  const thing = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ colorWrite: false })); thing.renderOrder = -5; thing.matrixAutoUpdate = false; thing.frustumCulled = false; root.add(thing);
  const m = new M4(), n = new M4(), p = new V3(), q = new Qn(), p0 = new V3(), q0 = new Qn(), l = new V3(), d = new V3(), u = new V3(), f = HANDS.blank(), turn = new Qn(), lens = new V3();
  const face = (l, d, o) => { l.normalize(); d.addScaledVector(l, -d.dot(l)).normalize(); return o.setFromRotationMatrix(n.makeBasis(l, d, u.crossVectors(l, d))); }; // thumb side along l, fingers along d
  V.set = agent => { const ok = HANDS.ready(agent) && window.PEOPLE && PEOPLE.ready(agent), key = agent + ok; if (key === V.key) return; V.key = key; for (const s in V.arms) { root.remove(V.arms[s].root); HANDS.free(V.arms[s].root); } V.arms = {}; if (ok) for (const s of 'RL') { const A = V.arms[s] = HANDS.make(agent, s); root.add(A.root); } };
  /* c: the climb of walk.js, or null; eye: the camera of the world */
  V.step = (c, eye) => {
    root.visible = !!(c && c.hang && V.arms.R); if (!root.visible) return; const k = c.t / c.T, s = Math.tan(cam.fov * Math.PI / 360) / Math.tan(eye.fov * Math.PI / 360); eye.updateMatrixWorld(); m.makeScale(s, s, 1).multiply(eye.matrixWorldInverse); lens.set(s, s, 1);
    const b = c.b; n.makeScale(b.hx * 2, b.top - (b.y0 || 0), b.hz * 2).setPosition(b.x, (b.top + (b.y0 || 0)) / 2 - .012, b.z); thing.matrix.multiplyMatrices(m, n); thing.visible = eye.position.y < c.y + .12; turn.copy(eye.quaternion).invert();
    for (const h of 'RL') { const A = V.arms[h], g = A.R.m, a = h === 'L' ? 0 : .06, on = ss(a, a + .20, k) * (1 - ss(.74 + a, .92 + a, k)), fx = -c.nx, fz = -c.nz, rx = -fz, rz = fx; // f: into the thing, r: to the right of that
      // once the edge has left the picture the hands still push at its lower rim
      p.set(c.ex + c.nx * .060 + rx * .23 * g, c.y + .015, c.ez + c.nz * .060 + rz * .23 * g).applyMatrix4(m); { const z = Math.max(.34, -p.z), low = -.36 * z; if (p.y < low) { const u = low - p.y; p.y = low - .10 * z * (1 - Math.exp(-u * 4)) - .10 * u * k; p.z = -Math.max(.40, Math.min(.56, z)); } }
      d.set(fx * .90 - rx * g * .42, .24, fz * .90 - rz * g * .42).normalize(); u.set(fx * .30, -.95, fz * .30); l.crossVectors(d, u).multiplyScalar(g); l.applyQuaternion(turn); d.applyQuaternion(turn); face(l, d, q); // fingers forward and a little towards each other, palms down
      const out = k > .6; p0.set(g * (out ? .26 : .19), out ? -.52 : -.40, out ? -.26 : -.30); l.set(-g, .25, 0); d.set(-g * .1, out ? -.2 : .75, -1); face(l, d, q0);
      p0.lerp(p, on); q0.slerp(q, on); A.put(p0, q0); A.fingers(HANDS.mixPose(WAY, HOLD, on, f)); }
  };
  V.parts = () => [root]; V.show = on => { if (on) { V.was = root.visible; root.visible = !!V.arms.R; } else root.visible = V.was; };
  return V;
}
return { view };
})();
