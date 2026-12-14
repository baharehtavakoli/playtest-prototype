// Mossbound: walk through a bright low-poly forest at golden hour and find glowing mushrooms. Built entirely in code.
import * as THREE from 'three';
import {social} from '../_kit/social.js';
import {sound} from '../_kit/sound.js';
const sfx = sound({root:60, scale:[0,2,4,6,7,9,11], tempo:.8, air:'birds', pad:[0,4,7,11]});
let ready = false;
import {setup, followSun, rng, fbm, mat, PAL, Instancer, plantTree, plantFlower, house, person, animatePerson, nameTag, glowTexture, controls, post, clamp, lerp, smooth, angleDiff} from '../_kit/kit.js';

const R = rng(23);
const {renderer, scene, camera, sun} = setup({fogColor:0xd9ecc4, fogNear:35, fogFar:150, skyTop:0x62bdff, skyBottom:0xffe0b0, sunColor:0xffe2b8, sunDir:[-45,55,35]});
const SUN_OFF = new THREE.Vector3(-45,55,35);
camera.fov = 62; camera.updateProjectionMatrix();

// ---------- terrain ----------
const SIZE = 280, SEG = 120, EDGE = 118;
const pathX = z => Math.sin(z*.021)*22 + Math.sin(z*.057+1)*7;
const POND = {x:40, z:-28, r:15};
const rawH = (x,z) => (fbm(x*.012+3, z*.012-2)-.5)*16 + (fbm(x*.045, z*.045)-.5)*2.6;
const pondBase = rawH(POND.x, POND.z) - 2.2;
function heightAt(x, z){
  let h = rawH(x,z);
  const d = Math.abs(x - pathX(z)); h = lerp(h, h*.45 + rawH(pathX(z), z)*.55, smooth(1-clamp((d-1.5)/7,0,1)));
  const pd = Math.hypot(x-POND.x, z-POND.z); if(pd < POND.r+12) h = lerp(pondBase, h, smooth(clamp((pd-POND.r+5)/15,0,1)));
  const r = Math.hypot(x,z); h += Math.max(0, r-100)*.55;
  return h;
}
const tGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); tGeo.rotateX(-Math.PI/2);
{ const p = tGeo.attributes.position, cols = [], c = new THREE.Color();
  const G1=new THREE.Color(0x86de5a), G2=new THREE.Color(0x52c16a), G3=new THREE.Color(0xc4e36a), DIRT=new THREE.Color(0xe7b77d), SAND=new THREE.Color(0xf2d79a);
  for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i), y=heightAt(x,z); p.setY(i,y);
    const n=fbm(x*.05+9,z*.05), n2=fbm(x*.13,z*.13+4);
    c.copy(G1).lerp(G2, clamp(n*1.6-.4,0,1)); if(n2>.62) c.lerp(G3,.55);
    const d=Math.abs(x-pathX(z)); if(d<3.2) c.lerp(DIRT, smooth(clamp((3.2-d)/1.6,0,1)));
    const pd=Math.hypot(x-POND.x,z-POND.z); if(pd<POND.r+3) c.lerp(SAND, smooth(clamp((POND.r+3-pd)/3,0,1)));
    cols.push(c.r,c.g,c.b); }
  tGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols,3)); tGeo.computeVertexNormals(); }
const ground = new THREE.Mesh(tGeo, mat(0xffffff, {vertexColors:true})); ground.receiveShadow = true; scene.add(ground);

// pond
const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r+3, 48).rotateX(-Math.PI/2), mat(0x3ccfe0, {roughness:.2, metalness:.1, transparent:true, opacity:.85}));
pond.position.set(POND.x, pondBase+1.4, POND.z); pond.receiveShadow = true; scene.add(pond);
for(let k=0;k<9;k++){ const a=R()*6.28, d=3+R()*(POND.r-4); const pad=new THREE.Mesh(new THREE.CylinderGeometry(.9+R()*.5,.9,.06,10,1,false,0,5.6), mat(0x4fbf63));
  pad.position.set(POND.x+Math.cos(a)*d, pond.position.y+.04, POND.z+Math.sin(a)*d); pad.rotation.y=R()*6; scene.add(pad);
  if(k%3===0){ const f=new THREE.Mesh(new THREE.IcosahedronGeometry(.28,0), mat(0xffb8dc,{emissive:0xff7eb6, emissiveIntensity:.25})); f.position.copy(pad.position).y+=.2; scene.add(f); } }

