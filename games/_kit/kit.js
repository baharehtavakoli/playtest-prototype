// Shared low-poly kit for the prototype's 3D games (three.js, everything built in code, no model files).
import * as THREE from 'three';

export const PAL = {
  grass:0x7ed957, grass2:0x5cc46a, leaf:0x3fbf6f, leaf2:0x9be15d, pine:0x2f9e6b, trunk:0x8a5a3b,
  sand:0xf6d98b, rock:0xa7a3b8, rock2:0x8c88a3, water:0x2ec4d6, roofs:[0xff6b6b,0xffa94d,0x845ef7,0x4dabf7],
  white:0xffffff, cloud:0xffffff, flowers:[0xff6fae,0xffd43b,0xffffff,0xb197fc,0xff922b],
};
export const mat = (color, o={}) => new THREE.MeshStandardMaterial({color, flatShading:true, roughness:.95, metalness:0, ...o});

// ---------- renderer / scene ----------
export function setup({fogColor=0xbfe8ff, fogNear=60, fogFar=420, sunColor=0xfff1d6, skyTop=0x4aa8ff, skyBottom=0xcff3ff, sunDir=[60,120,40]}={}){
  const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, .1, 1500);
  // gradient sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{top:{value:new THREE.Color(skyTop)}, bottom:{value:new THREE.Color(skyBottom)}},
    vertexShader:'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform vec3 top; uniform vec3 bottom; varying vec3 p; void main(){ float h=smoothstep(-.05,.6,p.y); gl_FragColor=vec4(mix(bottom,top,h),1.); }'
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xdff4ff, 0x6a8f5a, 1.15));
  const sun = new THREE.DirectionalLight(sunColor, 2.2);
  sun.position.set(...sunDir); sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024); const sc=sun.shadow.camera; sc.left=-60; sc.right=60; sc.top=60; sc.bottom=-60; sc.near=1; sc.far=400;
  sun.shadow.bias=-0.0006; scene.add(sun); scene.add(sun.target);
  addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });
  return {renderer, scene, camera, sun, sky};
}
// keep the shadow box centred on the player
export function followSun(sun, target, offset){ sun.position.copy(target).add(offset); sun.target.position.copy(target); }

// ---------- noise ----------
export function rng(seed=1){ return ()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }; }
const hash=(x,y)=>{ const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export function noise(x,y){ const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi; const u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  const a=hash(xi,yi), b=hash(xi+1,yi), c=hash(xi,yi+1), d=hash(xi+1,yi+1); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
export const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1,y*2.1)*.28+noise(x*4.3,y*4.3)*.17;

// ---------- props ----------
export function tree(type='round', s=1, r=Math.random){
  const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.28*s,1.6*s,6), mat(PAL.trunk)); trunk.position.y=.8*s; g.add(trunk);
  if(type==='pine'){
    for(let i=0;i<3;i++){ const c=new THREE.Mesh(new THREE.ConeGeometry((1.5-i*.35)*s,1.6*s,7), mat(PAL.pine)); c.position.y=(1.7+i*.85)*s; g.add(c); }
  } else if(type==='birch'){
    trunk.material=mat(0xf1efe6);
    const c=new THREE.Mesh(new THREE.IcosahedronGeometry(1.15*s,0), mat(PAL.leaf2)); c.position.y=2.4*s; c.scale.y=1.3; g.add(c);
  } else {
    const cols=[PAL.leaf, PAL.grass2, 0x8fd14f];
    for(let i=0;i<3;i++){ const c=new THREE.Mesh(new THREE.IcosahedronGeometry((1.05-i*.15)*s,0), mat(cols[i%3]));
      c.position.set((r()-.5)*.9*s,(2.1+i*.55)*s,(r()-.5)*.9*s); c.rotation.set(r()*3,r()*3,0); g.add(c); }
  }
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
  return g;
}
export function rock(s=1, r=Math.random){ const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0), mat(r()<.5?PAL.rock:PAL.rock2)); m.scale.set(1,.7+r()*.4,1+r()*.4); m.rotation.set(r(),r()*3,r()); m.castShadow=m.receiveShadow=true; return m; }
export function flower(color){ const g=new THREE.Group();
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.5,4), mat(0x4caf50)); st.position.y=.25; g.add(st);
  const h=new THREE.Mesh(new THREE.IcosahedronGeometry(.14,0), mat(color, {emissive:color, emissiveIntensity:.15})); h.position.y=.52; g.add(h); return g; }
