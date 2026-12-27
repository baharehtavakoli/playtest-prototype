// The engine room: a painted room behind, real 3D pumps and robot in front.
// Everything is placed in "plate pixels" (the 851×1847 room picture), so the 3D always lines up with it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createParticles } from './particles.js?v=1';
import { createRobot } from './robot.js?v=1';

const PW = 851, PH = 1847;
const SCENE_BOTTOM = 1112; // plate pixels that must stay above the controls
const PITCH = THREE.MathUtils.degToRad(19), FOCAL = 2817;
const STEP = 1.95, BACK = -8.2; // distance between pumps, and of the back row
export const PUMP_POS = [[-STEP, 0], [0, 0], [STEP, 0], [-STEP, BACK], [0, BACK], [STEP, BACK]];
const SIZE = [1.1, 1.1, 1.1, 1.18, 1.18, 1.18];

const C = { calm: 0x25c7b4, warm: 0xffc02e, hot: 0xff3b1f, off: 0x2b3a44, murk: 0x5b4a2e };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

// Light that only adds colour: keeps the see-through canvas see-through
const glowMat = (map, color) => new THREE.MeshBasicMaterial({
  map, color, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
});

function radial(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Many small materials become two: painted parts and metal parts (colours live in the vertices)
export function bake(root, mats, skip = () => false) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), lists = { paint: [], metal: [] };
  root.traverse((o) => {
    if (!o.isMesh || skip(o)) return;
    const g = new THREE.BufferGeometry(), src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    g.setAttribute('position', src.attributes.position.clone());
    g.setAttribute('normal', src.attributes.normal.clone());
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), k = o.material.color.clone();
    if (k.b > k.r * 2 && k.g > 0.05) { k.multiplyScalar(o.material.name === 'Petrol' ? 2.3 : 1.7); k.r *= 0.3; } // the teal enamel is very dark in the model files
    for (let i = 0; i < n; i++) k.toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    lists[o.material.metalness > 0.5 ? 'metal' : 'paint'].push(g);
  });
  const out = new THREE.Group();
  for (const k in lists) if (lists[k].length) out.add(new THREE.Mesh(mergeGeometries(lists[k]), mats[k]));
  return out;
}