// ---------- forest (instanced) ----------
const I = new Instancer();
const trees = [], grid = new Map(), CELL = 6;
const cellKey = (x,z) => `${Math.floor(x/CELL)},${Math.floor(z/CELL)}`;
const START = {x:pathX(95), z:95};
const clearOf = (x,z,m) => Math.abs(x-pathX(z)) > m && Math.hypot(x-POND.x,z-POND.z) > POND.r+m && Math.hypot(x-START.x,z-START.z) > 9 && Math.hypot(x-CABIN.x,z-CABIN.z) > 7;
const CABIN = {x:pathX(70)+10, z:70};
for(let k=0;k<5200 && trees.length<640;k++){
  const x=(R()-.5)*SIZE*.92, z=(R()-.5)*SIZE*.92; if(!clearOf(x,z,4.2)) continue;
  const dens = fbm(x*.03+1, z*.03+7); if(R() > dens*1.5-.15) continue;
  const near = grid.get(cellKey(x,z)); if(near && near.some(t=>Math.hypot(t.x-x,t.z-z) < 3.2)) continue;
  const n = fbm(x*.02-5, z*.02+2), y = heightAt(x,z)-.05, t = R();
  const type = n>.6 ? 'pine' : t<.09 ? 'blossom' : t<.18 ? 'autumn' : t<.36 ? 'birch' : 'round';
  const s = (type==='pine'?1.4:1.2) + R()*1.1;
  plantTree(I, type, x, y, z, s, R);
  const tr = {x, z, r:.35*s+.35}; trees.push(tr); const key=cellKey(x,z); (grid.get(key) || grid.set(key,[]).get(key)).push(tr);
}
// bushes, rocks, flowers, grass
for(let k=0;k<260;k++){ const x=(R()-.5)*SIZE*.9, z=(R()-.5)*SIZE*.9; if(!clearOf(x,z,2.6)) continue; const y=heightAt(x,z), s=.7+R()*.8;
  I.add('blob', x, y+.35*s, z, s*1.2, s*.85, s*1.1, R(), R()*3, 0, [0x5cc46a,0x8fd14f,0x4fbf63][Math.floor(R()*3)]); }
for(let k=0;k<90;k++){ const x=(R()-.5)*SIZE*.9, z=(R()-.5)*SIZE*.9; if(!clearOf(x,z,2.5)) continue; const s=.4+R()*1.1;
  I.add('rock', x, heightAt(x,z)+.15*s, z, s, s*.7, s*1.1, R(), R()*3, R(), R()<.5?PAL.rock:PAL.rock2);
  if(s>1){ const tr={x,z,r:s*.9}; trees.push(tr); const key=cellKey(x,z); (grid.get(key)||grid.set(key,[]).get(key)).push(tr); } }
for(let k=0;k<1400;k++){ // flowers: denser along the path and around the pond
  let x, z; if(k<700){ z=(R()-.5)*SIZE*.85; const side=R()<.5?-1:1; x=pathX(z)+side*(2.6+R()*5); } else { x=(R()-.5)*SIZE*.9; z=(R()-.5)*SIZE*.9; }
  if(Math.abs(x-pathX(z))<2.4 || Math.hypot(x-POND.x,z-POND.z)<POND.r+1) continue;
  plantFlower(I, x, heightAt(x,z)-.05, z, PAL.flowers[Math.floor(R()*PAL.flowers.length)], R); }
