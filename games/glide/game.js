// Skyward Glide: paraglide between bright low-poly islands. Everything is built in code (no model files).
import * as THREE from 'three';
import {social} from '../_kit/social.js';
import {sound} from '../_kit/sound.js';
const sfx = sound({root:67, scale:[0,2,4,7,9], tempo:1, air:'wind', pad:[0,4,7,14]});
let ready = false;
import {setup, followSun, rng, fbm, mat, PAL, Instancer, plantTree, plantFlower, house, windmill, person, nameTag, glowTexture, controls, post, clamp, angleDiff} from '../_kit/kit.js';

const R = rng(11);
const {renderer, scene, camera, sun} = setup({fogColor:0xd8f2ff, fogNear:140, fogFar:700, skyTop:0x3d9bff, skyBottom:0xffe6c7, sunDir:[90,160,50]});
const SUN_OFF = new THREE.Vector3(90,160,50);
camera.far = 1400; camera.updateProjectionMatrix();

// ---------- the route of rings (built first, islands are placed around it) ----------
const RINGS = 24, route = [];
{ let p = new THREE.Vector3(0, 42, 70), dir = 0;
  for(let i=0;i<RINGS;i++){ dir += (R()-.5)*1.1; if(i%8===7) dir += 1.2*(R()<.5?-1:1);
    p = p.clone().add(new THREE.Vector3(Math.sin(dir),0,Math.cos(dir)).multiplyScalar(52+R()*14));
    p.y = clamp(p.y + (R()-.5)*14, 28, 66); route.push({p, dir}); } }

// ---------- islands ----------
const islands = [];
function canPlace(x,z,r){ return islands.every(o=>Math.hypot(o.x-x,o.z-z) > o.r+r+18); }
islands.push({x:0,z:0,r:42,h:20});
route.forEach((rp,i)=>{ if(i%2) return; const side=(R()<.5?-1:1), off=35+R()*45;
  const x=rp.p.x+Math.cos(rp.dir)*off*side, z=rp.p.z-Math.sin(rp.dir)*off*side, r=18+R()*22;
  if(canPlace(x,z,r)) islands.push({x,z,r,h:8+R()*22}); });
for(let k=0;k<60 && islands.length<26;k++){ const a=R()*6.28, d=120+R()*520, x=Math.cos(a)*d, z=Math.sin(a)*d+200, r=14+R()*30;
  if(canPlace(x,z,r)) islands.push({x,z,r,h:6+R()*26}); }

const islandMeshes = [], C = new THREE.Color();
const SAND=new THREE.Color(PAL.sand), G1=new THREE.Color(0x7ed957), G2=new THREE.Color(0x4fbf63), ROCK=new THREE.Color(0xb3aec4), SNOW=new THREE.Color(0xffffff), WET=new THREE.Color(0xe8c77a);
for(const isl of islands){
  const g = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI*2, 0, Math.PI/2);
  const pos = g.attributes.position, cols = [];
  const sx = isl.x*.031, sz = isl.z*.027;
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const n = fbm(x*1.6+sx, z*1.6+sz), n2 = fbm(x*4+sz, z*4-sx);
    const rr = isl.r*(.82+n*.42);
    const h = Math.pow(y,1.6)*isl.h*(.6+n*.7) + (y>.15 ? (n2-.5)*2.2 : 0);
    const yy = h - 3;
    pos.setXYZ(i, isl.x + x*rr, yy, isl.z + z*rr);
    if(yy < -.2) C.copy(WET); else if(yy < 1.1) C.copy(SAND);
    else if(yy > 21 && isl.h > 22) C.copy(SNOW);
    else if(yy > isl.h*.62 + n2*3) C.copy(ROCK).lerp(G2, .15);
    else C.copy(G1).lerp(G2, clamp(n2*1.4-.2,0,1));
    cols.push(C.r, C.g, C.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(0xffffff, {vertexColors:true}));
  m.receiveShadow = true; m.castShadow = true; scene.add(m); islandMeshes.push(m); isl.mesh = m;
}

// height of the land (or sea level) under a point
const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0,-1,0), _o = new THREE.Vector3();
function groundAt(x, z){
  let best = null;
  for(const isl of islands){ if(Math.hypot(isl.x-x, isl.z-z) > isl.r*1.3) continue;
    ray.set(_o.set(x, 300, z), DOWN); const hit = ray.intersectObject(isl.mesh, false)[0];
    if(hit && (!best || hit.point.y > best.point.y)) best = hit; }
  return best;
}