const LIQUID = {
  vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV;
    void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 tint; uniform float t, boil, level, glow; varying vec3 vP; varying vec3 vN; varying vec3 vV;
    float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
    float bub(vec2 uv,float s){ vec2 g=uv*s, id=floor(g); float r=h(id); if(r>boil) return 0.; vec2 f=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.5; float d=length(f), R=.12+.2*h(id+1.); return smoothstep(R,R-.08,d)*(.35+.65*smoothstep(R-.17,R-.03,d)); }
    void main(){
      float y=vP.y/.69*level, a=atan(vP.x,vP.z);
      float rim=pow(1.-abs(dot(vN,vV)),2.);
      vec3 c=tint*(.3+.62*vP.y/.69)+tint*tint*.3+tint*rim*.3;
      if(vP.y>.68){ float r=length(vP.xz); c=tint*1.1+.05+.12*sin(r*38.-t*(3.+boil*9.))*boil; }
      else { float sp=.12+boil*.75; c+=(tint*.7+.25)*(bub(vec2(a*2.2,y*2.6-t*sp),2.6)+.6*bub(vec2(a*2.2+4.,y*2.6-t*sp*1.6),4.5)); }
      gl_FragColor=vec4(c*glow,1.);
      #include <colorspace_fragment>
    }`,
};

export async function createWorld(container, reserved) {
  const base = new URL('./assets/', import.meta.url).href;
  container.innerHTML = `<div class="room-blur"></div><div class="room"><div class="glass"><img class="cat" src="${base}cat.webp" alt=""></div></div>`;
  const room = container.querySelector('.room'), cat = container.querySelector('.cat');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  let ratio = Math.min(devicePixelRatio || 1, 1.6);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'label-layer';
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(PH / 2 / FOCAL)), PW / PH, 1, 80);
  camera.position.set(0, 6.98, 17.46);
  camera.rotation.x = -PITCH;

  // Warm lamps left and right, blue window light from behind: the same light as in the picture
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x10161f);
  const card = (color, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  card(0xffb46a, 7, 3, 5, -6, 3, 3); card(0xffa45a, 5, 2.4, 5, 6, 2.5, 2.5); card(0x4f9dff, 5, 9, 2.2, 0, 4, -7); card(0xffe9cf, 2.6, 5, 2, 0, 7, 4); card(0x35507a, 1.2, 12, 12, 0, -6, 0);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  scene.environmentIntensity = 1.35;
  const key = new THREE.DirectionalLight(0xffd2a0, 3.1); key.position.set(-4, 7, 10);
  const rim = new THREE.DirectionalLight(0x6fb0ff, 1.7); rim.position.set(3, 5, -8);
  scene.add(key, rim, new THREE.HemisphereLight(0x9db8d8, 0x4a3626, 1.5));
  const flash = new THREE.PointLight(0xffa04a, 0, 14, 1.6); scene.add(flash);

  const [pumpFile, robotFile] = await Promise.all(['pump.glb?v=1', 'robot.glb?v=1'].map((f) => new GLTFLoader().loadAsync(base + f)));

  const mats = {
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.33, metalness: 1 }),
  };
  const SHADOW = radial([[0, 'rgba(0,0,0,.85)'], [0.5, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
  const GLOW = radial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
  const flat = (mat, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; return m; };
  const shadowMat = new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false, toneMapped: false });

  // ── Pumps ──────────────────────────────────────────────────
  const src = pumpFile.scene, node = (n) => src.getObjectByName(n);
  const partOf = (o, names) => { for (; o; o = o.parent) if (names.includes(o.name)) return true; return false; };
  const LOOSE = ['lid', 'valve', 'lamp', 'glass', 'liquid'];
  const bodyPart = bake(src, mats, (o) => partOf(o, LOOSE));
  const lidPart = bake(node('lid'), mats), valvePart = bake(node('valve'), mats);
  const geo = (n) => { let g; node(n).traverse((o) => { if (o.isMesh) g = o.geometry; }); return g; };
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6f2, transparent: true, opacity: 0.17, roughness: 0.06, metalness: 0, envMapIntensity: 1.8, depthWrite: false });
  const elbow = new THREE.TorusGeometry(0.17, 0.095, 10, 12, Math.PI / 2);
  const flange = new THREE.CylinderGeometry(0.17, 0.19, 0.05, 20);
  const tube = new THREE.CylinderGeometry(0.075, 0.075, 1, 14), collar = new THREE.CylinderGeometry(0.115, 0.115, 0.09, 16);
  const steel = new THREE.MeshStandardMaterial({ color: 0xa9a6a2, metalness: 1, roughness: 0.34 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89048, metalness: 1, roughness: 0.32 });

  const pumps = PUMP_POS.map(([x, z], i) => {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(SIZE[i]);
    const body = bodyPart.clone();
    const glass = new THREE.Mesh(geo('glass'), glassMat); glass.position.copy(node('glass').position); glass.renderOrder = 3;
    const liquidMat = new THREE.ShaderMaterial({ ...LIQUID, uniforms: { tint: { value: new THREE.Color(C.calm) }, t: { value: 0 }, boil: { value: 0.15 }, level: { value: 0.6 }, glow: { value: 1 } } });
    const liquid = new THREE.Mesh(geo('liquid'), liquidMat); liquid.position.copy(node('liquid').position);
    const top = new THREE.Group(); top.position.copy(node('lid').position);
    const valve = valvePart.clone(); valve.position.copy(node('valve').position).sub(top.position);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0xffffff });
    const lamp = new THREE.Mesh(geo('lamp'), lampMat); lamp.position.copy(node('lamp').position).sub(top.position);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ ...{ map: GLOW, transparent: true, depthWrite: false, toneMapped: false }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    halo.position.copy(lamp.position).y += 0.08; halo.scale.setScalar(0.9);
    top.add(lidPart.clone(), valve, lamp, halo);
    const pipe = new THREE.Mesh(elbow, steel); pipe.rotation.y = -Math.PI / 2; pipe.position.set(0, 0.03, 0.72);
    const foot = new THREE.Mesh(flange, brass); foot.position.set(0, 0.03, 0.89);
    group.add(body, glass, liquid, top, pipe, foot);

    const shade = flat(shadowMat, 2.1, 1.9); shade.position.set(x, 0.004, z + 0.05); shade.renderOrder = -3;
    const pool = flat(glowMat(GLOW, C.calm), 2.4, 4.6); pool.position.set(x, 0.008, z + 1.5); pool.renderOrder = -2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.93, 48), new THREE.MeshBasicMaterial({ color: 0xffe2ae, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.012, z); ring.visible = false; ring.renderOrder = -1;
    scene.add(group, shade, pool, ring);

    const badgeEl = document.createElement('div'); badgeEl.className = 'badge';
    const badge = new CSS2DObject(badgeEl); badge.position.set(x, 1.6 * SIZE[i] + 0.16, z); badge.center.set(0.5, 1); badge.visible = false; scene.add(badge);
    return { group, glass, liquid, u: liquidMat.uniforms, top, topY: top.position.y, valve, lampMat, halo, pool, ring, badge, badgeEl, base: v3(x, 0, z), k: SIZE[i], jolt: 0, bounce: 0, wake: 0, level: 0.6, out: false };
  });
  // Pipes between neighbours, at lid height
  [0, 1, 3, 4].forEach((i) => {
    const a = pumps[i], y = 1.2 * a.k, z = a.base.z - 0.32;
    const p = new THREE.Mesh(tube, steel); p.rotation.z = Math.PI / 2; p.scale.y = STEP - 0.9; p.position.set(a.base.x + STEP / 2, y, z); scene.add(p);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(collar, brass); c.rotation.z = Math.PI / 2; c.position.set(a.base.x + STEP / 2 + s * (STEP / 2 - 0.62), y, z); scene.add(c); }
  });

  const robot = createRobot(robotFile.scene, mats, bake, { STEP, BACK });
  const robotShade = flat(shadowMat, 1.25, 1.05); robotShade.renderOrder = -3;
  scene.add(robot.group, robotShade);

  const signEl = document.createElement('div');
  const sign = new CSS2DObject(signEl); sign.position.set(0, 2.25, BACK); scene.add(sign);
  function setHallB(on) { signEl.className = `hall-sign ${on ? 'on' : ''}`; signEl.textContent = on ? 'BACK ROW ONLINE' : 'BACK ROW OFFLINE'; }
  setHallB(false);

  const particles = createParticles(scene, 520);
  const flying = [];
  let shake = 0;

  // ── Fit any screen ─────────────────────────────────────────
  let S = 1, OX = 0;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    S = Math.min(w / PW, Math.max(0.2, (h - reserved()) / SCENE_BOTTOM));
    OX = (w - PW * S) / 2;
    renderer.setSize(w, h); labels.setSize(w, h);
    camera.setViewOffset(PW * S, PH * S, -OX, 0, w, h);
    room.style.cssText = `left:${OX}px;width:${PW * S}px;height:${PH * S}px`;
    container.style.setProperty('--s', S);
    container.classList.toggle('wide', OX > 2);
    particles.setScale(FOCAL * S * ratio);
  }
  new ResizeObserver(resize).observe(container);
  resize();

  // ── Tapping a pump ─────────────────────────────────────────
  const tmpV = v3(0, 0, 0);
  function toScreen(p) { tmpV.copy(p).project(camera); return [(tmpV.x * 0.5 + 0.5) * container.clientWidth, (-tmpV.y * 0.5 + 0.5) * container.clientHeight]; }
  function pick(cx, cy) {
    const r = container.getBoundingClientRect(); let best = null, bd = 1;
    pumps.forEach((p, i) => { const [x, y] = toScreen(v3(p.base.x, 0.9 * p.k, p.base.z)); const d = Math.hypot((cx - r.left - x) / (120 * S), (cy - r.top - y) / (170 * S)); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  const at = (i, x, y, z) => v3(pumps[i].base.x + x, y * pumps[i].k, pumps[i].base.z + z);
  const puff = (o) => particles.emit({ kind: 0, ...o });

  // ── What the player does ───────────────────────────────────
  function spray(i) {
    const from = robot.tip(), to = at(i, rnd(-0.2, 0.2), rnd(0.6, 1.05), 0.42), T = 0.36, g = 9;
    for (let k = 0; k < 5; k++) {
      const vel = to.clone().sub(from).divideScalar(T); vel.y += 0.5 * g * T;
      vel.x += rnd(-0.25, 0.25); vel.y += rnd(-0.25, 0.25);
      const lead = (k / 5) * 0.017, pos = from.clone().addScaledVector(vel, lead);
      particles.emit({ kind: 1, pos, vel, color: k % 2 ? 0x9fe0ff : 0xe9fbff, size: rnd(0.035, 0.075), life: T, gravity: g, opacity: 0.95, hold: true });
    }
    if (Math.random() < 0.7) puff({ pos: to, vel: v3(rnd(-0.4, 0.4), rnd(0.8, 1.6), 0.3), color: 0xf4fbff, size: 0.16, life: 0.7, grow: 2, opacity: 0.35 });
    if (Math.random() < 0.8) particles.emit({ kind: 1, pos: to, vel: v3(rnd(-1.6, 1.6), rnd(0.6, 2.2), rnd(0.3, 1.4)), color: 0xc8efff, size: 0.035, life: 0.4, gravity: 9, opacity: 0.9 });
  }
  function vent(i) {
    for (let k = 0; k < 26; k++) { const s = k % 2 ? 1 : -1; puff({ pos: at(i, s * 0.45, 1.2, 0.1), vel: v3(s * rnd(1.4, 3), rnd(0.8, 2.4), rnd(-0.3, 0.6)), color: 0xf6f8fb, size: 0.13, life: rnd(0.5, 1), grow: 2.6, opacity: 0.6 }); }
  }
  function hit(i) {
    pumps[i].jolt = 1; robot.knock();
    for (let k = 0; k < 14; k++) particles.emit({ kind: 2, pos: at(i, rnd(-0.3, 0.3), 0.24, 0.62), vel: v3(rnd(-2, 2), rnd(0.8, 3), rnd(0.2, 1.6)), color: 0xffd48a, size: rnd(0.025, 0.05), life: 0.4, gravity: 9, opacity: 1 });
  }
  function explode(i) {
    const p = pumps[i], w = p.top.getWorldPosition(v3(0, 0, 0));
    p.out = true; p.group.remove(p.top); scene.add(p.top); p.top.position.copy(w); p.top.scale.setScalar(p.k); p.glass.visible = p.liquid.visible = false; p.halo.visible = false;
    flying.push({ obj: p.top, vel: v3(rnd(-1.2, 1.2), 7.5, rnd(-0.4, 0.8)), spin: v3(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6)), life: 2.2 });
    for (let k = 0; k < 34; k++) puff({ pos: at(i, rnd(-0.3, 0.3), rnd(0.5, 1.4), rnd(-0.3, 0.3)), vel: v3(rnd(-2, 2), rnd(0.8, 3.6), rnd(-1, 1.4)), color: k % 3 ? 0x5a5550 : 0x8d8076, size: rnd(0.25, 0.45), life: rnd(0.8, 1.6), grow: 1.8, opacity: 0.7 });
    for (let k = 0; k < 16; k++) particles.emit({ kind: 2, pos: at(i, 0, 0.9, 0.2), vel: v3(rnd(-1.4, 1.4), rnd(-0.4, 2), rnd(0, 1)), color: k % 2 ? 0xff8a2a : 0xffd36a, size: rnd(0.3, 0.6), life: rnd(0.25, 0.5), grow: 1, opacity: 0.9 });
    for (let k = 0; k < 26; k++) particles.emit({ kind: 1, pos: at(i, 0, 1, 0), vel: v3(rnd(-3.5, 3.5), rnd(2, 6.5), rnd(-1, 3.5)), color: k % 2 ? 0xffa12e : 0xcdeef5, size: rnd(0.03, 0.07), life: 1.1, gravity: 12, opacity: 0.95 });
    flash.position.copy(at(i, 0, 1.4, 1.2)); flash.intensity = 70; shake = 1;
    robot.feel('sad', 1.6); catMood = 'shock'; catT = 0;
  }
  function restore(i) {
    const p = pumps[i];
    for (const f of flying) if (f.obj === p.top) f.life = 0;
    scene.remove(p.top); p.group.add(p.top); p.top.position.set(0, p.topY, 0); p.top.rotation.set(0, 0, 0); p.top.scale.setScalar(1); p.top.visible = true;
    p.glass.visible = p.liquid.visible = p.halo.visible = true; p.out = false; p.level = 0.05; p.wake = 1;
  }
  function powerOn(i) {
    pumps[i].wake = 1; pumps[i].level = 0.05;
    for (let k = 0; k < 14; k++) particles.emit({ kind: 2, pos: at(i, rnd(-0.6, 0.6), rnd(0.2, 1.5), 0.5), vel: v3(0, rnd(0.6, 1.8), 0), color: 0x6ff0dc, size: 0.06, life: 0.9, opacity: 1 });
  }
  function celebrate(i) {
    pumps[i].bounce = 1; robot.feel('cheer', 0.9);
    for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2; particles.emit({ kind: 2, pos: at(i, 0, 1.5, 0.2), vel: v3(Math.cos(a) * rnd(1, 2.2), rnd(1.4, 3.4), Math.sin(a) * 0.8), color: k % 2 ? 0x59e8c8 : 0xffe9b0, size: 0.06, life: 0.7, gravity: 5, opacity: 1 }); }
  }
  function popup(i, html, kind = 'good') {
    const el = document.createElement('div'); el.className = `pop pop--${kind}`; el.innerHTML = `<span>${html}</span>`;
    const l = new CSS2DObject(el); l.position.set(pumps[i].base.x, 1.75 * pumps[i].k, pumps[i].base.z); l.center.set(0.5, 1); scene.add(l);
    setTimeout(() => { scene.remove(l); el.remove(); }, 1100);
  }
  function select(i, tool = null) { pumps.forEach((p, k) => (p.ring.visible = k === i)); robot.work(i === null ? null : pumps[i], tool); }

  // ── The cat outside ────────────────────────────────────────
  let catMood = 'float', catT = 0;
  function updateCat(t, dt) {
    catT += dt;
    let x = Math.sin(t * 0.23) * 95, y = 6 + Math.sin(t * 0.9) * 5, r = Math.sin(t * 0.6) * 3;
    if (catMood === 'shock') { const k = Math.min(1, catT / 0.12) * (1 - THREE.MathUtils.smoothstep(catT, 1.5, 2.6)); y += k * 92; r += k * 9; if (catT > 2.6) catMood = 'float'; }
    cat.style.transform = `translate(${(x * S).toFixed(1)}px,${(y * S).toFixed(1)}px) rotate(${r.toFixed(2)}deg)`;
  }

  // ── How every pump looks right now ─────────────────────────
  const calm = new THREE.Color(C.calm), warm = new THREE.Color(C.warm), hot = new THREE.Color(C.hot), off = new THREE.Color(C.off), murk = new THREE.Color(C.murk), tmp = new THREE.Color();
  function updatePumps(states, t, dt, work = null) {
    let worst = null, wd = 0;
    states.forEach((s, i) => {
      const p = pumps[i], d = s.danger / 100;
      let level = 0.62, boil = 0.12, glow = 1, lamp = 0.25, pool = 0.28, dx = 0, lift = 0, tilt = 0;
      tmp.copy(calm);
      if (s.online === false) { tmp.copy(off); level = 0.22; boil = 0; glow = 0.6; lamp = 0; pool = 0; }
      else if (s.broken > 0) {
        pool = 0.1; tmp.copy(hot);
        if (Math.random() < dt * 9) puff({ pos: at(i, rnd(-0.25, 0.25), 0.4, rnd(-0.2, 0.2)), vel: v3(rnd(-0.15, 0.15), rnd(0.7, 1.3), 0), color: 0x4a4744, size: 0.2, life: 1.5, grow: 2, opacity: 0.5 });
        if (Math.random() < dt * 5) particles.emit({ kind: 2, pos: at(i, rnd(-0.3, 0.3), 0.4, 0.2), vel: v3(rnd(-0.6, 0.6), rnd(1, 2.2), rnd(0, 0.6)), color: 0xffb04a, size: 0.035, life: 0.5, gravity: 6, opacity: 1 });
      } else if (s.trouble) {
        if (!s.working && s.danger > wd) { wd = s.danger; worst = p; }
        if (d < 0.45) tmp.copy(calm).lerp(warm, Math.min(1, d / 0.18)); else tmp.copy(warm).lerp(hot, (d - 0.45) / 0.45);
        const pulse = Math.sin(t * (6 + 14 * d)); lamp = pulse > 0 ? 2.6 : 0.3; pool = 0.45 + 0.5 * d; glow = 1.05 + 0.25 * d * pulse;
        if (s.trouble === 'heat') { boil = 0.45 + 0.5 * d; if (Math.random() < dt * (5 + 20 * d)) puff({ pos: at(i, rnd(-0.35, 0.35), 1.5, rnd(-0.2, 0.2)), vel: v3(rnd(-0.15, 0.15), rnd(0.8, 1.5), 0), color: 0xf0ece6, size: 0.15, life: 1.1, grow: 2.2, opacity: 0.35 }); }
        if (s.trouble === 'pressure') { level = 0.7 + 0.29 * d; lift = (0.02 + 0.09 * d) * (0.5 + 0.5 * pulse); tilt = 0.06 * d * Math.sin(t * 23); if (Math.random() < dt * (3 + 22 * d)) { const q = Math.random() < 0.5 ? 1 : -1; puff({ pos: at(i, q * 0.5, 1.06, 0.15), vel: v3(q * rnd(1.2, 2.4), rnd(0, 0.6), 0.2), color: 0xffffff, size: 0.08, life: 0.45, grow: 2.6, opacity: 0.55 }); } }
        if (s.trouble === 'clog') { level = 0.62 - 0.32 * d; tmp.lerp(murk, 0.35 * (1 - d)); boil = 0.05; dx = Math.sin(t * 42) * 0.012 * (0.4 + d); if (Math.random() < dt * (4 + 14 * d)) puff({ pos: at(i, rnd(-0.2, 0.2), 1.52, 0), vel: v3(rnd(-0.2, 0.2), rnd(0.7, 1.2), 0), color: 0x2b2622, size: 0.14, life: 1, grow: 2, opacity: 0.6 }); }
        if (d > 0.7 && !s.working) dx += (Math.random() - 0.5) * 0.12 * (d - 0.7) / 0.3;
      }
      if (p.wake > 0) { p.wake = Math.max(0, p.wake - dt * 1.4); glow += p.wake * 0.8; lamp += p.wake * 2; }
      p.level += (level - p.level) * Math.min(1, dt * 5);
      p.u.t.value = t + i * 3; p.u.boil.value = boil; p.u.glow.value = glow; p.u.level.value = p.level;
      p.u.tint.value.lerp(tmp, Math.min(1, dt * 9)); p.liquid.scale.y = Math.max(0.02, p.level);
      p.lampMat.color.copy(lamp ? p.u.tint.value : off); p.lampMat.emissive.copy(p.u.tint.value); p.lampMat.emissiveIntensity = lamp;
      p.halo.material.color.copy(p.u.tint.value); p.halo.material.opacity = Math.min(0.9, lamp * 0.3);
      p.pool.material.color.copy(p.u.tint.value); p.pool.material.opacity = pool * 0.5;
      const turning = work && work.pump === i && work.tool === 'vent' ? work.progress * 9 : 0;
      p.valve.rotation.z += (turning - p.valve.rotation.z) * Math.min(1, dt * 12);
      let sy = 1;
      if (p.bounce > 0) { const k = Math.sin((1 - p.bounce) * Math.PI * 3) * p.bounce; sy = 1 + k * 0.09; lift += Math.max(0, k) * 0.1; p.bounce = Math.max(0, p.bounce - dt * 2.2); }
      if (p.jolt > 0) { dx += Math.sin(p.jolt * 30) * 0.04 * p.jolt; p.jolt = Math.max(0, p.jolt - dt * 5); }
      p.group.position.x = p.base.x + dx; p.group.scale.set(p.k * (2 - sy), p.k * sy, p.k * (2 - sy));
      if (!p.out) { p.top.position.y = p.topY + lift; p.top.rotation.z = tilt; }
    });
    robot.update(t, dt, { worst: worst && worst.base, danger: wd, work });
    robotShade.position.set(robot.group.position.x, 0.006, robot.group.position.z);
    updateCat(t, dt);
  }

  // ── Draw ───────────────────────────────────────────────────
  let slow = 0, frames = 0;
  function render(dt) {
    particles.update(dt);
    for (const f of flying) {
      if (f.life <= 0) continue;
      f.life -= dt; f.vel.y -= 14 * dt; f.obj.position.addScaledVector(f.vel, dt);
      f.obj.rotation.x += f.spin.x * dt; f.obj.rotation.y += f.spin.y * dt; f.obj.rotation.z += f.spin.z * dt;
      if (f.obj.position.y < 0.2 && f.vel.y < 0) { f.vel.y *= -0.35; f.vel.x *= 0.5; f.obj.position.y = 0.2; }
      if (f.life <= 0 && f.obj.parent === scene) f.obj.visible = false;
    }
    for (let i = flying.length - 1; i >= 0; i--) if (flying[i].life <= 0) flying.splice(i, 1);
    flash.intensity *= Math.max(0, 1 - dt * 6);
    shake = Math.max(0, shake - dt * 2.2);
    container.style.transform = shake > 0 ? `translate(${((Math.random() - 0.5) * 14 * shake).toFixed(1)}px,${((Math.random() - 0.5) * 14 * shake).toFixed(1)}px)` : '';
    renderer.render(scene, camera); labels.render(scene, camera);
    // Slow phone: draw fewer pixels rather than fewer frames
    if (frames++ > 40 && ratio > 1) { slow = dt > 0.021 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45) { ratio = Math.max(1, ratio * 0.8); renderer.setPixelRatio(ratio); slow = 0; resize(); } }
  }

  // A wide photo of the pumps for the result card
  const roomImg = new Image(); roomImg.src = base + 'room.webp';
  function snapshot(w = 1200, h = 627) {
    const k = w / PW, top = 655, old = renderer.getSize(new THREE.Vector2());
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    camera.setViewOffset(PW * k, PH * k, 0, top * k, w, h); particles.setScale(FOCAL * k);
    renderer.render(scene, camera);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (roomImg.complete && roomImg.naturalWidth) x.drawImage(roomImg, 0, -top * k, PW * k, PH * k);
    x.drawImage(renderer.domElement, 0, 0, w, h);
    renderer.setPixelRatio(ratio); renderer.setSize(old.x, old.y); resize();
    return c;
  }

  return { renderer, pumps, robot, pick, select, spray, vent, hit, explode, restore, powerOn, setHallB, celebrate, popup, snapshot, updatePumps, render, resize, toScreen };
}