for(let k=0;k<2600;k++){ const x=(R()-.5)*SIZE*.9, z=(R()-.5)*SIZE*.9; if(Math.abs(x-pathX(z))<2.6 || Math.hypot(x-POND.x,z-POND.z)<POND.r+2) continue; const s=.7+R()*.9;
  I.add('tuft', x, heightAt(x,z)-.05, z, s, s*(.8+R()*.6), s, (R()-.5)*.3, R()*3, (R()-.5)*.3, [0x6fd65a,0x4fbf63,0x9be15d][Math.floor(R()*3)]); }
I.build(scene);

// cabin, campfire, fence by the path
const cabin = house(0xff6b6b); cabin.scale.setScalar(2.1); cabin.position.set(CABIN.x, heightAt(CABIN.x,CABIN.z)-.1, CABIN.z); cabin.rotation.y = -Math.PI/2; scene.add(cabin);
trees.push({x:CABIN.x, z:CABIN.z, r:3}); (grid.get(cellKey(CABIN.x,CABIN.z))||grid.set(cellKey(CABIN.x,CABIN.z),[]).get(cellKey(CABIN.x,CABIN.z))).push(trees[trees.length-1]);
const fire = new THREE.Group(); fire.position.set(CABIN.x-4.5, heightAt(CABIN.x-4.5,CABIN.z+3), CABIN.z+3); scene.add(fire);
for(let i=0;i<4;i++){ const l=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1.3,6), mat(PAL.trunk)); l.rotation.set(Math.PI/2.4, i*Math.PI/2, 0); l.position.y=.25; fire.add(l); }
const flame = new THREE.Mesh(new THREE.ConeGeometry(.42,1.1,7), mat(0xffa94d, {emissive:0xff7a00, emissiveIntensity:1.6})); flame.position.y=.75; fire.add(flame);
const fireLight = new THREE.PointLight(0xffa64d, 6, 12, 1.6); fireLight.position.y = 1.4; fire.add(fireLight);

// ---------- glowing mushrooms to find ----------
const capMat = mat(0x8ff6ff, {emissive:0x22d3ff, emissiveIntensity:1.5}), stemMat = mat(0xfff4e0);
const halo = new THREE.SpriteMaterial({map:glowTexture('120,235,255'), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
const caps = [];
for(let k=0;k<200 && caps.length<30;k++){
  const ang=R()*6.28, d=12+R()*100, x=Math.cos(ang)*d, z=Math.sin(ang)*d; if(!clearOf(x,z,2) || Math.hypot(x,z)>EDGE-8) continue;
  if(caps.some(c=>Math.hypot(c.x-x,c.z-z)<12)) continue;
  const g = new THREE.Group(); const y = heightAt(x,z);
  for(let i=0;i<3;i++){ const s=[1,.7,.55][i], ox=[0,.45,-.4][i], oz=[0,.3,.35][i];
    const st=new THREE.Mesh(new THREE.CylinderGeometry(.13*s,.18*s,.6*s,6), stemMat); st.position.set(ox,.3*s,oz);
    const cp=new THREE.Mesh(new THREE.SphereGeometry(.42*s,10,6,0,Math.PI*2,0,Math.PI/2), capMat); cp.position.set(ox,.55*s,oz); g.add(st,cp); }
  const h = new THREE.Sprite(halo); h.scale.setScalar(3.2); h.position.y = .7; g.add(h);
  g.position.set(x,y,z); scene.add(g); caps.push({x,z,g,h,got:false, ph:R()*6, hint:0});
}
// burst particles when one is picked
const burstGeo = new THREE.BufferGeometry(), BN = 40, bPos = new Float32Array(BN*3), bVel = [];
burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos,3));
const burst = new THREE.Points(burstGeo, new THREE.PointsMaterial({map:glowTexture('140,240,255'), size:.7, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}));
burst.visible = false; burst.frustumCulled = false; scene.add(burst); let burstT = 0;

// floating pollen / fireflies near the player
const PN = 260, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN*3), pSeed = [];
for(let k=0;k<PN;k++) pSeed.push({x:(R()-.5)*60, y:.5+R()*6, z:(R()-.5)*60, ph:R()*6});
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos,3));
const pollen = new THREE.Points(pGeo, new THREE.PointsMaterial({map:glowTexture('255,236,150'), size:.45, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}));
pollen.frustumCulled=false; scene.add(pollen);