// ---------- props on the islands ----------
const I = new Instancer();
const PETALS = PAL.flowers;
for(const isl of islands){
  const n = Math.floor(isl.r*isl.r*.05);
  for(let k=0;k<n;k++){
    const a=R()*6.28, d=Math.sqrt(R())*isl.r*.95, x=isl.x+Math.cos(a)*d, z=isl.z+Math.sin(a)*d;
    const hit = groundAt(x,z); if(!hit || hit.point.y < 1.3 || hit.face.normal.y < .72) continue;
    const y = hit.point.y, t = R();
    if(y > 18 && isl.h>22) continue;
    if(t < .42) plantTree(I, y>12?'pine': R()<.12?'blossom':'round', x,y,z, 1.1+R()*1.3, R);
    else if(t < .72) plantFlower(I, x,y,z, PETALS[Math.floor(R()*PETALS.length)], R);
    else if(t < .8) I.add('rock', x,y+.2,z, .5+R()*.9,.4+R()*.5,.5+R()*.9, R(),R()*3,0, R()<.5?PAL.rock:PAL.rock2);
    else I.add('blob', x,y+.3,z, .8+R()*.6,.6+R()*.4,.8+R()*.6, R(),R()*3,0, R()<.5?0x5cc46a:0x8fd14f);
  }
}
// clouds as instanced puffs
I.mats.cloud = mat(0xffffff, {emissive:0xffffff, emissiveIntensity:.45});
for(let k=0;k<46;k++){ const a=R()*6.28, d=R()*700, cx=Math.cos(a)*d, cz=Math.sin(a)*d+250, cy=k<12?34+R()*24:78+R()*50, n=4+Math.floor(R()*4);
  for(let i=0;i<n;i++){ const s=3+R()*4.5; I.add('cloud', cx+(i-n/2)*4.6+R()*2, cy+R()*2.5, cz+(R()-.5)*7, s*1.25, s*.72, s, 0,R()*3,0, 0xffffff); } }
I.build(scene);

// houses, windmills and a lighthouse on the bigger islands
function flatSpot(isl, tries=40){ for(let k=0;k<tries;k++){ const a=R()*6.28, d=Math.sqrt(R())*isl.r*.7, x=isl.x+Math.cos(a)*d, z=isl.z+Math.sin(a)*d;
  const hit=groundAt(x,z); if(hit && hit.point.y>1.5 && hit.point.y<14 && hit.face.normal.y>.9) return hit.point; } return null; }
const mills = [];
islands.forEach((isl,i)=>{
  if(isl.r < 24) return;
  const nh = 1+Math.floor(R()*3);
  for(let k=0;k<nh;k++){ const p=flatSpot(isl); if(!p) continue; const h=house(PAL.roofs[Math.floor(R()*4)]); h.position.copy(p).y-=.2; h.rotation.y=R()*6.28; h.scale.setScalar(1.3); scene.add(h); }
  if(i%3===0){ const p=flatSpot(isl); if(p){ const w=windmill(); w.position.copy(p).y-=.2; w.rotation.y=R()*6.28; w.scale.setScalar(1.6); scene.add(w); mills.push(w); } }
});
{ // lighthouse on the start island's shore
  const lh=new THREE.Group(); const stripes=[0xffffff,0xff6b6b];
  for(let i=0;i<5;i++){ const s=new THREE.Mesh(new THREE.CylinderGeometry(1.5-i*.12,1.6-i*.12,1.6,12), mat(stripes[i%2])); s.position.y=.8+i*1.6; s.castShadow=true; lh.add(s); }
  const top=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1.2,12), mat(0xfff3b0,{emissive:0xffd43b, emissiveIntensity:1})); top.position.y=8.9; lh.add(top);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(1.3,1.4,12), mat(0xff6b6b)); cap.position.y=10.2; lh.add(cap);
  const hit=groundAt(-30,-6) || groundAt(-24,-14); lh.position.set(hit?hit.point.x:-30, (hit?hit.point.y:2)-.3, hit?hit.point.z:-6); lh.scale.setScalar(1.4); scene.add(lh);
}