export function mushroom(s=1, glow=false){ const g=new THREE.Group();
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.12*s,.16*s,.45*s,6), mat(0xfff4e0)); st.position.y=.22*s; g.add(st);
  const capM = glow ? mat(0x7cf2ff,{emissive:0x38d9ff, emissiveIntensity:1.4}) : mat(0xff5252);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.34*s,8,5,0,Math.PI*2,0,Math.PI/2), capM); cap.position.y=.42*s; g.add(cap);
  if(!glow) for(let i=0;i<4;i++){ const d=new THREE.Mesh(new THREE.SphereGeometry(.05*s,5,4), mat(0xffffff)); const a=i*1.6; d.position.set(Math.cos(a)*.2*s,.62*s,Math.sin(a)*.2*s); g.add(d); }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; }
export function house(roof){ const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(2,1.6,2), mat(0xfff3e0)); b.position.y=.8; g.add(b);
  const r=new THREE.Mesh(new THREE.ConeGeometry(1.75,1.3,4), mat(roof)); r.position.y=2.25; r.rotation.y=Math.PI/4; g.add(r);
  const d=new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.05), mat(0x8a5a3b)); d.position.set(0,.4,1.01); g.add(d);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=o.receiveShadow=true; } }); return g; }
export function windmill(){ const g=new THREE.Group();
  const t=new THREE.Mesh(new THREE.CylinderGeometry(.6,1,4,8), mat(0xfff3e0)); t.position.y=2; g.add(t);
  const c=new THREE.Mesh(new THREE.ConeGeometry(.9,1,8), mat(0xff6b6b)); c.position.y=4.5; g.add(c);
  const hub=new THREE.Group(); hub.position.set(0,3.6,.75); g.add(hub);
  for(let i=0;i<4;i++){ const bl=new THREE.Mesh(new THREE.BoxGeometry(.35,2.6,.06), mat(0xffffff)); bl.position.y=1.3; const p=new THREE.Group(); p.rotation.z=i*Math.PI/2; p.add(bl); hub.add(p); }
  g.userData.hub=hub; g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; } }); return g; }
export function cloud(r=Math.random){ const g=new THREE.Group(); const m=mat(PAL.cloud,{emissive:0xffffff, emissiveIntensity:.25});
  const n=4+Math.floor(r()*4); for(let i=0;i<n;i++){ const b=new THREE.Mesh(new THREE.IcosahedronGeometry(2+r()*2.5,1), m); b.position.set((i-n/2)*2.6+r(),r()*1.5,(r()-.5)*3); b.scale.y=.75; g.add(b); }
  return g; }

// ---------- a little low-poly person with pivoting limbs ----------
export function person({shirt=0xff6b6b, pants=0x3b5bdb, skin=0xffd2a8, hat=0xffd43b, pack=0x2b8a3e}={}){
  const g=new THREE.Group(); const P={};
  const limb=(w,h,c)=>{ const pivot=new THREE.Group(); const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,w), mat(c)); m.position.y=-h/2; m.castShadow=true; pivot.add(m); return pivot; };
  P.legL=limb(.22,.75,pants); P.legL.position.set(-.14,.78,0); P.legR=limb(.22,.75,pants); P.legR.position.set(.14,.78,0);
  const body=new THREE.Mesh(new THREE.BoxGeometry(.62,.72,.36), mat(shirt)); body.position.y=1.14; body.castShadow=true;
  P.armL=limb(.17,.66,shirt); P.armL.position.set(-.42,1.46,0); P.armR=limb(.17,.66,shirt); P.armR.position.set(.42,1.46,0);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.44,.44,.42), mat(skin)); head.position.y=1.75; head.castShadow=true;
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.05,10), mat(hat)); brim.position.y=1.97;
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.24,.27,.22,10), mat(hat)); top.position.y=2.08;
  const bag=new THREE.Mesh(new THREE.BoxGeometry(.46,.55,.24), mat(pack)); bag.position.set(0,1.18,-.3); bag.castShadow=true;
  const eyeM=mat(0x222222); const e1=new THREE.Mesh(new THREE.BoxGeometry(.06,.07,.02), eyeM); e1.position.set(-.1,1.78,.215); const e2=e1.clone(); e2.position.x=.1;
  g.add(P.legL,P.legR,body,P.armL,P.armR,head,brim,top,bag,e1,e2);
  g.userData.parts=P; return g;
}
export function animatePerson(p, t, speed){ // speed 0..1
  const P=p.userData.parts, a=Math.sin(t*9)*.7*speed;
  P.legL.rotation.x=a; P.legR.rotation.x=-a; P.armL.rotation.x=-a*.8; P.armR.rotation.x=a*.8;
  p.children[2].position.y=1.14+Math.abs(Math.sin(t*9))*.05*speed;
}