// butterflies
const flies = [];
for(let k=0;k<16;k++){ const g=new THREE.Group(); const c=[0xff6fae,0xffd43b,0x4dabf7,0xb197fc,0xffffff][k%5];
  const wm = new THREE.MeshStandardMaterial({color:c, side:THREE.DoubleSide, flatShading:true});
  const wL=new THREE.Mesh(new THREE.PlaneGeometry(.32,.26).translate(-.16,0,0), wm), wR=new THREE.Mesh(new THREE.PlaneGeometry(.32,.26).translate(.16,0,0), wm);
  wL.rotation.x = wR.rotation.x = -Math.PI/2; const pL=new THREE.Group(), pR=new THREE.Group(); pL.add(wL); pR.add(wR); g.add(pL,pR);
  const z=(R()-.5)*180; g.position.set(pathX(z)+(R()-.5)*14, 0, z); scene.add(g); flies.push({g,pL,pR,tx:g.position.x,tz:g.position.z,ph:R()*6}); }

// ---------- people ----------
const me = person({shirt:0xff6b6b, pants:0x3b5bdb, hat:0xffd43b, pack:0x2b8a3e}); scene.add(me);
// other players explore on their own: they look for glowcaps, warm up at the fire, sit by the pond, and call you over
const npcs = [['Nova',0x3df5c4,'#3DF5C4'],['Mira',0xffa94d,'#FFA94D'],['Juno',0xb197fc,'#B197FC'],['Rafi',0x4dabf7,'#4DABF7'],['Ava',0xff6fae,'#FF6FAE'],
  ['Sam',0xffd43b,'#FFD43B'],['Lee',0x63e6be,'#63E6BE'],['Pip',0xff922b,'#FF922B']].map(([n,c,css],i)=>{
  const p = person({shirt:c, pants:0x495057, hat:0xffffff, pack:0x845ef7}); const tag = nameTag(n,css); tag.position.y = 2.9; tag.scale.set(2.6,.65,1); p.add(tag); scene.add(p);
  const z = 90 - i*24, x = pathX(z)+(i%2?2:-2); p.position.set(x, heightAt(x,z), z);
  return {p, name:n, css, tx:x, tz:z, kind:'walk', wait:R()*3, sp:1.5+R()*.6, yaw:0, stuck:0, lx:x, lz:z, hop:0}; });
// one friend fishing by the pond
const fisher=person({shirt:0xffd43b, pants:0x343a40, hat:0x4dabf7, pack:0xff6b6b});
{ const f=fisher; const tag=nameTag('Tidebit','#FFD43B'); tag.position.y=2.9; tag.scale.set(2.6,.65,1); f.add(tag);
  const a=2.4, x=POND.x+Math.cos(a)*(POND.r+2.2), z=POND.z+Math.sin(a)*(POND.r+2.2); f.position.set(x, heightAt(x,z), z); f.lookAt(POND.x, f.position.y, POND.z); scene.add(f);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,3.4,4), mat(0x8a5a3b)); rod.position.set(.45,1.9,1.3); rod.rotation.x=1.05; f.add(rod); }