// ---------- sea ----------
const SEA_SEG = 64, SEA_SIZE = 1100;
const seaGeo = new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE, SEA_SEG, SEA_SEG); seaGeo.rotateX(-Math.PI/2);
const sea = new THREE.Mesh(seaGeo, mat(0x27c2d9, {roughness:.25, metalness:.1, transparent:true, opacity:.88}));
sea.receiveShadow = true; scene.add(sea);
const seaBase = Float32Array.from(seaGeo.attributes.position.array);
function updateSea(t, px, pz){
  const cell = SEA_SIZE/SEA_SEG; sea.position.set(Math.round(px/cell)*cell, 0, Math.round(pz/cell)*cell);
  const a = seaGeo.attributes.position.array;
  for(let i=0;i<a.length;i+=3){ const wx=seaBase[i]+sea.position.x, wz=seaBase[i+2]+sea.position.z;
    a[i+1] = Math.sin(wx*.045+t*1.1)*.45 + Math.cos(wz*.06+t*.9)*.35; }
  seaGeo.attributes.position.needsUpdate = true; seaGeo.computeVertexNormals();
}

// ---------- rings and thermals ----------
const ringGeo = new THREE.TorusGeometry(6.2, .5, 8, 32);
const ringOn = mat(0xffd43b, {emissive:0xffb300, emissiveIntensity:.9}), ringOff = mat(0xffe28a, {emissive:0xffc83d, emissiveIntensity:.25, transparent:true, opacity:.55});
const rings = route.map((rp)=>{ const hit=groundAt(rp.p.x, rp.p.z); if(hit && hit.point.y+18 > rp.p.y) rp.p.y = hit.point.y+18;
  const m=new THREE.Mesh(ringGeo, ringOff); m.position.copy(rp.p); m.rotation.y=rp.dir; scene.add(m); return m; });
const thermals = [];
route.forEach((rp,i)=>{ if(i%3!==1) return; const back = route[i-1] ? route[i-1].p : new THREE.Vector3(0,0,20);
  thermals.push({x:(rp.p.x+back.x)/2, z:(rp.p.z+back.z)/2, r:10, top:92}); });
thermals.push({x:18, z:30, r:11, top:92});
const TP = 90, tGeo = new THREE.BufferGeometry(), tPos = new Float32Array(thermals.length*TP*3), tSeed = [];
thermals.forEach((th,ti)=>{ for(let k=0;k<TP;k++){ tSeed.push({a:R()*6.28, r:Math.sqrt(R())*th.r, y:R()*th.top, s:6+R()*6, ti}); } });
tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
const tPts = new THREE.Points(tGeo, new THREE.PointsMaterial({map:glowTexture('255,246,190'), size:1.5, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}));
tPts.frustumCulled=false; scene.add(tPts);
for(const th of thermals){ const c=new THREE.Mesh(new THREE.CylinderGeometry(th.r,th.r*.8,th.top,20,1,true), new THREE.MeshBasicMaterial({color:0xfff6d0, transparent:true, opacity:.07, side:THREE.DoubleSide, depthWrite:false}));
  c.position.set(th.x, th.top/2, th.z); scene.add(c); }

// ---------- gliders ----------
function makeGlider(c1, c2, shirt){
  const g = new THREE.Group();
  const p = person({shirt, pants:0x343a40, hat:c1, pack:c2}); const P = p.userData.parts;
  P.legL.rotation.x = P.legR.rotation.x = -1.25; P.armL.rotation.x = P.armR.rotation.x = -2.75;
  g.add(p);
  const N = 9, rad = 4.4, cy = 2.9;
  for(let i=0;i<N;i++){ const a=(i/(N-1)-.5)*2.1;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(1.15,.24,2.1), mat(i%2?c1:c2)); seg.position.set(Math.sin(a)*rad, cy+Math.cos(a)*rad, 0); seg.rotation.z=-a; seg.castShadow=true; g.add(seg); }
  const ends = [-1.05, -.5, .5, 1.05].map(a=>new THREE.Vector3(Math.sin(a)*rad, cy+Math.cos(a)*rad-.1, 0));
  const pts = []; ends.forEach(e=>{ pts.push(new THREE.Vector3(Math.sign(e.x)*.42, 2.15, 0), e); });
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:.75})));
  return g;
}
const me = makeGlider(0xff5c8a, 0xffd43b, 0x8B5CFF); me.rotation.order='YXZ'; scene.add(me);
// other players: some race the ring route, some ride thermals, one can team up and fly beside you
const others = [['Nova',0x3df5c4,0x4dabf7,'#3DF5C4'],['Mira',0xffa94d,0xff6b6b,'#FFA94D'],['Juno',0xb197fc,0xffffff,'#B197FC'],['Rafi',0x69db7c,0xffd43b,'#69DB7C'],
  ['Theo',0x4dabf7,0xff5c8a,'#4DABF7'],['Sam',0xffd43b,0x845ef7,'#FFD43B'],['Ava',0xff6fae,0xffffff,'#FF6FAE'],['Lee',0x63e6be,0xff922b,'#63E6BE']]
  .map(([n,c1,c2,css],i)=>{ const g=makeGlider(c1,c2,0xffffff); g.rotation.order='YXZ'; const tag=nameTag(n,css); tag.position.y=9.6; tag.scale.set(6,1.5,1); g.add(tag); scene.add(g);
    const k=(i*3)%RINGS, from=route[k].p; g.position.set(from.x+(R()-.5)*30, from.y+(R()-.5)*8, from.z-20-R()*30);
    return {g, name:n, css, mode:i%3===2?'thermal':'route', k, side:(R()-.5)*8, yaw:0, bank:0, speed:14+R()*3, th:null, climb:0, wig:0}; });