// ---------- touch joystick (left side) + drag-to-look (right side) ----------
export function controls({anywhere=false}={}){
  const st={x:0,y:0,look:0,lookY:0,active:false};
  const base=document.createElement('div'), knob=document.createElement('div');
  base.style.cssText='position:fixed;width:110px;height:110px;border-radius:50%;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.45);display:none;pointer-events:none;z-index:5;backdrop-filter:blur(2px)';
  knob.style.cssText='position:absolute;left:30px;top:30px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:0 2px 8px rgba(0,0,0,.25)';
  base.appendChild(knob); document.body.appendChild(base);
  let jid=null, jx=0, jy=0, lid=null, lx=0, ly=0;
  addEventListener('pointerdown',e=>{
    if(e.target.closest && e.target.closest('button')) return;
    if((anywhere || e.clientX<innerWidth*.55) && jid===null){ jid=e.pointerId; jx=e.clientX; jy=e.clientY; base.style.left=(jx-55)+'px'; base.style.top=(jy-55)+'px'; base.style.display='block'; st.active=true; }
    else if(lid===null){ lid=e.pointerId; lx=e.clientX; ly=e.clientY; st.lookActive=true; }
  });
  addEventListener('pointermove',e=>{
    if(e.pointerId===jid){ let dx=e.clientX-jx, dy=e.clientY-jy; const d=Math.hypot(dx,dy), m=45; if(d>m){ dx*=m/d; dy*=m/d; } st.x=dx/m; st.y=dy/m; knob.style.left=(30+dx)+'px'; knob.style.top=(30+dy)+'px'; }
    if(e.pointerId===lid){ st.look+=(e.clientX-lx)*.008; st.lookY+=(e.clientY-ly)*.004; lx=e.clientX; ly=e.clientY; }
  });
  const end=e=>{ if(e.pointerId===jid){ jid=null; st.x=st.y=0; st.active=false; base.style.display='none'; knob.style.left='30px'; knob.style.top='30px'; } if(e.pointerId===lid){ lid=null; st.lookActive=false; } };
  addEventListener('pointerup',end); addEventListener('pointercancel',end);
  const keys={}; addEventListener('keydown',e=>keys[e.code]=true); addEventListener('keyup',e=>keys[e.code]=false);
  st.keys=keys;
  st.read=()=>{ let x=st.x, y=st.y;
    if(keys.KeyA||keys.ArrowLeft) x=-1; if(keys.KeyD||keys.ArrowRight) x=1; if(keys.KeyW||keys.ArrowUp) y=-1; if(keys.KeyS||keys.ArrowDown) y=1;
    return {x,y}; };
  document.body.style.touchAction='none';
  return st;
}
export const post = m => { try{ parent.postMessage(Object.assign({src:'game'},m),'*'); }catch(e){} };