// ---------- state & controls ----------
const ctl = controls();
const pick = a => a[Math.floor(Math.random()*a.length)];
const soc = social(camera, {range:16, headY:3.3, nobody:'No one is close — walk up to someone',
  ambient: p => p.name==='Tidebit' ? pick(['Something is biting! 🎣','The pond is so calm today','Caught a tiny fish 🐟']) : pick(['This forest is so pretty 🌿','Has anyone checked near the cabin?','I love the fireflies here ✨','Going to warm up by the fire 🔥','Found a quiet spot 🍄']),
  waveReplies:['👋 Hi!','Hey! Finding many glowcaps?','Hello friend 🌿','👋 Nice hat!'],
  teamYes:['Sure! Let\'s look together 🍄','Yes! I\'ll help you spot them','Let\'s go, I\'ll follow you'], teamLabel:'Exploring with',
  teamEnd:['That was fun, thanks for the walk 👋','I\'m going to rest a bit. See you!'],
  onGreet: p => { const n=npcs.find(x=>x.sp_===p); if(n){ n.hop=.5; n.wait=Math.max(n.wait,2.5); n.yaw=Math.atan2(pos.x-n.p.position.x, pos.z-n.p.position.z); } },
  answers:[[/mushroom|glow|cap|قارچ/i,['I saw one past the big trees 👉','Check by the pond!','There\'s one near the cabin 🍄']],[/fire|cabin|آتیش|کلبه/i,['The fire is so cozy 🔥 by the cabin']],[/fish|pond|ماهی/i,['Tidebit is fishing at the pond 🎣']],[/thank|merci|مرسی|ممنون/i,['Anytime 💜','😊']],[/beautiful|pretty|nice|قشنگ|عالی/i,['Right? Wait till the fireflies come out ✨','I could stay here all day 🌿']]],
  replies:['😄','Haha yes!','🌿','Totally','👍']});
npcs.forEach(n=>n.sp_=soc.add(n.name, n.css, n.p, 3.3));
const fishP = soc.add('Tidebit', '#FFD43B', fisher, 3.3); fishP.stay='I\'m fishing right now 🎣 maybe later!';
soc.setMe(me, 3.3); window.__soc=soc;
let hintT = 6;
// keep people out of tree trunks, rocks and the cabin
function bump(nx, nz){ const cx=Math.floor(nx/CELL), cz=Math.floor(nz/CELL);
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const list=grid.get(`${cx+i},${cz+j}`); if(!list) continue;
    for(const t of list){ const dx=nx-t.x, dz=nz-t.z, d=Math.hypot(dx,dz), m=t.r+.45; if(d<m && d>0){ nx=t.x+dx/d*m; nz=t.z+dz/d*m; } } }
  if(Math.hypot(nx-POND.x, nz-POND.z) < POND.r+.6){ const a=Math.atan2(nz-POND.z, nx-POND.x); nx=POND.x+Math.cos(a)*(POND.r+.6); nz=POND.z+Math.sin(a)*(POND.r+.6); }
  const rr = Math.hypot(nx,nz); if(rr > EDGE){ nx*=EDGE/rr; nz*=EDGE/rr; } return [nx, nz]; }
// where someone goes next: mostly somewhere near you, so the forest feels shared
function nextGoal(n){ const r=R(), near=caps.filter(c=>!c.got && Math.hypot(c.x-pos.x,c.z-pos.z)<70);
  if(r<.45 && near.length){ const c=near[Math.floor(R()*near.length)]; n.kind='cap'; n.cap=c; n.tx=c.x+1.4; n.tz=c.z+1.4; }
  else if(r<.6){ n.kind='fire'; const a=R()*6.28; n.tx=fire.position.x+Math.cos(a)*2.6; n.tz=fire.position.z+Math.sin(a)*2.6; }
  else if(r<.72){ n.kind='pond'; const a=R()*6.28; n.tx=POND.x+Math.cos(a)*(POND.r+1.5); n.tz=POND.z+Math.sin(a)*(POND.r+1.5); }
  else { n.kind='walk'; const z=clamp(pos.z+(R()-.5)*70,-105,105); n.tx=pathX(z)+(R()-.5)*6; n.tz=z; }
  n.stuck=0; n.lx=n.p.position.x; n.lz=n.p.position.z; }