// ---------- game state ----------
const ctl = controls({anywhere:true});
const soc = social(camera, {range:70, onGreet: p=>{ const o=others.find(x=>x.p===p); if(o) o.wig=1.4; }, nobody:'No one is close — fly nearer to a glider',
  ambient: p => p.mode==='thermal' ? 'Riding a thermal here, come up! ↑' : pick(['Ring '+(p.k+1)+' coming up!','The view from up here 😍','Anyone want to race?','Combo ×3 💫','Watch the sea, it\'s close!']),
  waveReplies:['👋 Hey!','Hi! Nice glider 😄','Wave back 👋','Hey there, sky buddy!'],
  teamYes:['Sure! I\'ll fly at your wing 🪂','Let\'s go together!','Lead the way, I\'m right behind you'],
  teamEnd:['Great flight! See you up here 👋','That was fun, thanks!'], teamLabel:'Flying with',
  answers:[[/race|بیا مسابقه/i,['You\'re on! 🏁','Ha, catch me!']],[/thermal|lift|up|بالا/i,['Look for the sparkles ✨ they push you up','There\'s one near the big island!']],[/ring|حلقه/i,['Follow the pink arrow to the next ring','I\'m on ring 9, catch up!']],[/thank|merci|مرسی|ممنون/i,['Anytime 💜','😊']],[/nice|cool|wow|قشنگ|عالی/i,['Thanks! You too 😄','🙌']]],
  replies:['😄','Haha yes!','Totally','See you up there 🪂','👍']});
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
others.forEach(o=>o.p = soc.add(o.name, o.css, o.g, 11));
soc.setMe(me, 10); window.__soc=soc;
const S = {state:'intro', score:0, lives:3, target:0, combo:1, yaw:0, speed:16, vy:0, bank:0, t:0, checkpoint:null, inThermal:false};
window.__g = S; S.route = route; S.thermals = thermals;
const pos = me.position; pos.set(0, 52, -10); S.pos = pos;
const $ = id => document.getElementById(id);
function hud(){ $('score').textContent = S.score.toLocaleString(); $('ring').textContent = `Ring ${Math.min(S.target+1,RINGS)}/${RINGS}`; $('lives').textContent = '♥ '.repeat(S.lives).trim() || '–'; }
function msg(t, ms=1100){ const m=$('msg'); m.innerHTML=t; m.classList.add('on'); clearTimeout(msg.h); msg.h=setTimeout(()=>m.classList.remove('on'), ms); }
function respawn(){ const cp = S.target>0 ? route[S.target-1] : {p:new THREE.Vector3(0,52,-10), dir:0};
  pos.copy(cp.p); pos.y = Math.max(cp.p.y, 48); const nxt = route[S.target].p; S.yaw = Math.atan2(nxt.x-pos.x, nxt.z-pos.z); S.vy = 0; S.combo = 1; }