// ---------- instancing: thousands of props in a few draw calls ----------
const _m=new THREE.Matrix4(), _q=new THREE.Quaternion(), _e=new THREE.Euler(), _p=new THREE.Vector3(), _s=new THREE.Vector3(), _c=new THREE.Color();
const GEO = {
  trunk:()=>new THREE.CylinderGeometry(.18,.28,1.6,6).translate(0,.8,0),
  blob:()=>new THREE.IcosahedronGeometry(1,0),
  cone:()=>new THREE.ConeGeometry(1,1.6,7),
  rock:()=>new THREE.DodecahedronGeometry(1,0),
  stem:()=>new THREE.CylinderGeometry(.035,.035,.5,4).translate(0,.25,0),
  petal:()=>new THREE.IcosahedronGeometry(.15,0),
  tuft:()=>new THREE.ConeGeometry(.12,.7,4).translate(0,.35,0),
  cloud:()=>new THREE.IcosahedronGeometry(1,1),
};
export class Instancer{
  constructor(){ this.sets={}; this.mats={}; this.noShadow=new Set(['tuft','petal','stem','cloud']); }
  add(kind,x,y,z,sx,sy,sz,rx,ry,rz,color){ (this.sets[kind] ||= []).push([x,y,z,sx,sy,sz,rx,ry,rz,color]); }
  build(scene){ const out={}; for(const [k,list] of Object.entries(this.sets)){
    const m=new THREE.InstancedMesh(GEO[k](), this.mats[k]||mat(0xffffff), list.length);
    list.forEach((a,i)=>{ _p.set(a[0],a[1],a[2]); _q.setFromEuler(_e.set(a[6],a[7],a[8])); _s.set(a[3],a[4],a[5]); m.setMatrixAt(i,_m.compose(_p,_q,_s)); m.setColorAt(i,_c.set(a[9])); });
    m.castShadow=!this.noShadow.has(k); m.receiveShadow=k!=='cloud'; m.frustumCulled=false; scene.add(m); out[k]=m; } return out; }
}
// tree types: round, pine, birch, blossom (pink), autumn (orange)
export function plantTree(I,type,x,y,z,s,r=Math.random){
  const ry=r()*6.28;
  I.add('trunk',x,y-.1,z,s,type==='birch'?s*1.4:s,s,0,ry,0,type==='birch'?0xf1efe6:PAL.trunk);
  if(type==='pine'){ for(let i=0;i<3;i++){ const k=(1.5-i*.35)*s; I.add('cone',x,y+(1.8+i*.85)*s,z,k,s,k,0,ry+i,0,i%2?0x37a873:PAL.pine); } return; }
  if(type==='birch'){ I.add('blob',x,y+2.9*s,z,1.1*s,1.5*s,1.1*s,r(),ry,0,PAL.leaf2); return; }
  const cols = type==='blossom'?[0xff9ecf,0xffb8dc,0xff7eb6]: type==='autumn'?[0xffa94d,0xffc14d,0xff8a3d]:[PAL.leaf,PAL.grass2,0x8fd14f,0xa3d977];
  for(let i=0;i<3;i++){ const k=(1.05-i*.15)*s; I.add('blob',x+(r()-.5)*.9*s,y+(2.1+i*.55)*s,z+(r()-.5)*.9*s,k,k*.9,k,r()*3,r()*3,0,cols[Math.floor(r()*cols.length)]); }
}
export function plantFlower(I,x,y,z,color,r=Math.random){ const s=.8+r()*.6; I.add('stem',x,y,z,s,s,s,0,0,0,0x4caf50); I.add('petal',x,y+.5*s,z,s,s*.8,s,r(),r(),0,color); }
export function nameTag(text,color='#8B5CFF'){
  const c=document.createElement('canvas'); c.width=256; c.height=64; const x=c.getContext('2d');
  x.font='700 30px system-ui,-apple-system,Segoe UI,sans-serif'; const w=Math.min(250,x.measureText(text).width+48), l=(256-w)/2;
  x.fillStyle='rgba(11,13,23,.72)'; x.beginPath(); x.roundRect(l,8,w,48,24); x.fill();
  x.fillStyle=color; x.beginPath(); x.arc(l+22,32,8,0,7); x.fill();
  x.fillStyle='#fff'; x.textBaseline='middle'; x.fillText(text,l+36,33);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,transparent:true,fog:false})); s.scale.set(4,1,1); return s;
}
export function glowTexture(color='255,240,170'){
  const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,`rgba(${color},1)`); g.addColorStop(.35,`rgba(${color},.5)`); g.addColorStop(1,`rgba(${color},0)`);
  x.fillStyle=g; x.fillRect(0,0,64,64); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>t*t*(3-2*t);
export const angleDiff=(a,b)=>{ let d=a-b; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return d; };