const S = {state:'intro', score:0, found:0, t:0, play:0, yaw:Math.PI, camYaw:Math.PI, pitch:.24, moving:0};
window.__g = S; S.caps = caps;
const pos = me.position; pos.set(START.x, heightAt(START.x,START.z), START.z); S.pos = pos;
const $ = id => document.getElementById(id);
const fmtT = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function hud(){ $('score').textContent = S.score.toLocaleString(); $('count').textContent = `${S.found}/${caps.length}`; }
function msg(t, ms=1100){ const m=$('msg'); m.innerHTML=t; m.classList.add('on'); clearTimeout(msg.h); msg.h=setTimeout(()=>m.classList.remove('on'), ms); }
// save = what the platform kept from last time ({got:[indexes], score, x, z, yaw})
let session = 0; // glowcaps found since this visit started
const saveNow = () => post({type:'save', data:{got:caps.map((c,i)=>c.got?i:-1).filter(i=>i>=0), score:S.score, x:pos.x, z:pos.z, yaw:S.yaw}});
function start(save){ if(S.state==='play') return; const from = save && save.got && save.got.length < caps.length ? save : null;
  Object.assign(S,{state:'play', score:from?from.score:0, found:from?from.got.length:0, play:0}); session = 0;
  caps.forEach((c,i)=>{ c.got = !!from && from.got.includes(i); c.g.visible = !c.got; });
  if(from && from.x!=null){ pos.set(from.x, heightAt(from.x,from.z), from.z); S.yaw=S.camYaw=from.yaw; msg('Welcome back!', 1400); }
  else { pos.set(START.x, heightAt(START.x,START.z), START.z); S.yaw=S.camYaw=Math.PI; }
  post({type:'progress', n:0});
  $('start').classList.add('hidden'); $('over').classList.add('hidden'); hud(); post({type:'start'}); }
$('go').onclick = ()=>start(); $('again').onclick = ()=>start();
setInterval(()=>{ if(S.state==='play') saveNow(); }, 5000);
addEventListener('message', e=>{ if(e.data && e.data.src==='host' && e.data.type==='play') start(e.data.save); });
addEventListener('keydown', e=>{ if(e.code==='Enter') start(); });