// save = progress the platform kept from last time ({target, score}); the run continues from that ring
let session = 0; // rings passed since this visit started: the platform turns it into mission progress
function start(save){ if(S.state==='play') return; const from = save && save.target < RINGS ? save : null;
  Object.assign(S,{state:'play', score:from?from.score:0, lives:3, target:from?from.target:0, combo:1}); session = 0;
  rings.forEach((r,i)=>{ r.visible = i >= S.target; r.scale.setScalar(1); }); respawn(); if(from) msg(`Welcome back!<br><small>Ring ${S.target+1}</small>`, 1600); post({type:'progress', n:0}); $('start').classList.add('hidden'); $('over').classList.add('hidden'); hud(); post({type:'start'}); }
function end(win){ S.state='over'; post({type:'gameover', score:S.score}); post({type:'save', data:{target:0, score:0}});
  $('over-t').textContent = win ? 'You flew the whole route!' : 'Nice flight!';
  $('over-p').textContent = `Score ${S.score.toLocaleString()} · ${S.target}/${RINGS} rings`; $('over').classList.remove('hidden'); }
$('go').onclick = ()=>start(); $('again').onclick = ()=>start();
addEventListener('message', e=>{ if(e.data && e.data.src==='host' && e.data.type==='play') start(e.data.save); });
addEventListener('keydown', e=>{ if(e.code==='Space' || e.code==='Enter') start(); });

// arrow that points at the next ring
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.8,2.6,12).rotateX(Math.PI/2), mat(0xff5c8a, {emissive:0xff2d6f, emissiveIntensity:.9}));
scene.add(arrow);

