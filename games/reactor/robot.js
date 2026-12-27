// Unit 47, the maintenance robot. Rolls to the pump, sprays, turns valves, hits bolts, and shows feelings
// with its eye shutters. Made from the light stand-in model; the rigged robot.glb can replace this file's insides later.
import * as THREE from 'three';

const { lerp, damp, clamp } = THREE.MathUtils;
const SCALE = 0.62;

export function createRobot(src, mats, bake, { STEP, BACK }) {
  const group = new THREE.Group(); group.scale.setScalar(SCALE); group.position.set(-STEP / 2, 0, 1.0);
  const lean = new THREE.Group(); lean.position.y = 0.39; group.add(lean);
  const inner = new THREE.Group(); inner.position.y = -0.39; lean.add(inner);
  const part = (n) => { const o = src.getObjectByName(n), g = bake(o, mats); const h = new THREE.Group(); h.position.copy(o.position); h.add(g); inner.add(h); return h; };
  const body = part('body'), head = part('head'), eye = part('eye'), arm = part('arm'), nozzle = part('nozzle');
  eye.position.set(0, 0, 0); head.add(eye);

  // Rubber ball with a tread, so you can see it roll
  const tex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2b2829'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#121011'; x.lineWidth = 5; for (let i = -1; i < 17; i++) { x.beginPath(); for (let y = 0; y <= 128; y += 8) x.lineTo(i * 16 + Math.sin(y / 128 * Math.PI) * 26, y); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.39, 28, 18), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 })); ball.position.y = 0.39; group.add(ball);

  // Two metal shutters over the lens: its eyelids
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xa87b3f, metalness: 1, roughness: 0.36, side: THREE.DoubleSide });
  const lidGeo = (a) => new THREE.SphereGeometry(0.295, 24, 8, 0, Math.PI * 2, a, Math.PI / 2);
  const lidT = new THREE.Mesh(lidGeo(0), lidMat), lidB = new THREE.Mesh(lidGeo(Math.PI / 2), lidMat);
  for (const l of [lidT, lidB]) { l.position.set(0, 0.3, 0.27); head.add(l); }
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); spark.position.set(-0.05, 0.37, 0.49); head.add(spark);
  const irisGlow = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 8, 32), new THREE.MeshBasicMaterial({ color: 0x5fe6ff, toneMapped: false })); irisGlow.position.set(0, 0.3, 0.45); head.add(irisGlow);

  // The hose: a soft tube that is re-bent every frame
  const SEG = 22, RAD = 8, hg = new THREE.BufferGeometry(), hp = new Float32Array((SEG + 1) * RAD * 3), hn = new Float32Array(hp.length), idx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * RAD + j, b = i * RAD + (j + 1) % RAD; idx.push(a, a + RAD, b, b, a + RAD, b + RAD); }
  hg.setIndex(idx); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('normal', new THREE.BufferAttribute(hn, 3));
  const hose = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x2c2524, roughness: 0.55, metalness: 0.2 })); hose.frustumCulled = false; inner.add(hose);
  const P = [0, 1, 2, 3].map(() => new THREE.Vector3()), p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0.3).normalize(), dir = new THREE.Vector3();
  function bend() {
    dir.set(0, 0, 1).applyQuaternion(nozzle.quaternion);
    P[0].set(-0.62, 1.21, 0); P[1].set(-1.05, 1.2, 0.02); P[3].copy(nozzle.position); P[2].copy(P[3]).addScaledVector(dir, -0.42);
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, k = 1 - t;
      p.set(0, 0, 0).addScaledVector(P[0], k * k * k).addScaledVector(P[1], 3 * k * k * t).addScaledVector(P[2], 3 * k * t * t).addScaledVector(P[3], t * t * t);
      d.set(0, 0, 0).addScaledVector(P[0], -k * k).addScaledVector(P[1], k * k - 2 * k * t).addScaledVector(P[2], 2 * k * t - t * t).addScaledVector(P[3], t * t).normalize();
      s.crossVectors(d, up).normalize(); u.crossVectors(s, d);
      const r = i % 2 ? 0.058 : 0.075;
      for (let j = 0; j < RAD; j++) { const a = j / RAD * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), o = (i * RAD + j) * 3; for (let e = 0; e < 3; e++) { const n = s.getComponent(e) * c + u.getComponent(e) * q; hn[o + e] = n; hp[o + e] = p.getComponent(e) + n * r; } }
    }
    hg.attributes.position.needsUpdate = hg.attributes.normal.needsUpdate = true;
  }

  const FRONT = 1.0, SIDE = 0.32;
  let job = null, tool = null, mood = null, moodT = 0, moodLen = 1, knockT = 0, yaw = 0.5, blink = 2, open = 0.8, openB = 0.8, home = 0;
  const pos = group.position, vel = new THREE.Vector2(), want = new THREE.Vector3(), rest = new THREE.Vector3(-1.07, 0.76, 0.27), aim = new THREE.Vector3(-1.07, 0.76, 0.27);
  const qRest = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.35, -0.72, 0.5).normalize()), qAim = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const tipV = new THREE.Vector3();

  function work(pump, t) { job = pump; tool = t; }
  function feel(m, len) { mood = m; moodT = 0; moodLen = len; }
  function tip() { group.updateWorldMatrix(true, true); return nozzle.localToWorld(tipV.set(0, 0, 0.28)).clone(); }

  function update(t, dt, { worst, danger, work: w }) {
    // Where to stand: beside the pump, in the lane between the columns
    let lookAt = null;
    if (job) {
      const side = job.base.x < -0.1 ? 1 : job.base.x > 0.1 ? -1 : pos.x < 0 ? -1 : 1;
      want.set(job.base.x + side * STEP / 2, 0, job.base.z + SIDE); lookAt = job.base; home = want.x;
    } else { want.set(clamp(home || -STEP / 2, -STEP / 2, STEP / 2), 0, FRONT); if (worst && danger > 25) lookAt = worst; }
    const ox = pos.x, oz = pos.z, near = Math.abs(want.x - pos.x) < 0.25, fast = job ? 13 : 5;
    pos.x = damp(pos.x, want.x, fast, dt);
    if (near || Math.abs(want.z - pos.z) < 0.4) pos.z = damp(pos.z, want.z, fast * 0.8, dt);
    vel.set((pos.x - ox) / Math.max(dt, 0.001), (pos.z - oz) / Math.max(dt, 0.001));
    const speed = vel.length(), busy = !!job && speed < 1.6;

    let ty = 0.45; if (lookAt) ty = Math.atan2(lookAt.x - pos.x, lookAt.z - pos.z);
    if (job) ty = job.base.x > pos.x ? 1.2 : -1.2; // side-on, so the player still sees its face
    if (!job) ty = clamp(ty, -1.1, 1.1) * (lookAt ? 0.45 : 1); // when free it half faces the player
    if (mood === 'cheer') ty += Math.sin(moodT / moodLen * Math.PI) * 0.5;
    yaw += Math.atan2(Math.sin(ty - yaw), Math.cos(ty - yaw)) * Math.min(1, dt * 10); group.rotation.y = yaw;

    // Ball rolls the way it moves; the body leans into it and keeps its balance
    ball.rotation.x += vel.y * dt / (0.39 * SCALE); ball.rotation.z -= vel.x * dt / (0.39 * SCALE); ball.rotation.y = -yaw;
    const c = Math.cos(yaw), n = Math.sin(yaw), f = vel.x * n + vel.y * c, r = vel.x * c - vel.y * n;
    const nervous = danger > 70 && !job;
    let lx = clamp(f * 0.05, -0.35, 0.35) + Math.sin(t * 1.7) * 0.018, lz = clamp(-r * 0.05, -0.35, 0.35) + Math.sin(t * 1.3) * 0.022, hop = 0;
    let hx = Math.sin(t * 0.8) * 0.05, hy = Math.sin(t * 0.55) * 0.22, hz = Math.sin(t * 0.7) * 0.06, wo = 0.8, wb = 0.8, ax = Math.sin(t * 1.5) * 0.06, az = 0;
    aim.copy(rest); q2.copy(qRest);
    if (nervous) { hy = Math.sin(t * 9) * 0.5; wo = wb = 1.05; lz += Math.sin(t * 18) * 0.03; aim.y += Math.abs(Math.sin(t * 9)) * 0.2; ax = Math.sin(t * 14) * 0.35; }
    if (job) {
      hy = -Math.sign(yaw) * 0.32; hx = 0.05; wo = 0.68; wb = 0.75;
      const target = tmp.set(job.base.x, 0.85, job.base.z);
      if (tool === 'cool') {
        aim.set(-0.42, 1.2, 0.86); group.updateWorldMatrix(true, true); inner.worldToLocal(target); target.y += 0.75; dir.copy(target).sub(aim).normalize(); qAim.setFromUnitVectors(Z, dir); q2.copy(qAim);
        if (w?.holding && busy) { lx -= 0.07 + Math.sin(t * 40) * 0.012; aim.z -= 0.05 + Math.sin(t * 47) * 0.02; wo = 0.5; wb = 0.55; } else wo = 0.8;
      }
      if (tool === 'vent') { const k = (w?.progress || 0) * 9; ax = -1.75 + Math.sin(k) * 0.22; az = Math.cos(k) * 0.22; lx += 0.12; hx = -0.12; wo = 0.7; }
      if (tool === 'fix') { ax = -0.75 - 0.75 * Math.sin(Math.min(1, knockT) * Math.PI); lx += 0.16; hx = 0.22; }
    } else if (lookAt) hy = clamp(Math.atan2(lookAt.x - pos.x, lookAt.z - pos.z + 0.01) * 0.5, -0.9, 0.9);
    knockT = Math.max(0, knockT - dt * 5);
    if (mood) {
      moodT += dt; const k = moodT / moodLen;
      if (mood === 'cheer') { hop = Math.abs(Math.sin(k * Math.PI * 2)) * 0.22; hx = -0.25; hz = Math.sin(k * 14) * 0.2; wo = wb = 1.05; ax = -2.4; aim.y += 0.35; }
      if (mood === 'sad') { const e = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2); hx = 0.42 * e; wo = lerp(1.1, 0.28, Math.min(1, k * 3)); wb = 0.75; lx += 0.08; ax = 0.25; if (k < 0.15) hop = 0.12; }
      if (k >= 1) mood = null;
    }
    blink -= dt; if (blink < 0) { wo = wb = 0.02; if (blink < -0.11) blink = 1.6 + Math.random() * 3; }

    const e = Math.min(1, dt * 14);
    lean.rotation.x += (lx - lean.rotation.x) * e; lean.rotation.z += (lz - lean.rotation.z) * e; group.position.y = hop * SCALE;
    head.rotation.set(head.rotation.x + (hx - head.rotation.x) * e, head.rotation.y + (hy - head.rotation.y) * e, head.rotation.z + (hz - head.rotation.z) * e);
    arm.rotation.x += (ax - arm.rotation.x) * Math.min(1, dt * 22); arm.rotation.z += (az - arm.rotation.z) * e;
    open += (wo - open) * Math.min(1, dt * 26); openB += (wb - openB) * Math.min(1, dt * 26);
    lidT.rotation.x = -open * 1.2; lidB.rotation.x = openB * 1.2;
    nozzle.position.lerp(aim, e); nozzle.quaternion.slerp(q2, e);
    bend();
  }
  const tmp = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  bend();
  return { group, work, feel, tip, update, knock: () => (knockT = 1), ready: () => vel.length() < 3 };
}