// ---------- loop ----------
const camPos = new THREE.Vector3(), target = new THREE.Vector3();
let last = performance.now(), lastLook = 0, lastLookY = 0;
function frame(now){
  const dt = Math.min(.05, (now-last)/1000); last = now; S.t += dt;
  const play = S.state === 'play'; if(play) S.play += dt;
  // look: drag on the right side
  S.camYaw -= (ctl.look - lastLook); lastLook = ctl.look;
  S.pitch = clamp(S.pitch + (ctl.lookY - lastLookY), .05, .9); lastLookY = ctl.lookY;
  const inp = play ? ctl.read() : {x:0, y:0};
  const mag = Math.min(1, Math.hypot(inp.x, inp.y));
  if(mag > .08){
    const f = {x:Math.sin(S.camYaw), z:Math.cos(S.camYaw)}, r = {x:-Math.cos(S.camYaw), z:Math.sin(S.camYaw)};
    const mx = f.x*(-inp.y) + r.x*inp.x, mz = f.z*(-inp.y) + r.z*inp.x;
    S.yaw += angleDiff(Math.atan2(mx,mz), S.yaw) * Math.min(1, dt*10);
    const sp = (mag > .92 ? 8.5 : 5.5*mag/.92+1);
    const [nx, nz] = bump(pos.x + Math.sin(S.yaw)*sp*dt, pos.z + Math.cos(S.yaw)*sp*dt);
    pos.x = nx; pos.z = nz; S.moving = mag;
    if(!ctl.lookActive && inp.y < .3) S.camYaw += angleDiff(S.yaw, S.camYaw) * dt * .9;
  } else S.moving = 0;
  pos.y = heightAt(pos.x, pos.z) - .05;
  me.rotation.y = S.yaw;
  animatePerson(me, S.t, S.moving > .92 ? 1.25 : S.moving);

  // mushrooms
  let near = null, nd = 1e9;
  for(const c of caps){ if(c.got) continue; c.g.children.forEach((m,i)=>{ if(m.isSprite) m.material.opacity = .6+Math.sin(S.t*3+c.ph)*.3; });
    if(c.hint>0){ c.hint-=dt; c.h.scale.setScalar(3.2+(c.hint>0?2.4+Math.sin(S.t*6)*.8:0)); }
    const d = Math.hypot(c.x-pos.x, c.z-pos.z);
    if(play && d < 1.7){ c.got = true; c.g.visible = false; S.found++; S.score += 100 + Math.max(0, 60-Math.floor(S.play/10))*2;
      const mate = soc.mate(), together = mate && soc.dist(mate) < 10; if(together){ S.score += 50; if(R()<.5) soc.say(mate, pick(['Yay, we found it! 🎉','Nice one! ✨','Teamwork 🙌'])); }
      msg(`+ Glowcap! <br><small>${together?`found with ${mate.name} +50`:`${S.found} of ${caps.length}`}</small>`); hud(); post({type:'score', score:S.score}); session++; post({type:'progress', n:session}); saveNow(); sfx.pickup(S.found);
      burst.position.set(c.x, heightAt(c.x,c.z)+.6, c.z); burst.visible = true; burstT = 0; bVel.length = 0;
      for(let k=0;k<BN;k++){ bPos[k*3]=bPos[k*3+1]=bPos[k*3+2]=0; bVel.push([(R()-.5)*5, 2+R()*4, (R()-.5)*5]); }
      if(S.found === caps.length){ sfx.win(); S.score += 2000; hud(); S.state='over'; post({type:'gameover', score:S.score}); post({type:'save', data:{got:[], score:0}});
        $('over-p').textContent = `Score ${S.score.toLocaleString()} · time ${fmtT(S.play)}`; $('over').classList.remove('hidden'); }
      continue; }
    if(d < nd){ nd = d; near = c; } }
  if(burst.visible){ burstT += dt; for(let k=0;k<BN;k++){ bVel[k][1] -= 6*dt; bPos[k*3]+=bVel[k][0]*dt; bPos[k*3+1]+=bVel[k][1]*dt; bPos[k*3+2]+=bVel[k][2]*dt; }
    burstGeo.attributes.position.needsUpdate = true; burst.material.opacity = 1-burstT; if(burstT>1) burst.visible = false; }
  // guide arrow to the nearest mushroom
  $('guide').classList.toggle('hidden', !play || !near);
  if(near){ const a = Math.atan2(near.x-pos.x, near.z-pos.z); $('arr').style.transform = `rotate(${-angleDiff(a, S.camYaw)}rad)`; $('dist').textContent = `${Math.round(nd)} m`; }
  if(play) $('time').textContent = fmtT(S.play);

  // the world keeps moving
  for(const n of npcs){ const np=n.p.position, mate=n.sp_.follow>0;
    if(mate){ n.tx=pos.x-Math.sin(S.yaw)*2.4+Math.cos(S.yaw)*1.6; n.tz=pos.z-Math.cos(S.yaw)*2.4-Math.sin(S.yaw)*1.6; n.wait=0; }
    const dx=n.tx-np.x, dz=n.tz-np.z, d=Math.hypot(dx,dz);
    if(n.hop>0) n.hop-=dt;
    if(n.wait>0 && !mate){ n.wait-=dt; animatePerson(n.p, S.t, 0); if(n.wait<=0) nextGoal(n); }
    else if(d<.6){ animatePerson(n.p, S.t, 0);
      if(!mate){ n.wait=3+R()*5;
        if(n.kind==='cap' && !n.cap.got){ n.cap.hint=14; if(soc.dist(n.sp_)<60) soc.say(n.sp_, pick(['Found a glowcap here! ✨ come see','Over here, there\'s one by me 🍄','Ooh, a glowing one! 👉'])); }
        if(n.kind==='fire') n.wait=6+R()*6; } }
    else { const sp = mate ? clamp(d*1.6, 0, 8.5) : n.sp; n.yaw += angleDiff(Math.atan2(dx,dz), n.yaw)*Math.min(1,dt*8);
      const [x,z] = bump(np.x+Math.sin(n.yaw)*sp*dt, np.z+Math.cos(n.yaw)*sp*dt); np.x=x; np.z=z;
      n.stuck+=dt; if(n.stuck>4){ if(Math.hypot(np.x-n.lx,np.z-n.lz)<1.5 && !mate) nextGoal(n); n.stuck=0; n.lx=np.x; n.lz=np.z; }
      animatePerson(n.p, S.t+n.tx, sp>6?1.25:.55); }
    np.y = heightAt(np.x, np.z) + (n.hop>0 ? Math.sin(n.hop*Math.PI*2)*.35 : 0);
    n.p.rotation.y = (n.wait>0 && n.hop>0) || d<.6 && mate ? Math.atan2(pos.x-np.x, pos.z-np.z) : n.yaw; }
  // a teammate spots glowcaps for you
  const mate = soc.mate(); hintT -= dt;
  if(play && mate && mate!==fishP && hintT<=0){ hintT=12; const c=caps.filter(c=>!c.got).sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];
    if(c && Math.hypot(c.x-pos.x,c.z-pos.z)<45){ c.hint=15; soc.say(mate, pick(['I think I see one glowing over there 👉','Look! That one is shining ✨','There, near those trees 🍄'])); } }
  soc.update(dt, play);
  for(const f of flies){ f.ph += dt*14; f.pL.rotation.z = Math.sin(f.ph)*.9; f.pR.rotation.z = -Math.sin(f.ph)*.9;
    const dx=f.tx-f.g.position.x, dz=f.tz-f.g.position.z; if(Math.hypot(dx,dz)<1){ f.tx+= (R()-.5)*10; f.tz+=(R()-.5)*10; }
    f.g.position.x += dx*dt*.5; f.g.position.z += dz*dt*.5; f.g.position.y = heightAt(f.g.position.x,f.g.position.z)+1.3+Math.sin(S.t*2+f.ph*.05)*.5; f.g.rotation.y = Math.atan2(dx,dz); }
  flame.scale.set(1+Math.sin(S.t*17)*.08, 1+Math.sin(S.t*11)*.15, 1); fireLight.intensity = 5.5+Math.sin(S.t*13)*1.2;
  const pp = pGeo.attributes.position.array;
  pSeed.forEach((s,k)=>{ let x=s.x+Math.sin(S.t*.3+s.ph)*2, z=s.z+Math.cos(S.t*.25+s.ph)*2;
    x = pos.x + ((x - pos.x + 30) % 60 + 60) % 60 - 30; z = pos.z + ((z - pos.z + 30) % 60 + 60) % 60 - 30;
    pp[k*3]=x; pp[k*3+1]=heightAt(x,z)+s.y+Math.sin(S.t+s.ph)*.4; pp[k*3+2]=z; });
  pGeo.attributes.position.needsUpdate = true;

  // camera orbit behind the walker
  // pull the camera in when a tree crown is between it and the walker
  let dist = 7.5 + S.pitch*3;
  const camAt = d => camPos.set(pos.x - Math.sin(S.camYaw)*Math.cos(S.pitch)*d, pos.y + 1.6 + Math.sin(S.pitch)*d, pos.z - Math.cos(S.camYaw)*Math.cos(S.pitch)*d);
  const blocked = () => { for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const list=grid.get(`${Math.floor(camPos.x/CELL)+i},${Math.floor(camPos.z/CELL)+j}`); if(!list) continue;
      for(const t of list) if(Math.hypot(camPos.x-t.x, camPos.z-t.z) < t.r*2.5) return true; } return false; };
  camAt(dist); while(dist > 2.5 && blocked()){ dist -= .5; camAt(dist); }
  camPos.y = Math.max(camPos.y, heightAt(camPos.x, camPos.z) + 1.2);
  if(!play){ const a = S.t*.08; camPos.set(pos.x + Math.sin(a)*10, pos.y + 4.5, pos.z + Math.cos(a)*10); }
  camera.position.lerp(camPos, 1 - Math.exp(-dt*6));
  target.set(pos.x, pos.y + 1.6, pos.z); camera.lookAt(target);
  followSun(sun, pos, SUN_OFF);
  renderer.render(scene, camera);
  if(!ready){ ready = true; post({type:'ready'}); }
  requestAnimationFrame(frame);
}
hud(); requestAnimationFrame(frame);