// ---------- loop ----------
const fwd = new THREE.Vector3(), up = new THREE.Vector3(0,1,0), camGoal = new THREE.Vector3(), look = new THREE.Vector3(), local = new THREE.Vector3();
let last = performance.now();
function frame(now){
  const dt = Math.min(.05, (now-last)/1000); last = now; S.t += dt;
  const play = S.state === 'play';
  let inp = play ? ctl.read() : {x:Math.sin(S.t*.3)*.35, y:0};

  // flight model
  S.yaw -= inp.x * 1.25 * dt;
  S.bank += ((inp.x*.65) - S.bank) * Math.min(1, dt*4);
  const dive = clamp(inp.y, -.4, 1);
  S.speed += ((16 + dive*12) - S.speed) * Math.min(1, dt*1.5);
  let lift = 0; const wasIn = S.inThermal; S.inThermal = false;
  for(const th of thermals){ if(Math.hypot(pos.x-th.x, pos.z-th.z) < th.r && pos.y < th.top+4){ lift = 7.5; S.inThermal = true; } }
  if(play && S.inThermal && !wasIn) sfx.whoosh();
  const targetVy = -1.05 - dive*7 + lift + (play?0:1.05);
  S.vy += (targetVy - S.vy) * Math.min(1, dt*2);
  fwd.set(Math.sin(S.yaw), 0, Math.cos(S.yaw));
  pos.addScaledVector(fwd, S.speed*dt); pos.y = Math.min(130, pos.y + S.vy*dt);
  if(!play && pos.y < 46) pos.y = 46;
  // keep inside the world
  const dc = Math.hypot(pos.x, pos.z-200); if(dc > 640) S.yaw += angleDiff(Math.atan2(-pos.x, 200-pos.z), S.yaw) * dt * 1.5;
  me.rotation.set(dive*.25, S.yaw, S.bank);

  if(play){
    // rings
    for(let i=S.target;i<Math.min(RINGS,S.target+3);i++){ const r=rings[i]; local.copy(pos); r.worldToLocal(local);
      if(Math.abs(local.z) < 2 && Math.hypot(local.x, local.y+3.5) < 6.6){
        const mate = soc.mate(), together = mate && soc.dist(mate) < 45, pts = 100*S.combo + (together?50:0); S.score += pts; msg(`+${pts}${together?`<br><small>flying with ${mate.name} +50</small>`:S.combo>1?`<br><small>combo ×${S.combo}</small>`:''}`, 900);
        S.combo = i===S.target ? Math.min(5, S.combo+1) : 1; for(let k=S.target;k<=i;k++) rings[k].visible=false;
        sfx.chime(); session += i+1-S.target; S.target = i+1; hud(); post({type:'score', score:S.score}); post({type:'progress', n:session}); post({type:'save', data:{target:S.target, score:S.score}});
        if(S.target >= RINGS){ S.score += 1000; hud(); sfx.win(); end(true); } break; } }
    // ground and sea
    const hit = groundAt(pos.x, pos.z), gy = Math.max(hit ? hit.point.y : -10, .2);
    if(pos.y < gy + .8){ sfx.thud(); S.lives--; hud(); msg(hit && hit.point.y > .3 ? 'Bonk! 🌴' : 'Splash! 🌊', 1200);
      if(S.lives <= 0) end(false); else respawn(); }
  }
  // ring look
  rings.forEach((r,i)=>{ if(!r.visible) return; const on = play && i===S.target; r.material = on ? ringOn : ringOff; r.scale.setScalar(on ? 1+Math.sin(S.t*5)*.06 : 1); });
  const tgt = rings[Math.min(S.target, RINGS-1)];
  arrow.visible = play && S.target < RINGS;
  arrow.position.copy(pos).addScaledVector(fwd, 9).y += 9; arrow.lookAt(tgt.position);

  // thermal sparkles
  const tp = tGeo.attributes.position.array;
  tSeed.forEach((s,k)=>{ const th=thermals[s.ti]; s.y += s.s*dt; if(s.y>th.top) s.y=0; s.a += dt*.6; tp[k*3]=th.x+Math.cos(s.a)*s.r; tp[k*3+1]=s.y; tp[k*3+2]=th.z+Math.sin(s.a)*s.r; });
  tGeo.attributes.position.needsUpdate = true;

  // other players circling
  for(const o of others){ const gp=o.g.position; let tx, ty, tz, sp=o.speed;
    if(o.p.follow>0){ // teammate: hold a spot at your wing
      tx=pos.x+fwd.x*2+fwd.z*11; tz=pos.z+fwd.z*2-fwd.x*11; ty=pos.y+1.5; sp=clamp(Math.hypot(tx-gp.x,tz-gp.z)*.9+S.speed*.8, 10, 30); }
    else if(o.mode==='thermal'){ if(!o.th) o.th=thermals.reduce((b,t)=>Math.hypot(t.x-gp.x,t.z-gp.z)<Math.hypot(b.x-gp.x,b.z-gp.z)?t:b);
      const d=Math.hypot(o.th.x-gp.x,o.th.z-gp.z); o.climb+=dt;
      if(d<16){ const a=Math.atan2(gp.z-o.th.z, gp.x-o.th.x)+.6; tx=o.th.x+Math.cos(a)*8; tz=o.th.z+Math.sin(a)*8; ty=Math.min(o.th.top, gp.y+6); }
      else { tx=o.th.x; tz=o.th.z; ty=gp.y; }
      if(o.climb>26){ o.mode='route'; o.th=null; o.climb=0; o.k=route.reduce((b,r,i)=>r.p.distanceTo(gp)<route[b].p.distanceTo(gp)?i:b,0); } }
    else { const r=route[o.k].p; tx=r.x+o.side; ty=r.y-3.5; tz=r.z;
      if(Math.hypot(tx-gp.x,tz-gp.z)<9){ o.k=(o.k+1)%RINGS; if(R()<.08){ o.mode='thermal'; o.climb=0; } } }
    const want=Math.atan2(tx-gp.x, tz-gp.z), turn=clamp(angleDiff(want,o.yaw),-1,1);
    o.yaw+=turn*Math.min(1,dt*1.4); o.bank+=(-turn*.6-o.bank)*Math.min(1,dt*3);
    gp.x+=Math.sin(o.yaw)*sp*dt; gp.z+=Math.cos(o.yaw)*sp*dt; gp.y+=(ty-gp.y)*Math.min(1,dt*.6);
    if(o.wig>0) o.wig-=dt; o.g.rotation.set(0, o.yaw, o.bank + (o.wig>0?Math.sin(o.wig*14)*.5:0)); }
  soc.update(dt, play);
  mills.forEach(w=>w.userData.hub.rotation.z += dt*1.2);

  updateSea(S.t, pos.x, pos.z);
  // camera follows from behind
  camGoal.copy(pos).addScaledVector(fwd, -19).add(up.clone().multiplyScalar(10 + dive*3));
  camera.position.lerp(camGoal, 1 - Math.exp(-dt*3));
  look.copy(pos).addScaledVector(fwd, 12).y += 4; camera.lookAt(look);
  followSun(sun, pos, SUN_OFF);
  renderer.render(scene, camera);
  if(!ready){ ready = true; post({type:'ready'}); }
  requestAnimationFrame(frame);
}
camera.position.set(0, 60, -30);
hud(); requestAnimationFrame(frame);
