// The world of Lantern Town: four island towns joined by bridges.
import * as T from 'three';
import {TAU,rand,pick,between,box,cyl,ball,dome,pill,ring,lathe,lump,gable,prism,sweep,frond,mat,Builder,Cards,clay,foliage,NOISE,U,LEAF,GRASS,FLOWER,BLOSSOM} from './build.js?v=5';

export const polar=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];
const PI=Math.PI, H=PI/2, D=196, SEA=-.6;
const smooth=(a,b,v)=>{ const t=Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t); };

// each town: its place, size, streets (two ring roads + spokes) and its own light
export const TOWNS=[
 {id:'harbour', name:'Lantern Harbour', x:0,z:0,R:67,hill:7,ph:.4,spokes:[0,H,PI,-H],
  sky:{top:'#3d74c0',mid:'#ffb38a',hor:'#ffd6ae',sun:'#ffd9a0',hemi:'#ffe8d8',gnd:'#8fae9a',nTop:'#0b1238',nMid:'#54407e',nHor:'#8a5a80'},
  grass:'#7fbf5a',grass2:'#5fa44c',sand:'#f2d6a0',road:'#dcc096',edge:'#b9966c',stone:'#efdcb8'},
 {id:'blossom', name:'Blossom Hill', x:D,z:0,R:64,hill:10,ph:1.7,spokes:[-H,-H+1.95,-H-1.95],
  sky:{top:'#7aa6ea',mid:'#f8bfdc',hor:'#ffe3ec',sun:'#fff0dd',hemi:'#fff0f6',gnd:'#a8c79a',nTop:'#1a1648',nMid:'#7a4a94',nHor:'#b8719c'},
  grass:'#9ccc72',grass2:'#7db55e',sand:'#f6e2c4',road:'#d9d3cc',edge:'#a39c98',stone:'#ece7df'},
 {id:'frost', name:'Frostpine', x:0,z:-D,R:64,hill:8,ph:3.1,spokes:[0,1.7,-1.7],
  sky:{top:'#2c62b4',mid:'#96cdf0',hor:'#e2f2fd',sun:'#fff2dc',hemi:'#e6f2ff',gnd:'#a9c0dc',nTop:'#07102e',nMid:'#1f3f7c',nHor:'#4d6fa8'},
  grass:'#f1f7fd',grass2:'#d6e6f6',sand:'#d9e6ee',road:'#b9c3d2',edge:'#93a3ba',stone:'#cbd4df'},
 {id:'sun', name:'Sunstone', x:-D,z:0,R:64,hill:4,ph:4.6,spokes:[H,H+1.3,H+2.6,H-2.6,H-1.3],
  sky:{top:'#2f93cf',mid:'#ffd890',hor:'#ffedc0',sun:'#fff0c4',hemi:'#fff4d8',gnd:'#d2a878',nTop:'#120f3c',nMid:'#6a3c78',nHor:'#c07a62'},
  grass:'#ecc684',grass2:'#dfae68',sand:'#f6dda4',road:'#e6b98a',edge:'#b9774f',stone:'#f3d2a4'},
];
const PLAZA=15, RINGS=[20,42], LIMIT=.89;
const wob=(t,a)=>t.R*(1+.045*Math.sin(3*a+t.ph)+.025*Math.sin(5*a+t.ph*2));
function island(t,x,z){
  const lx=x-t.x, lz=z-t.z, r=Math.hypot(lx,lz), k=r/wob(t,Math.atan2(lx,lz));
  if(k>1.25) return -4;
  const d=Math.max(0,1-Math.max(0,r-PLAZA)/(t.R*.9-PLAZA));
  let y=1.7+t.hill*Math.pow(d,1.35);
  if(r>PLAZA) y+=Math.sin(lx*.13+t.ph)*Math.cos(lz*.11)*.55*smooth(PLAZA,PLAZA+12,r)*smooth(1,.8,k);
  return y+(-3.6-y)*smooth(.91,1.13,k);
}
const inside=(t,x,z)=>{ const lx=x-t.x,lz=z-t.z; return Math.hypot(lx,lz)/wob(t,Math.atan2(lx,lz)); };

export const BRIDGES=TOWNS.slice(1).map(t=>{
  const a=Math.atan2(t.x,t.z), hub=TOWNS[0], r0=wob(hub,a)*.84, r1=D-wob(t,a+PI)*.84;
  const [ux,uz]=[Math.sin(a),Math.cos(a)];
  return {town:t,a,r0,r1,ux,uz,h0:island(hub,ux*r0,uz*r0),h1:island(t,ux*r1,uz*r1)};
});
const deck=(b,s)=>b.h0+(b.h1-b.h0)*s+4.4*4*s*(1-s);
function onBridge(x,z,half){ for(const b of BRIDGES){ const along=x*b.ux+z*b.uz, lat=x*b.uz-z*b.ux, s=(along-b.r0)/(b.r1-b.r0); if(s>=0&&s<=1&&Math.abs(lat)<half) return [b,s]; } return null; }
export function townAt(x,z){ let best=TOWNS[0],d=1e9; for(const t of TOWNS){ const k=Math.hypot(x-t.x,z-t.z); if(k<d){d=k;best=t;} } return best; }
export function ground(x,z){ const y=Math.max(island(townAt(x,z),x,z),SEA), b=onBridge(x,z,2.9); return b?Math.max(y,deck(b[0],b[1])):y; }

// ---------- collisions ----------
const grid=new Map(), CELL=8; export const colliders=[];
function solid(x,z,r,top){ const c={x,z,r,top}; colliders.push(c); for(let i=Math.floor((x-r-1)/CELL);i<=Math.floor((x+r+1)/CELL);i++) for(let j=Math.floor((z-r-1)/CELL);j<=Math.floor((z+r+1)/CELL);j++){ const k=i*4096+j; if(!grid.has(k)) grid.set(k,[]); grid.get(k).push(c); } }
export function hit(x,z,pad,y=-1e9){ const l=grid.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL)); if(l) for(const c of l) if(y<c.top&&Math.hypot(x-c.x,z-c.z)<c.r+pad) return true; return false; }
export function free(x,z){ if(onBridge(x,z,2.05)) return true; return inside(townAt(x,z),x,z)<LIMIT&&!hit(x,z,.4); }

// how far a point is from the streets of a town (negative = on a street)
function street(t,lx,lz){
  const r=Math.hypot(lx,lz); let d=r-PLAZA; for(const q of RINGS) d=Math.min(d,Math.abs(r-q)-2.1);
  t.spokes.forEach((a,i)=>{ const [ux,uz]=polar(1,a), al=lx*ux+lz*uz, la=Math.abs(lx*uz-lz*ux); const out=i===0||t.id==='harbour'?t.R:RINGS[1]; if(al>PLAZA-2&&al<out) d=Math.min(d,la-2.1); });
  return d;
}

// every street as a line to follow: its direction at a point, how far left of its centre that point is, and how it bends
let STREETS=null;
const streets=()=>STREETS||(STREETS=[
  ...BRIDGES.map((b,i)=>({id:'b'+i, at(x,z){ const al=x*b.ux+z*b.uz; return al>b.r0-6&&al<b.r1+6?{a:b.a,off:x*b.uz-z*b.ux,bend:0}:null; }})),
  ...TOWNS.flatMap(t=>[
    ...RINGS.map(q=>({id:t.id+q, at(x,z){ const lx=x-t.x, lz=z-t.z, r=Math.hypot(lx,lz); return r>PLAZA&&r<t.R?{a:Math.atan2(lx,lz)+H,off:q-r,bend:1/q}:null; }})),
    ...t.spokes.map((a,i)=>{ const [ux,uz]=polar(1,a), end=i===0||t.id==='harbour'?t.R:RINGS[1]; return {id:t.id+'s'+i, at(x,z){ const lx=x-t.x, lz=z-t.z, al=lx*ux+lz*uz; return al>PLAZA&&al<end?{a,off:lx*uz-lz*ux,bend:0}:null; }}; })])]);
const turnBetween=(a,h)=>Math.atan2(Math.sin(a-h),Math.cos(a-h));
// one street in one direction ('+' or '-'), seen from here
export function along(key,x,z,h){ const c=streets().find(c=>c.id===key.slice(0,-1)), p=c&&c.at(x,z); if(!p) return null; const s=key.endsWith('-'); return {id:key,diff:turnBetween(p.a+(s?PI:0),h),off:s?-p.off:p.off,bend:s?-p.bend:p.bend}; }
// the street under the rider that runs roughly the way they are heading
export function lane(x,z,h){ let best=null, bd=.62; for(const c of streets()){ const p=c.at(x,z); if(!p||Math.abs(p.off)>3.1) continue; for(const k of '+-'){ const l=along(c.id+k,x,z,h); if(Math.abs(l.diff)<bd){ bd=Math.abs(l.diff); best=l; } } } return best; }
// the next street that opens to one side (1 right, -1 left) of the way ahead
export function nextTurn(x,z,h,side,skip,reach=13){
  for(let d=-4;d<=reach;d+=.5){ const px=x+Math.sin(h)*d, pz=z+Math.cos(h)*d;
    for(const c of streets()){ if(skip&&c.id===skip.slice(0,-1)) continue; const p=c.at(px,pz); if(!p||Math.abs(p.off)>.5) continue;
      for(const k of '+-'){ const l=along(c.id+k,px,pz,h), t=-side*l.diff, a=h+l.diff; if(t>.5&&t<2.5&&c.at(px+Math.sin(a)*9,pz+Math.cos(a)*9)) return c.id+k; } } }
  return null; }

// ---------- ground: each island has a painted map ----------
function paint(t){
  const S=1024, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), span=t.R*2.4, k=S/span, P=v=>(v/span+.5)*S;
  x.fillStyle=t.sand; x.fillRect(0,0,S,S);
  const shape=(m)=>{ x.beginPath(); for(let i=0;i<=90;i++){ const a=i/90*TAU, r=wob(t,a)*(m+.012*Math.sin(a*17)+.01*Math.sin(a*29)); const [px,pz]=polar(r,a); i?x.lineTo(P(px),P(pz)):x.moveTo(P(px),P(pz)); } x.closePath(); };
  shape(.93); x.fillStyle=t.edge; x.globalAlpha=.25; x.fill(); x.globalAlpha=1; shape(.905); x.fillStyle=t.grass; x.fill(); x.save(); x.clip();
  for(let i=0;i<620;i++){ const [px,pz]=polar(Math.sqrt(rand())*t.R,rand()*TAU); x.globalAlpha=.05+rand()*.13; x.fillStyle=rand()<.55?t.grass2:(t.id==='frost'?'#ffffff':t.id==='sun'?'#f8dc9c':'#b5dc78'); x.beginPath(); x.ellipse(P(px),P(pz),(1+rand()*6)*k,(1+rand()*3)*k,rand()*3,0,TAU); x.fill(); }
  for(let i=0;i<5200;i++){ const [px,pz]=polar(Math.sqrt(rand())*t.R,rand()*TAU); x.globalAlpha=.16+rand()*.25; x.fillStyle=rand()<.5?t.grass2:'#fffbe0'; const s=.8+rand()*1.6; x.fillRect(P(px),P(pz),s,s*1.7); }
  x.restore();
  x.globalAlpha=1;
  const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=8; return {tex,span};
}
function land(scene,t){
  const {tex,span}=paint(t), RN=58, AN=120, pos=[],uv=[],idx=[];
  for(let i=0;i<=RN;i++) for(let j=0;j<=AN;j++){ const a=j/AN*TAU, r=wob(t,a)*1.17*(i/RN), [lx,lz]=polar(r,a); pos.push(t.x+lx,island(t,t.x+lx,t.z+lz),t.z+lz); uv.push(lx/span+.5,.5-lz/span); }
  for(let i=0;i<RN;i++) for(let j=0;j<AN;j++){ const a=i*(AN+1)+j,b=a+AN+1; idx.push(a,b,a+1,a+1,b,b+1); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  const m=new T.MeshLambertMaterial({map:tex}), col=h=>({value:new T.Color(h)}), sp=[0,1,2,3,4].map(i=>{ const s=t.spokes[i]; return s===undefined?new T.Vector3(0,1,0):new T.Vector3(...polar(1,s),i===0||t.id==='harbour'?t.R*.9:RINGS[1]); });
  // streets are drawn by the shader, stone by stone, so they stay sharp right under the wheels
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{nz:NOISE,ctr:{value:new T.Vector2(t.x,t.z)},sp:{value:sp},cRoad:col(t.road),cEdge:col(t.edge),cStone:col(t.stone),cAcc:col({harbour:'#d98a62',blossom:'#eda3bb',frost:'#8fabd0',sun:'#4ba6a8'}[t.id]),cDrift:col(t.grass),drift:{value:{harbour:0,blossom:0,frost:.9,sun:.75}[t.id]},petals:{value:t.id==='blossom'?1:0}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vW; uniform vec2 ctr; uniform vec3 sp[5]; uniform vec3 cRoad,cEdge,cStone,cAcc,cDrift; uniform float drift,petals;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} uniform sampler2D nz; float vn(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(nz,(i+f*f*(3.-2.*f)+.5)/64.).r;}
vec4 arc(float r,float a,float h,float len){float row=floor(r/h),R=(row+.5)*h,n=max(5.,floor(6.28318*R/len)),u=a/6.28318*n+row*.5+n;return vec4((fract(u)-.5)*6.28318*R/n,(fract(r/h)-.5)*h,mod(floor(u),n)+row*61.,6.28318*R/n);}`)
     .replace('#include <map_fragment>',`#include <map_fragment>
vec2 p=vW-ctr; vec2 pr=mat2(.8,.6,-.6,.8)*vW; float r=length(p),a=atan(p.x,p.y),wide=max(length(dFdx(vW)),length(dFdy(vW)));
diffuseColor.rgb*=.92+.16*(vn(pr*2.3)*.5+vn(pr*7.)*.5);
float dp=r-15.,dr=min(abs(r-20.),abs(r-42.))-2.1,ds=9.;vec2 along=vec2(0.);
for(int i=0;i<5;i++){float al=dot(p,sp[i].xy),la=p.x*sp[i].y-p.y*sp[i].x,q=abs(la)-2.1;if(al>12.&&al<sp[i].z&&q<ds){ds=q;along=vec2(al,la);}}
float d=min(min(dp,dr),ds);
if(d<.35){ vec4 c; float hh; if(dp<0.){c=arc(r,a,.95,1.25);hh=.95;}else if(dr<0.){c=arc(r,a,.7,1.05);hh=.7;}else{float row=floor(along.x/.74),u=along.y/1.06+.5*mod(row,2.)+20.;c=vec4((fract(u)-.5)*1.06,(fract(along.x/.74)-.5)*.74,floor(u)+row*17.,1.06);hh=.74;}
 float id=h2(vec2(c.z,c.z*.37+3.)),fw=clamp(wide,.008,.4);vec2 q=abs(c.xy)-(vec2(c.w,hh)*.5-.13);float e=length(max(q,0.))+min(max(q.x,q.y),0.)-.085,m=mix(smoothstep(fw,-fw,e),.86,smoothstep(.1,.35,wide));
 vec3 st=mix(cRoad,cStone,id*id*.9+.05);st=mix(st,mix(cRoad,cEdge,.55),step(.86,h2(vec2(id*91.,2.)))*.7); if(dp<0.&&(abs(r-7.6)<.475||abs(r-13.8)<.475))st=mix(cAcc,cStone,id*.3);
 st*=.95+.09*smoothstep(0.,-.22,e)+.07*(vn(vW*9.)-.5); vec3 rc=mix(mix(cEdge,cRoad,.45),st,m);
 float kerb=smoothstep(fw,-fw,abs(d+.16)-.14); rc=mix(rc,cStone*.97,kerb); rc=mix(rc,cDrift,drift*smoothstep(.56,.74,vn(vW*.32)*.7+vn(vW*1.7)*.3));
 diffuseColor.rgb=mix(diffuseColor.rgb*mix(.82,1.,clamp(d*3.,0.,1.)),rc,smoothstep(fw*.6,-fw*.6,d)); }
if(petals>.5){vec2 g=floor(vW*2.6),f=fract(vW*2.6)-.5;float k=h2(g);f-=vec2(h2(g+7.)-.5,h2(g+3.)-.5)*.6;float an=k*40.;f=mat2(cos(an),sin(an),-sin(an),cos(an))*f;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.55,.7),vec3(1.,.8,.87),k*3.-2.),step(.66,k)*smoothstep(.03+wide,.0,length(f*vec2(1.,1.7))-.13)*smoothstep(.5,.1,wide));}`); };
  const mesh=new T.Mesh(g,m); mesh.receiveShadow=true; mesh.renderOrder=1; scene.add(mesh);
}

// ---------- houses ----------
const doorAndSteps=(p,z,col,trim)=>{ p(box(1.12,2,.16,.07),trim,0,1,z); p(box(.88,1.82,.14,.06),col,0,.95,z+.06); p(cyl(.44,.44,.14,14),col,0,1.84,z+.06,{r:[H,0,0]}); p(ball(6),'#ffd777',.28,.98,z+.17,{s:.06}); p(box(1.5,.2,.7,.06),'#cdbfae',0,.02,z+.42); };
function win(p,x,y,z,L,o={}){
  const w=o.w||.78,h=o.h||.92,f=o.frame||'#fff4dc',g={r:[0,o.ry||0,0]}, c=Math.cos(o.ry||0), s=Math.sin(o.ry||0), q=(geo,col,dx,dy,dz,e)=>p(geo,col,x+dx*c+dz*s,y+dy,z-dx*s+dz*c,Object.assign({},g,e));
  q(box(w+.24,h+.24,.12,.05),f,0,0,0); q(box(w,h,.1,.03),'#7f9fb0',0,0,.04,{lamp:L}); q(box(.06,h,.05,.01),f,0,0,.1); q(box(w,.06,.05,.01),f,0,.06,.1);
  if(o.shut) for(const k of [-1,1]) q(box(.34,h+.12,.08,.03),o.shut,k*(w/2+.3),0,.03);
  if(o.flowers){ q(box(w+.3,.2,.3,.05),'#a96f4a',0,-h/2-.2,.16); for(let i=0;i<4;i++) q(lump(1,1),pick(['#ff7d92','#ffd25e','#ffffff','#ff9f56']),-w/2+.1+i*w/3.6,-h/2-.03,.2,{s:.14}); }
}
function harbourHouse(b,base,L){
  const p=b.at(base), wall=pick(['#fff1d2','#ffd9bb','#cfe6d2','#ffe5b0','#d3e4ee','#f9cfc4']), roof=pick(['#e2614c','#f08a45','#4d86b8','#c9505c','#5a9a8a']), trim='#8c5c40', w=between(4,4.9), two=rand()<.45, h=two?4.5:2.9, d=4.1, shut=pick(['#4f8f88','#d9644f','#5b7fb5','#e0a03f']);
  p(box(w+.3,2.2,d+.3,.12),'#bcae9c',0,-.95,0); p(box(w,h,d,.14),wall,0,h/2,0,{shade:.16});
  for(const x of [-1,1]) for(const z of [-1,1]) p(box(.24,h,.24,.05),trim,x*(w/2-.02),h/2,z*(d/2-.02));
  if(two){ p(box(w+.16,.22,d+.16,.05),trim,0,2.55,0); }
  const side=rand()<.5, rh=between(1.9,2.4);
  if(side){ p(prism(w-.1,rh*.95,d-.1),wall,0,h-.02,0); p(gable(w+1,rh,d+.9),roof,0,h-.12,0,{shade:.12}); for(const k of [-1,1]) for(let i=1;i<5;i++){ const t=i/5; p(box(.16,.09,d+.94,.03),roof,k*(w+1)/2*(1-t),h-.12+rh*Math.pow(t,1.18)+.2,0,{shade:-.12}); } p(box(.26,.22,d+1,.07),'#fff1d8',0,h+rh+.12,0); win(p,0,h+.72,d/2,L,{w:.6,h:.62}); }
  else { p(prism(d-.1,rh*.95,w-.1),wall,0,h-.02,0,{r:[0,H,0]}); p(gable(d+1,rh,w+.9),roof,0,h-.12,0,{r:[0,H,0],shade:.12}); for(const k of [-1,1]) for(let i=1;i<5;i++){ const t=i/5; p(box(w+.94,.09,.16,.03),roof,0,h-.12+rh*Math.pow(t,1.18)+.2,k*(d+1)/2*(1-t),{shade:-.12}); } p(box(w+1,.22,.26,.07),'#fff1d8',0,h+rh+.12,0);
    const dz=d*.29; p(box(1.15,1,1.2,.06),wall,0,h+.72,dz); p(gable(1.6,.62,1.6,.12),roof,0,h+1.18,dz+.05); win(p,0,h+.75,dz+.6,L,{w:.5,h:.55}); }
  const cx=w*.27; p(box(.62,1.9,.62,.07),'#c98468',cx,h+rh*.72,-d*.18); p(box(.8,.2,.8,.05),'#a8644c',cx,h+rh*.72+.95,-d*.18); p(cyl(.15,.18,.35,8),'#d9825c',cx,h+rh*.72+1.2,-d*.18);
  doorAndSteps(p,d/2,shut,trim);
  for(const k of [-1,1]){ win(p,k*w*.32,1.5,d/2,L,{shut:two?null:0,flowers:true}); if(two){ win(p,k*w*.3,3.45,d/2,L,{shut}); } win(p,k*w/2,1.6,-.3,L,{ry:k*H}); }
  // striped awning over the door
  for(let i=0;i<6;i++) p(box(.31,.08,1.05,.03),i%2?'#fff6e2':roof,-.78+i*.312,2.5,d/2+.5,{r:[.42,0,0]});
  if(rand()<.5){ p(cyl(.36,.3,.75,12),'#a8714a',w/2-.35,.36,d/2+.62); p(ring(.36,.04,12),'#6f5140',w/2-.35,.5,d/2+.62,{r:[H,0,0]}); } else { p(box(.8,.5,.6,.05),'#c08a58',-w/2+.4,.28,d/2+.6); for(let i=0;i<4;i++) p(ball(7),pick(['#ff8f4f','#e8574a','#9fcf5a']),-w/2+.18+i*.15,.58,d/2+.55+(i%2)*.12,{s:.13}); }
}
function blossomHouse(b,base,L){
  const p=b.at(base), wood='#8a4b3c', wall=pick(['#fff8ee','#fdeee2','#f6f1ea']), roof=pick(['#4a6690','#5f7f9e','#4f8a86','#7a5f92']), w=between(4.3,5), d=4, two=rand()<.4, h=2.7;
  p(box(w+.9,1.9,d+.9,.12),'#b9b2ac',0,-.72,0); p(box(w+.7,.2,d+.7,.05),'#c98a5c',0,.3,0);
  const floor=(y,s)=>{ const W=w*s, De=d*s; p(box(W,h,De,.08),wall,0,y+h/2,0,{shade:.12});
    for(const x of [-1,-.36,.36,1]) for(const z of [-1,1]) p(box(.2,h,.2,.04),wood,x*W/2,y+h/2,z*De/2); for(const y2 of [.12,h-.12]) for(const z of [-1,1]) p(box(W+.2,.18,.2,.04),wood,0,y+y2,z*De/2);
    for(const k of [-1,1]){ const x=k*W*.34; p(box(W*.26,1.35,.08,.03),'#efe2c4',x,y+1.45,De/2+.03,{lamp:L}); for(let i=-1;i<=1;i++){ p(box(.05,1.35,.05,.01),wood,x+i*W*.085,y+1.45,De/2+.09); p(box(W*.26,.05,.05,.01),wood,x,y+1.45+i*.42,De/2+.09); }
      p(box(.08,1.2,De*.45,.03),'#efe2c4',k*(W/2+.02),y+1.5,0,{lamp:L}); for(let i=-1;i<=1;i++) p(box(.05,1.2,.05,.01),wood,k*(W/2+.08),y+1.5,i*De*.12); }
    p(sweep(W+2.1,De+2.1,1.55*s+.35,.16,.55),roof,0,y+h-.12,0,{shade:.22}); p(box(W*.4,.24,.3,.08),'#e9d3a2',0,y+h+1.5*s+.28,0); };
  floor(.38,1); if(two){ floor(.38+h+1.05,.66); }
  p(ring(.82,.11,20),wood,0,1.55,d/2+.06); p(cyl(.8,.8,.07,20),'#7d3f3b',0,1.55,d/2+.04,{r:[H,0,0]}); p(box(.05,1.5,.05,.01),'#e9d3a2',0,1.55,d/2+.1); p(box(1.5,.18,.9,.05),'#c2bab2',0,.12,d/2+.75);
  for(const k of [-1,1]){ const x=k*(w/2+.55), y=h+.02, z=d/2+.7; p(cyl(.015,.015,.4,4),'#5d3a32',x,y+.25,z); p(lathe('paper',[[0,-.36],[.15,-.34],[.3,-.18],[.33,0],[.3,.18],[.15,.34],[0,.36]],10),'#ff8d77',x,y-.25,z,{lamp:L}); p(cyl(.14,.14,.07,8),'#4d3a3a',x,y+.12,z); }
  p(cyl(.3,.24,.5,10),'#6d8fb0',-w/2-.05,.62,d/2+.55); p(lump(2,1),'#ff9fbe',-w/2-.05,1.05,d/2+.55,{s:.36});
}
function frostHouse(b,base,L){
  const p=b.at(base), log=pick(['#9b6644','#a8734c','#8a5a42']), dark='#6b4434', w=between(4.4,5.1), d=4.4, h=2.3, rh=between(3.1,3.7), paint2=pick(['#d95c50','#4c86a8','#5e9a78','#e3a448']);
  p(box(w+.4,2.1,d+.4,.14),'#8c97a8',0,-.9,0);
  for(let i=0;i<6;i++){ const y=.2+i*.4; for(const z of [-1,1]) p(cyl(.22,.22,w+.6,8),i%2?log:'#b27c55',0,y,z*(d/2-.12),{r:[0,0,H]}); for(const x of [-1,1]) p(cyl(.22,.22,d+.5,8),i%2?log:'#b27c55',x*(w/2-.12),y+.12,0,{r:[H,0,0]}); }
  p(box(w-.3,h,d-.3,.05),dark,0,h/2,0); p(prism(w-.2,rh*.94,d-.25),log,0,h-.05,0);
  for(let i=1;i<6;i++) p(box((w-.3)*(1-i/6.2),.08,.1,.02),dark,0,h+rh*.94*i/6.2-.05,d/2-.1);
  p(gable(w+1.7,rh+.35,d+1.2,.16),dark,0,h-.42,0); p(gable(w+1.5,rh+.35,d+1.35,.36),'#fafdff',0,h-.3,0,{shade:.1});
  for(let i=0;i<9;i++){ const k=i%2?1:-1; p(cyl(.05,.004,between(.25,.6),5),'#d5ecfb',k*(w+1.4)/2,h-.5,-d/2-.4+i*.62); }
  for(const k of [-1,1]) p(lump(3+k,1),'#ffffff',k*(w/2+.6),-.05,between(-1,1),{s:[.75,.5,1.4]});
  p(box(.75,2.6,.75,.08),'#9aa3b2',-w*.24,h+rh*.8,-d*.2); p(box(.95,.28,.95,.1),'#ffffff',-w*.24,h+rh*.8+1.38,-d*.2);
  doorAndSteps(p,d/2+.1,paint2,'#f3e3c6'); p(ring(.26,.08,14),'#4f8f5f',0,1.35,d/2+.28); for(let i=0;i<4;i++) p(ball(6),'#e2564c',Math.cos(i*H)*.26,1.35+Math.sin(i*H)*.26,d/2+.36,{s:.05});
  for(const k of [-1,1]){ win(p,k*w*.33,1.35,d/2+.12,L,{shut:paint2,h:.8,w:.66}); win(p,k*(w/2+.1),1.4,0,L,{ry:k*H}); p(box(.95,.1,.16,.04),'#ffffff',k*w*.33,.9,d/2+.3); }
  win(p,0,h+1.15,d/2-.06,L,{w:.7,h:.9});
  p(box(1.3,.7,.55,.06),dark,w/2-.4,.3,d/2+.75); for(let i=0;i<5;i++) p(cyl(.16,.16,.7,7),'#d8a673',w/2-.85+i*.24,.72,d/2+.75,{r:[H,0,0]});
}
function sunHouse(b,base,L){
  const p=b.at(base), wall=pick(['#f6d9ac','#f3c99a','#fbe6c4','#eebc92']), acc=pick(['#2f9aa0','#e0694c','#3f78b5','#e8a13c']), w=between(4,4.9), d=4.3, h=between(3,3.8), kind=rand();
  p(box(w+.3,2,d+.3,.2),'#cf9d70',0,-.85,0); p(box(w,h,d,.26),wall,0,h/2,0,{shade:.18}); p(box(w+.24,.34,d+.24,.12),wall,0,h+.02,0,{shade:-.06});
  if(kind<.45){ p(cyl(w*.38,w*.4,.45,18),wall,0,h+.35,0); p(dome(18),acc,0,h+.55,0,{s:[w*.38,w*.4,w*.38]}); p(cyl(.05,.05,.8,5),'#f2c864',0,h+.55+w*.4+.3,0); p(ball(8),'#f2c864',0,h+.55+w*.4+.55,0,{s:.17}); }
  else { const uw=w*.58, x=w*.17*(rand()<.5?-1:1); p(box(uw,2.1,d*.62,.2),wall,x,h+1.1,-.45,{shade:.12}); p(box(uw+.2,.28,d*.62+.2,.1),wall,x,h+2.15,-.45); win(p,x,h+1.2,-.45+d*.31,L,{frame:acc,w:.6,h:.9}); if(kind>.72) p(dome(14),acc,x,h+2.2,-.45,{s:[uw*.4,uw*.42,uw*.4]});
    for(let i=0;i<3;i++) p(box(.55,.05,.8,.02),pick(['#e0694c','#2f9aa0','#fff3d6','#e8a13c']),-x*1.6+(i-1)*.5,h+.35,d/2-.55); }
  for(let i=0;i<5;i++) p(cyl(.07,.07,.5,6),'#8d5a3c',-w*.36+i*w*.18,h-.45,d/2+.12,{r:[H,0,0]});
  p(box(1.3,1.55,.14,.05),acc,0,.85,d/2+.02); p(cyl(.65,.65,.14,18),acc,0,1.62,d/2+.02,{r:[H,0,0]}); p(box(.94,1.5,.14,.04),'#7c4a34',0,.78,d/2+.07); p(cyl(.47,.47,.14,16),'#7c4a34',0,1.55,d/2+.07,{r:[H,0,0]}); p(box(1.5,.16,.7,.05),'#d9ad80',0,.06,d/2+.45);
  for(const k of [-1,1]){ const x=k*w*.33; p(box(.62,.9,.1,.04),acc,x,1.7,d/2+.02); p(cyl(.31,.31,.1,14),acc,x,2.15,d/2+.02,{r:[H,0,0]}); p(box(.44,.86,.1,.03),'#a4774f',x,1.68,d/2+.06,{lamp:L}); p(cyl(.22,.22,.1,12),'#a4774f',x,2.12,d/2+.06,{r:[H,0,0],lamp:L}); win(p,k*w/2,1.8,0,L,{ry:k*H,frame:acc,w:.6}); }
  const a=rand()<.5?-1:1; for(let i=0;i<7;i++) p(box(.3,.07,1.5,.03),i%2?'#fff5dd':acc,a*w*.02-.9+i*.3,2.68,d/2+.75,{r:[.3,0,0]}); for(const k of [-1,1]) p(cyl(.05,.05,2.5,6),'#8d5a3c',k*1.05,1.2,d/2+1.4);
  p(lathe('pot',[[0,0],[.22,0],[.36,.25],[.34,.5],[.17,.68],[.23,.78]],12),pick(['#c9683f','#2f9aa0','#e0a050']),a*(w/2-.2),0,d/2+.55); p(lathe('pot',[[0,0],[.22,0],[.36,.25],[.34,.5],[.17,.68],[.23,.78]],12),'#d98a55',a*(w/2+.35),0,d/2+.4,{s:.7});
}
const HOUSE={harbour:harbourHouse,blossom:blossomHouse,frost:frostHouse,sun:sunHouse};

// ---------- trees and plants ----------
function leafyTree(b,c,x,y,z,s,blossom){
  const p=b.at(mat(x,y,z,rand()*TAU,0,0,s)), core=blossom?'#ee9dbb':'#8cc05c', dark=blossom?'#e27a9f':pick(['#4f9a4e','#5fa348','#73a544']), light=blossom?'#ffd3e2':pick(['#cdf07c','#b4e676','#e2ee8c']), tile=blossom?BLOSSOM:LEAF, bark=blossom?'#6e4a48':'#8a5d40';
  p(cyl(.17,.34,2.4,8),bark,0,1.1,0,{r:[.05,0,.04]}); p(cyl(.09,.16,1.5,6),bark,.45,2.3,0,{r:[0,0,-.75]}); p(cyl(.08,.15,1.4,6),bark,-.4,2.35,.2,{r:[.3,0,.7]});
  for(const [ox,oy,oz,r] of [[0,3.5,0,1.5],[1.05,2.9,.25,1.02],[-.95,3,.45,1.05],[.05,2.95,-1,.95]]){ p(lump(1,1),core,ox,oy,oz,{s:[r*.62,r*.54,r*.62],sway:.3,shade:.2}); c.crown(x+ox*s,y+oy*s,z+oz*s,r*s,r*.85*s,r>1.2?58:34,1.3*s*(r>1.2?1.1:.95),tile,dark,light); }
}
function pine(b,x,y,z,s,snow=true,lamp){
  const p=b.at(mat(x,y,z,rand()*TAU,0,0,s)), g=pick(['#2f6b62','#3a7a66','#2b5f63']);
  p(cyl(.16,.26,1.2,7),'#6b4a3a',0,.5,0);
  const skirt=(i,n)=>lathe('pine',[[1,-.12],[.93,0],[.55,.42],[.24,.8],[0,1.1]],11);
  for(let i=0;i<4;i++){ const r=1.75-i*.4, y2=1+i*.95; p(skirt(),g,0,y2,0,{s:[r,1.5-i*.12,r],r:[0,i*.5,0],sway:.25,shade:.3}); if(snow) p(skirt(),'#fbfdff',0,y2+.24,0,{s:[r*.8,1.36-i*.11,r*.8],r:[0,i*.5+.3,0],sway:.25,shade:.12}); }
}
function palm(b,x,y,z,s){
  const p=b.at(mat(x,y,z,rand()*TAU,0,0,s)); let px=0,py=0; for(let i=0;i<8;i++){ const a=i*.055; p(cyl(.2-i*.011,.24-i*.011,.62,8),i%2?'#b5825a':'#a57350',px,py+.3,0,{r:[0,0,-a]}); px+=Math.sin(a)*.56; py+=Math.cos(a)*.56; }
  for(let i=0;i<9;i++) p(frond(),i%2?'#5fa84e':'#7dbf58',px,py+.05,0,{r:[i%3*.16-.1,i*TAU/9,0],sway:.7}); for(let i=0;i<3;i++) p(ball(7),'#8a5a38',px+Math.cos(i*2)*.22,py-.1,Math.sin(i*2)*.22,{s:.17});
}
function cactus(b,x,y,z,s){ const p=b.at(mat(x,y,z,rand()*TAU,0,0,s)), g='#5f9f62'; p(pill(.32,1.6,10),g,0,1,0); p(pill(.18,.5,8),g,.55,1.25,0); p(cyl(.17,.17,.5,8),g,.35,1,0,{r:[0,0,H]}); p(pill(.16,.35,8),g,-.5,1.55,0); p(cyl(.15,.15,.4,8),g,-.3,1.35,0,{r:[0,0,H]}); p(lump(1,1),'#ff7d9c',0,2.2,0,{s:.17}); }
const rock=(b,x,y,z,s,col)=>b.add(null,lump(Math.floor(rand()*4),1,.24),col,x,y+s*.2,z,{r:[0,rand()*TAU,0],s:[s,s*.7,s*.9],shade:.2});

// ---------- street furniture ----------
function lampPost(b,base,L,t){
  const p=b.at(base), m=t.id==='sun'?'#8a5a3c':t.id==='blossom'?'#7d3f3b':'#3f4d5c';
  p(cyl(.3,.38,.3,10),m,0,.12,0); p(cyl(.07,.11,2.6,8),m,0,1.4,0); p(ball(8),m,0,1.1,0,{s:.14}); p(ring(.26,.035,12,PI),m,.0,2.72,0); p(cyl(.34,.2,.14,8),m,0,2.74,0);
  p(cyl(.36,.26,.66,6),'#f3ead2',0,3.14,0,{lamp:L}); for(let i=0;i<6;i++){ const a=i*TAU/6+TAU/12; p(box(.04,.7,.04,.01),m,Math.sin(a)*.32,3.14,Math.cos(a)*.32,{r:[0,a,0]}); }
  p(cyl(.05,.48,.34,6),t.id==='frost'?'#ffffff':m,0,3.64,0); p(ball(7),m,0,3.86,0,{s:.09});
}
function bench(p,x,z,a,col){ const c=Math.cos(a),s=Math.sin(a), q=(g,k,dx,y,dz,o={})=>p(g,k,x+dx*c+dz*s,y,z-dx*s+dz*c,{r:[o.x||0,a,0]}); for(let i=0;i<3;i++) q(box(1.7,.08,.16,.03),col,0,.5,-.2+i*.2); for(let i=0;i<2;i++) q(box(1.7,.16,.07,.03),col,0,.78+i*.22,-.36); for(const k of [-1,1]) q(box(.1,.95,.5,.03),'#4b5563',k*.7,.42,-.1); }
function signTexture(text,bg,fg){ const c=document.createElement('canvas'); c.width=512; c.height=128; const x=c.getContext('2d'); x.fillStyle=bg; x.fillRect(0,0,512,128); x.strokeStyle=fg; x.globalAlpha=.5; x.lineWidth=5; x.strokeRect(12,12,488,104); x.globalAlpha=1; x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle'; let s=62; do{ x.font=`800 ${s}px system-ui,sans-serif`; s-=3; }while(x.measureText(text).width>440); x.fillText(text,256,68); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; }
function board(scene,text,x,y,z,ry,w,bg='#fff1d2',fg='#6b3f2c'){ const m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshStandardMaterial({map:signTexture(text,bg,fg),roughness:.8,emissive:'#ffffff',emissiveIntensity:.22})); m.material.emissiveMap=m.material.map; m.position.set(x,y,z); m.rotation.y=ry; scene.add(m); }

export function buildWorld(scene){
  const solidB=new Builder(44), cards=new Cards(44), tufts=new Cards(33), lamps=[], moving=[], halos=[], movers={}, spots=[];
  const y=(t,lx,lz)=>island(t,t.x+lx,t.z+lz);

  TOWNS.forEach((t,ti)=>{
    land(scene,t);
    const place=(r,a)=>{ const [lx,lz]=polar(r,a); return [lx,lz,t.x+lx,y(t,lx,lz),t.z+lz]; };
    const clear=(lx,lz,m)=>street(t,lx,lz)>m&&!hit(t.x+lx,t.z+lz,m);
    // ----- lanterns: 4 on the inner street, 8 on the outer one, never on a crossing
    const mine=[], put=(r,a)=>{ let k=0; while(t.spokes.some(s=>Math.abs(Math.atan2(Math.sin(a-s),Math.cos(a-s)))*r<4.6)&&k++<20) a+=.045; const [lx,lz,x,yy,z]=place(r,a), i=lamps.length; lamps.push({i,x,y:yy+3.14,z,town:t,a,r,lit:false,age:0}); mine.push(lamps[i]); lampPost(solidB,mat(x,yy,z,a),i,t); solid(x,z,.28,yy+3.6); };
    for(let i=0;i<4;i++) put(22.9,t.ph+i*TAU/4); for(let i=0;i<8;i++) put(i%2?39:45,t.ph+.3+i*TAU/8);
    t.lamps=mine;
    const nearLamp=(x,z)=>mine.reduce((b,l)=>Math.hypot(l.x-x,l.z-z)<Math.hypot(b.x-x,b.z-z)?l:b).i;
    // ----- houses face their street
    for(const [r,n,out] of [[27.3,8,1],[36,9,0],[49,13,1]]) for(let i=0;i<n;i++){
      const a=t.ph*1.3+(i+(rand()-.5)*.22)*TAU/n, [lx,lz,x,yy,z]=place(r,a);
      if(inside(t,x,z)>.87||t.spokes.some(s=>{ const [ux,uz]=polar(1,s); return lx*ux+lz*uz>0&&Math.abs(lx*uz-lz*ux)<5.1; })||hit(x,z,3.1)) continue;
      const ry=(out?a+PI:a)+(rand()-.5)*.12, low=Math.min(yy,y(t,lx+Math.sin(ry)*2.2,lz+Math.cos(ry)*2.2))+.12;
      HOUSE[t.id](solidB,mat(x,low,z,ry),nearLamp(x,z)); solid(x,z,2.85,low+7);
    }
    landmark[t.id]({t,p:solidB.at(mat(t.x,y(t,0,0),t.z)),b:solidB,cards,scene,moving,halos,movers,place,L:mine[0].i});
    // ----- trees
    for(let i=0,made=0;i<240&&made<(t.id==='sun'?26:34);i++){ const [lx,lz,x,yy,z]=place(16+Math.sqrt(rand())*42,rand()*TAU); if(inside(t,x,z)>.88||!clear(lx,lz,1.35)) continue; made++; const s=between(.85,1.3);
      if(t.id==='harbour') leafyTree(solidB,cards,x,yy,z,s,false); else if(t.id==='blossom') leafyTree(solidB,cards,x,yy,z,s,rand()<.82); else if(t.id==='frost') pine(solidB,x,yy,z,s*1.1); else rand()<.62?palm(solidB,x,yy,z,s):cactus(solidB,x,yy,z,s); solid(x,z,.5*s,yy+5*s); }
    // ----- small plants
    const tuft={harbour:['#7fc254','#a4d76a','#5fa84a'],blossom:['#8fcf6a','#b9e07f'],frost:['#cfe3f3','#b7d2e8'],sun:['#d9b45f','#c79f4d']}[t.id], fl={harbour:['#ffffff','#ffc36b','#ff9fb0','#c7a8ff'],blossom:['#ffffff','#ffb3cf','#ffd9e6']}[t.id];
    for(let i=0;i<(t.id==='sun'||t.id==='frost'?200:760);i++){ const [lx,lz,x,yy,z]=place(15+Math.sqrt(rand())*45,rand()*TAU), k=street(t,lx,lz); if(k<.25||inside(t,x,z)>.9||hit(x,z,.1)) continue; const s=between(.55,1.05);
      if(fl&&rand()<.3) tufts.tuft(x,yy,z,s*1.05,s*.95,FLOWER,pick(fl)); else tufts.tuft(x,yy,z,s*1.2,s*.8,GRASS,pick(tuft)); }
    for(let i=0;i<34;i++){ const a=rand()*TAU, [lx,lz,x,yy,z]=place(wob(t,a)*between(.9,1.0),a); if(onBridge(x,z,4.5)) continue; rock(solidB,x,yy,z,between(.35,1.3),t.id==='frost'?'#dce8f4':t.id==='sun'?'#d99a66':'#c9bba6'); }
    // ----- fences and benches along the inner street
    for(let i=0;i<5;i++){ const a=t.ph+1+i*TAU/5, [lx,lz,x,yy,z]=place(17.2,a); if(t.spokes.some(s=>Math.abs(Math.atan2(Math.sin(a-s),Math.cos(a-s)))<.24)) continue; bench(solidB.at(mat(x,yy,z)),0,0,a+PI,pick(['#c98a5c','#d9644f','#4f8f88'])); solid(x,z,.75,yy+1); }
    spots.push(...mine);
  });

  // ---------- bridges ----------
  const lights=[];
  for(const b of BRIDGES){
    const len=b.r1-b.r0, ry=b.a, n=Math.round(len/.82), wood=b.town.id==='frost'?['#a9785a','#b98a68']:b.town.id==='blossom'?['#c4573f','#d06a4e']:b.town.id==='sun'?['#d9a878','#e6bb8c']:['#b58257','#c4925f'];
    const at=(s,lat)=>[b.ux*(b.r0+len*s)+b.uz*lat, b.uz*(b.r0+len*s)-b.ux*lat], tilt=s=>-Math.atan2(deck(b,Math.min(1,s+.01))-deck(b,Math.max(0,s-.01)),len*.02);
    for(let i=0;i<n;i++){ const s=(i+.5)/n,[x,z]=at(s,0); solidB.add(null,box(5.5,.2,.76,.05),wood[i%2],x,deck(b,s)-.1,z,{r:[tilt(s),ry,0]}); }
    const m=Math.round(len/4.4); for(let i=0;i<=m;i++){ const s=i/m; for(const k of [-1,1]){ const [x,z]=at(s,k*2.62), yy=deck(b,s); solidB.add(null,box(.26,1.35,.26,.06),wood[0],x,yy+.5,z,{r:[0,ry,0],shade:.2}); solidB.add(null,ball(7),'#ffd98a',x,yy+1.3,z,{s:.17,lamp:99}); halos.push([x,yy+1.3,z,1.5]); lights.push(1);
        if(i<m){ const s2=(i+.5)/m,[x2,z2]=at(s2,k*2.62); for(const h of [.95,.5]) solidB.add(null,box(.12,.12,len/m,.04),wood[1],x2,deck(b,s2)+h,z2,{r:[tilt(s2),ry,0]}); } }
      if(i&&i<m&&i%3===0) for(const k of [-1,1]){ const [x,z]=at(s,k*1.9), yy=deck(b,s); solidB.add(null,cyl(.5,.75,yy+4.5,10),'#a99f94',x,(yy-4.5)/2-.2,z); } }
    // gates with the town's name at both ends
    for(const [s,text,dir] of [[.04,b.town.name,PI],[.96,b.town.name,PI],[.94,'Lantern Harbour',0]]){ const [x,z]=at(s,0), yy=deck(b,s); if(s!==.94){ for(const k of [-1,1]){ const [gx,gz]=at(s,k*2.75); solidB.add(null,cyl(.2,.28,8.4,10),wood[0],gx,yy+4,gz); solidB.add(null,ball(8),'#ffd98a',gx,yy+8.45,gz,{s:.36,lamp:99}); halos.push([gx,yy+8.45,gz,2.6]); } solidB.add(null,box(6.6,.34,.34,.1),wood[1],x,yy+7.95,z,{r:[0,ry,0]}); }
      const [sx,sz]=at(s===.94?.96:s, 0), off=dir===PI?-.24:.24; board(scene,text,sx+b.ux*off,deck(b,s===.94?.96:s)+7.1,sz+b.uz*off,ry+dir,4.4); if(s!==.94) solidB.add(null,box(4.7,1.35,.3,.08),wood[0],x,yy+7.1,z,{r:[0,ry,0]}); }
  }
  // ---------- sea rocks, boats, clouds ----------
  for(let i=0;i<26;i++){ const a=rand()*TAU, r=between(85,250), x=Math.sin(a)*r, z=Math.cos(a)*r; if(TOWNS.some(t=>Math.hypot(x-t.x,z-t.z)<t.R+9)||onBridge(x,z,9)) continue; const s=between(1.2,4); rock(solidB,x,-1,z,s,'#a89c94'); rock(solidB,x+s,-1.1,z+s*.4,s*.6,'#b8aca0'); }
  const addMesh=(g,m,o={})=>{ const k=new T.Mesh(g,m); k.castShadow=!o.noCast; k.receiveShadow=!o.noRecv; scene.add(k); return k; };
  solidB.bake().forEach(g=>addMesh(g,clay,{noCast:g.userData.small})); cards.bake().forEach(g=>addMesh(g,foliage,{noRecv:true}));
  movers.tufts=tufts.bake().map(g=>addMesh(g,foliage,{noCast:true}));
  const tris=solidB.tris;

  const boatB=new Builder(); { const p=boatB.at(); p(lathe('hull',[[0,-.55],[.5,-.5],[.86,-.1],[1,.42],[.92,.42],[.8,.05],[0,-.1]],20),'#e2614c',0,0,0,{s:[1.15,1,2.5]}); p(ring(.98,.07,22),'#fff1d8',0,.42,0,{r:[H,0,0],s:[1.15,2.5,1]}); p(box(1.7,.1,.4,.03),'#c08a58',0,.2,-.7); p(cyl(.07,.09,4.2,8),'#8a5d40',0,2.2,.3); p(ball(6),'#ffd777',0,4.35,.3,{s:.12}); p(cyl(.2,.2,.3,8),'#ffd98a',0,.75,-1.9,{lamp:99}); }
  const sail=new T.BufferGeometry(); { const pts=[],ix=[],N=7; for(let i=0;i<=N;i++) for(let j=0;j<=N;j++){ const u=i/N,v=j/N; pts.push(Math.sin(v*PI)*Math.sin(PI*Math.min(1,u*1.1))*.55*(1-v*.4), .7+v*3.3, .35-u*2*(1-v)); } for(let i=0;i<N;i++) for(let j=0;j<N;j++){ const a=i*(N+1)+j; ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1); } sail.setAttribute('position',new T.Float32BufferAttribute(pts,3)); sail.setIndex(ix); sail.computeVertexNormals(); }
  const sp=boatB.at(); sp(sail,'#fff8e6',.02,0,0); const boatG=boatB.geo(); movers.boats=[];
  for(const [x,z,a] of [[10,72,.5],[-13,76,2.2],[20,79,3.6],[-24,72,1],[34,88,4],[-60,70,1.2],[74,64,2],[110,46,3],[-104,-52,.4],[60,-96,2.5]]){ const m=addMesh(boatG,clay,{noCast:true}); m.position.set(x,SEA,z); m.rotation.y=a; movers.boats.push(m); halos.push([x,.2,z,1.3]); }
  const cb=new Builder(), cp=cb.at(); for(const [x,yy,z,s] of [[0,0,0,1],[1.25,-.18,.2,.74],[-1.3,-.2,0,.7],[.45,.42,-.2,.66],[-2.1,-.38,.15,.42],[2.1,-.36,0,.45]]) cp(lump(2,2,.1),'#ffffff',x,yy,z,{s:[s*1.2,s*.75,s],shade:.16});
  const cg=cb.geo(), cm=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,emissive:'#ffffff',emissiveIntensity:.24,fog:true}); movers.cloudMat=cm; movers.clouds=[];
  for(let i=0;i<22;i++){ const a=i*TAU/22+rand()*.2, r=between(120,300), m=new T.Mesh(cg,cm); m.position.set(Math.sin(a)*r,between(36,74),Math.cos(a)*r); m.scale.setScalar(between(6,13)); m.rotation.y=rand()*TAU; scene.add(m); movers.clouds.push(m); }
  return {lamps,moving,halos,movers,tris};
}

// ---------- the big thing in the middle of every town ----------
const landmark={
  harbour({t,p,b,scene,halos,movers,place,L}){
    const y0=island(t,t.x,t.z);
    // windmill
    p(cyl(3.1,3.5,1,20),'#c4b5a2',0,.35,0); p(lathe('mill',[[2.6,0],[2.45,1],[2.05,4],[1.8,6.4],[1.75,6.6]],20),'#fff3da',0,.8,0,{shade:.14}); for(const h of [2.6,5]) p(ring(2.3-h*.09,.1,24),'#8c5c40',0,h+.4,0,{r:[H,0,0]});
    p(lathe('cap',[[2.15,0],[2.05,.25],[1.5,1.15],[.7,1.85],[0,2.1]],20),'#d9574a',0,7.3,0,{shade:.15}); p(ball(8),'#ffd777',0,9.5,0,{s:.22}); doorAndSteps((g,c,x,y,z,o)=>p(g,c,x,y+.75,z,o),2.52,'#4f8f88','#8c5c40');
    for(const a of [1.2,-1.2,PI]) win(p,Math.sin(a)*2.2,3.6,Math.cos(a)*2.2,L,{ry:a}); win(p,0,4.5,2.12,L,{}); p(cyl(.22,.22,1.4,8),'#8c5c40',0,6.6,2.2,{r:[H,0,0]});
    const bb=new Builder(), q=bb.at(); q(ball(10),'#ffd777',0,0,.1,{s:.3}); for(let i=0;i<4;i++){ const m=mat(0,0,0,0,0,i*H), a=bb.at(m); a(box(.16,4.7,.14,.04),'#8c5c40',0,2.35,0); for(let k=0;k<6;k++) a(box(1.05,.07,.07,.02),'#a8714a',.55,1.1+k*.66,0); a(box(1,3.5,.05,.02),'#fff6e0',.56,2.75,-.03); }
    const blades=new T.Mesh(bb.geo(),clay); blades.position.set(0,y0+6.6,2.98); scene.add(blades); movers.blades=blades; solid(0,0,3.4,y0+9);
    // market stalls round the square
    for(let i=0;i<4;i++){ const a=PI/4+i*H, [lx,lz]=polar(10.4,a), q=b.at(mat(lx,island(t,lx,lz),lz,a+PI)), col=['#e2614c','#4d86b8','#e8a13c','#5a9a8a'][i]; for(const x of [-1,1]) for(const z of [-1,1]) q(cyl(.07,.07,2.5+(z<0?.35:0),6),'#8c5c40',x*1.25,1.25,z*.75); for(let k=0;k<8;k++) q(box(.36,.08,2.1,.03),k%2?'#fff6e2':col,-1.24+k*.355,2.6,0,{r:[.18,0,0]});
      q(box(2.6,.85,.9,.08),'#c08a58',0,.45,.35); for(let k=0;k<12;k++) q(ball(7),pick(['#ff8f4f','#e8574a','#9fcf5a','#ffd25e']),-1.05+(k%6)*.42,.98,.15+Math.floor(k/6)*.36,{s:.17}); q(cyl(.13,.13,.26,8),'#ffd98a',0,2.2,.8,{lamp:99}); halos.push([lx-Math.sin(a)*.8,island(t,lx,lz)+2.2,lz-Math.cos(a)*.8,1.5]); solid(lx,lz,1.35,y0+3); }
    // pier and lighthouse in front of the harbour
    const r0=wob(t,0)*.86, h0=island(t,0,r0); for(let i=0;i<30;i++){ const z=r0+i*.82; b.add(null,box(4.4,.18,.76,.05),i%2?'#b58257':'#c4925f',0,h0-.05,z); if(i%5===0) for(const k of [-1,1]){ b.add(null,cyl(.2,.22,h0+4.4,8),'#8a5d40',k*2,(h0-3.4)/2+.3,z); b.add(null,ball(7),'#ffd98a',k*2,h0+1.05,z,{s:.16,lamp:99}); halos.push([k*2,h0+1.05,z,1.5]); } }
    const lx=-24, lz=92; for(let i=0;i<9;i++) rock(b,lx+Math.sin(i*.7)*between(2,6),-1.2,lz+Math.cos(i*.7)*between(2,6),between(2.4,4),'#b3a698'); b.add(null,lump(1,2),'#a5c572',lx,.6,lz,{s:[5.4,1.7,5.4]});
    for(let i=0;i<5;i++) b.add(null,cyl(2.1-i*.2-.2,2.1-i*.2,2.5,20),i%2?'#fff6e6':'#e05a4c',lx,3.2+i*2.5,lz); b.add(null,cyl(1.75,1.5,.4,20),'#4b5563',lx,14.6,lz); b.add(null,cyl(.85,.85,1.6,14),'#ffe7a8',lx,15.6,lz,{lamp:99}); b.add(null,cyl(.1,1.35,1.2,16),'#e05a4c',lx,17,lz); halos.push([lx,15.6,lz,11]);
  },
  blossom({t,p,b,cards,scene,halos,place,L}){
    const y0=island(t,t.x,t.z), X=t.x, Z=t.z;
    // the thousand-year cherry on its little hill, ringed by water
    p(cyl(6.6,6.8,.7,40),'#b9b2ac',0,.1,0); p(cyl(6.1,6.1,.72,40),'#6cc3cf',0,.14,0); p(lump(1,2,.08),'#9ccc72',0,.1,0,{s:[4.1,1.35,4.1]});
    p(cyl(.75,1.35,4,12),'#6e4a48',0,2.6,0,{r:[.06,0,.08]}); for(let i=0;i<6;i++){ const a=i*TAU/6; p(cyl(.24,.6,3.7,8),'#6e4a48',Math.sin(a)*1.3,5.1,Math.cos(a)*1.3,{r:[.85*Math.cos(a),0,-.85*Math.sin(a)]}); p(cyl(.12,.5,1.7,7),'#6e4a48',Math.sin(a+.4)*1.2,1.3,Math.cos(a+.4)*1.2,{r:[1.1*Math.cos(a+.4),0,-1.1*Math.sin(a+.4)]}); }
    const crown=(x,yy,z,r,n)=>{ p(lump(2,2),'#e07fa2',x,yy,z,{s:[r*.68,r*.48,r*.68],sway:.2}); cards.crown(X+x,y0+yy,Z+z,r,r*.72,n,2.1,BLOSSOM,'#df6f98','#ffdbe7'); }; crown(0,8.6,0,3.6,120); for(let i=0;i<6;i++){ const a=i*TAU/6+.2; crown(Math.sin(a)*3.7,6.7+(i%2)*.8,Math.cos(a)*3.7,2.4,66); }
    for(let i=0;i<9;i++){ const a=i*TAU/9+.1, r=3+i%3, h=4.1+(i%2)*.6; p(lathe('paper',[[0,-.36],[.15,-.34],[.3,-.18],[.33,0],[.3,.18],[.15,.34],[0,.36]],10),i%2?'#ffd27a':'#ff9a80',Math.sin(a)*r,h,Math.cos(a)*r,{lamp:99,s:1.05}); p(cyl(.012,.012,1.4,4),'#5d3a32',Math.sin(a)*r,h+1,Math.cos(a)*r); halos.push([X+Math.sin(a)*r,y0+h,Z+Math.cos(a)*r,2]); }
    for(let i=0;i<8;i++) p(cyl(.42,.42,.06,10),'#6fae64',Math.sin(i*2.1)*5.2,.52,Math.cos(i*2.1)*5.2); solid(X,Z,6.9,y0+3);
    // pagoda
    const a=t.spokes[0]+PI, [lx,lz,x,yy,z]=place(51.5,a), q=b.at(mat(x,yy,z,a+PI)); q(box(8,2.4,8,.2),'#b9b2ac',0,-.4,0); for(let i=0;i<5;i++){ const s=1-i*.14, h=.8+i*3.3; q(box(4.7*s,2.5,4.7*s,.08),'#fff6ec',0,h+1.25,0); for(const k of [-1,1]) for(const m of [-1,1]) q(box(.26,2.5,.26,.05),'#b8443c',k*2.35*s,h+1.25,m*2.35*s); for(let f=0;f<4;f++){ const n=f*H; q(box(1.7*s,1.3,.1,.03),'#efe2c4',Math.sin(n)*2.37*s,h+1.3,Math.cos(n)*2.37*s,{r:[0,n,0],lamp:L}); q(box(.07,1.3,.06,.01),'#b8443c',Math.sin(n)*2.44*s,h+1.3,Math.cos(n)*2.44*s,{r:[0,n,0]}); } q(sweep(8*s,8*s,1.5,.36,.75),'#4a6690',0,h+2.4,0,{shade:.25}); }
    q(cyl(.07,.12,2.6,8),'#e9c46a',0,18.4,0); for(let i=0;i<4;i++) q(ring(.34-i*.05,.05,14),'#e9c46a',0,17.7+i*.42,0,{r:[H,0,0]}); solid(x,z,4.4,yy+20);
  },
  frost({t,p,b,scene,halos,place,L}){
    const y0=island(t,t.x,t.z), X=t.x, Z=t.z;
    // the great pine with lights
    p(cyl(3.6,3.9,.8,24),'#8c97a8',0,.2,0); p(cyl(3.3,3.4,.3,24),'#ffffff',0,.66,0); p(cyl(.6,.8,2,10),'#6b4a3a',0,1.4,0);
    const sk=lathe('pine2',[[1,-.12],[.93,0],[.62,.36],[.3,.78],[0,1.1]],18); for(let i=0;i<6;i++){ const r=4.1-i*.64, h=2+i*1.7; p(sk,'#2f6b62',0,h,0,{s:[r,2.7-i*.18,r],r:[0,i*.4,0],sway:.12,shade:.3}); p(sk,'#fbfdff',0,h+.42,0,{s:[r*.78,2.42-i*.17,r*.78],r:[0,i*.4+.2,0],sway:.12,shade:.1}); const n=13-i*2; for(let k=0;k<n;k++){ const a=k*TAU/n+i, c=['#ffcf6b','#ff8f7a','#8fe3ff','#ffe9b0'][k%4]; p(ball(7),c,Math.sin(a)*r*.97,h-.1,Math.cos(a)*r*.97,{s:.17,lamp:99}); if(k%2===0) halos.push([X+Math.sin(a)*r*.97,y0+h-.1,Z+Math.cos(a)*r*.97,1.7]); } }
    for(let i=0;i<5;i++) p(cyl(.01,.3,.85,4),'#ffe08a',Math.sin(i*TAU/5)*.42,13.4+Math.cos(i*TAU/5)*.42,0,{r:[0,0,-i*TAU/5],lamp:99}); halos.push([X,y0+13.3,Z,7]); solid(X,Z,3.9,y0+8);
    for(let i=0;i<4;i++){ const a=i*H+.8, [lx,lz]=polar(9.6,a), q=b.at(mat(X+lx,island(t,X+lx,Z+lz),Z+lz,a+PI)); if(i%2){ q(lump(1,2,.06),'#ffffff',0,.65,0,{s:.85}); q(lump(2,2,.06),'#ffffff',0,1.75,0,{s:.6}); q(lump(3,2,.05),'#ffffff',0,2.55,0,{s:.44}); q(cyl(.02,.09,.5,7),'#ff9246',0,2.55,.62,{r:[H,0,0]}); for(const k of [-1,1]){ q(ball(6),'#2b3442',k*.16,2.68,.39,{s:.055}); q(cyl(.04,.05,1.1,5),'#7a543f',k*.9,1.95,0,{r:[0,0,-k*1]}); } q(cyl(.5,.5,.07,14),'#38465a',0,2.93,0); q(cyl(.33,.36,.5,14),'#38465a',0,3.2,0); q(ring(.42,.11,14),'#d95c50',0,2.2,0,{r:[H,0,0]}); }
      else { q(cyl(1,1.1,.4,14),'#8c97a8',0,.15,0); for(let k=0;k<5;k++) q(cyl(.12,.14,1.3,7),'#7a4d38',Math.sin(k*1.25)*.3,.55,Math.cos(k*1.25)*.3,{r:[Math.cos(k*1.25)*-.5,0,Math.sin(k*1.25)*.5]}); q(lathe('fire',[[0,0],[.4,.12],[.46,.4],[.2,.95],[0,1.35]],10),'#ff9a3c',0,.4,0,{lamp:99,sway:1.4}); halos.push([X+lx,island(t,X+lx,Z+lz)+1,Z+lz,4]); } solid(X+lx,Z+lz,1.1,y0+3); }
    // mountains behind the village
    for(const [a,d,r,h] of [[PI,82,30,50],[PI-.42,86,24,36],[PI+.4,84,25,40],[PI-.8,84,18,25],[PI+.78,83,18,27]]){ const g=new T.ConeGeometry(r,h,26,12), q=g.attributes.position, cs=new Float32Array(q.count*3), A=new Float32Array(q.count*2), c1=new T.Color('#8fa3c6'),c2=new T.Color('#ffffff'),c=new T.Color(), v=new T.Vector3();
      for(let i=0;i<q.count;i++){ v.fromBufferAttribute(q,i); const k=(v.y+h/2)/h, an=Math.atan2(v.x,v.z), n=(Math.sin(an*5+a*3)*.5+Math.sin(an*9+k*7)*.3+Math.sin(an*14+k*13)*.2)*(1-k)*r*.24; v.x+=Math.sin(an)*n; v.z+=Math.cos(an)*n; v.y+=Math.sin(an*7+k*9)*h*.025*(1-k); q.setXYZ(i,v.x,v.y,v.z); c.copy(c1).lerp(c2,smooth(.44,.56,k+Math.sin(an*6+a)*.07+Math.sin(an*13)*.04)); c.toArray(cs,i*3); }
      g.computeVertexNormals(); g.setAttribute('color',new T.BufferAttribute(cs,3)); g.setAttribute('aux',new T.BufferAttribute(A,2)); const m=new T.Mesh(g,clay), [lx,lz]=polar(d,a); m.position.set(X+lx,h/2-4,Z+lz); scene.add(m); }
  },
  sun({t,p,b,scene,halos,movers,place,L}){
    const y0=island(t,t.x,t.z), X=t.x, Z=t.z, g='#f2c864', w='#fbe6c4', teal='#2f9aa0';
    // the sun palace
    p(cyl(6.6,7,.9,32),'#dba877',0,.2,0); p(cyl(5.2,5.2,3.6,28),w,0,2.4,0,{shade:.16}); p(cyl(5.5,5.4,.4,28),g,0,4.3,0); for(let i=0;i<10;i++){ const a=i*TAU/10; p(box(1.15,2.1,.3,.08),teal,Math.sin(a)*5.15,1.9,Math.cos(a)*5.15,{r:[0,a,0]}); p(cyl(.57,.57,.3,16),teal,Math.sin(a)*5.15,2.95,Math.cos(a)*5.15,{r:[H,0,-a]}); p(box(.82,2,.3,.06),'#a4774f',Math.sin(a)*5.24,1.8,Math.cos(a)*5.24,{r:[0,a,0],lamp:L}); }
    p(cyl(3.5,3.6,1.5,24),w,0,5.2,0); p(ring(3.55,.13,28),teal,0,5.9,0,{r:[H,0,0]}); p(lathe('onion',[[0,0],[.98,0],[1.1,.28],[1.04,.62],[.74,1],[.34,1.3],[.1,1.52],[0,1.75]],26),teal,0,5.9,0,{s:[3.3,3.3,3.3],shade:.2}); for(let i=0;i<10;i++){ const a=i*TAU/10; p(ball(6),g,Math.sin(a)*3.6,6.9,Math.cos(a)*3.6,{s:.15}); } p(cyl(.07,.1,1.9,8),g,0,12.2,0); p(ball(10),g,0,12.1,0,{s:.34}); p(ring(.42,.08,20),g,0,13.35,0); for(let i=0;i<8;i++) p(cyl(.01,.09,.3,5),g,Math.sin(i*TAU/8)*.62,13.35+Math.cos(i*TAU/8)*.62,0,{r:[0,0,-i*TAU/8]});
    for(let i=0;i<4;i++){ const a=i*H+PI/4, x=Math.sin(a)*5.9, z=Math.cos(a)*5.9; p(cyl(.72,.86,7.4,14),w,x,4,z,{shade:.14}); p(cyl(1.05,.8,.5,14),g,x,7.8,z); p(cyl(.6,.6,1.1,12),'#ffe0a0',x,8.5,z,{lamp:L}); p(lathe('onion',[[0,0],[.98,0],[1.1,.28],[1.04,.62],[.74,1],[.34,1.3],[.1,1.52],[0,1.75]],26),'#e0694c',x,9,z,{s:.85,shade:.2}); p(ball(6),g,x,10.6,z,{s:.13}); } solid(X,Z,7.1,y0+12);
    // bazaar tents
    for(let i=0;i<5;i++){ const a=t.spokes[i]+.62, [lx,lz]=polar(11.6,a), q=b.at(mat(X+lx,island(t,X+lx,Z+lz),Z+lz,a+PI)), col=pick(['#e0694c','#3f78b5','#e8a13c','#8a5aa8']); for(let k=0;k<8;k++) q(cyl(.02,1.75,1.15,8),k?col:'#fff5dd',0,2.75,0,{r:[0,k,0],s:k?[1-.001*k,1,1-.001*k]:[1.04,.55,1.04]}); for(let k=0;k<4;k++) q(cyl(.06,.06,2.3,6),'#8d5a3c',Math.sin(k*H+.7)*1.35,1.1,Math.cos(k*H+.7)*1.35); q(cyl(.75,.85,.5,12),'#c9683f',0,.25,0); for(let k=0;k<6;k++) q(lathe('spice',[[.24,0],[.13,.2],[0,.34]],9),pick(['#ffb52e','#e2562f','#b5452f','#f7d25a']),Math.sin(k*1.05)*.48,.5,Math.cos(k*1.05)*.48); solid(X+lx,Z+lz,1.5,y0+3); }
    // red rock mesas around the bay
    for(const [a,d,s] of [[-H,84,1.5],[-H-.45,82,1.1],[-H+.48,83,1.2],[-H+.95,80,.8],[-H-.95,80,.85]]){ const [lx,lz]=polar(d,a); for(let i=0;i<7;i++) b.add(null,mesa(i),['#c9683f','#e39a66','#cf7146','#f0bd8a','#d57c4c','#e6a26c','#f4cd98'][i],X+lx,-3+i*3.4*s,Z+lz,{s:[12.5*s,3.42*s,10.5*s],r:[0,d+a,0]}); }
    // balloons
    movers.balloons=[]; for(const [lx,h,lz,c] of [[-20,30,16,'#e0694c'],[22,38,-26,'#2f9aa0'],[-46,46,-34,'#e8a13c'],[60,34,40,'#d9577e']]){ const bb=new Builder(), q=bb.at(); for(let k=0;k<12;k++) q(memoWedge(),k%2?'#fff5dd':c,0,0,0,{r:[0,k*TAU/12,0],shade:.15}); q(box(1.5,1.1,1.5,.16),'#a8714a',0,-6.6,0); q(ring(.95,.1,14),'#8d5a3c',0,-6,0,{r:[H,0,0]}); for(let k=0;k<4;k++) q(cyl(.03,.03,2.7,4),'#6b4a3a',Math.sin(k*H+.78)*1,-5,Math.cos(k*H+.78)*1); q(ball(7),'#ffb347',0,-4.6,0,{s:.42,lamp:99}); const m=new T.Mesh(bb.geo(),clay); m.position.set(X+lx,y0+h,Z+lz); m.userData={x:X+lx,y:y0+h}; scene.add(m); movers.balloons.push(m); }
  }
};
// one layer of a red rock tower; the outline is the same all the way up, so the layers read as one cliff
const mesaC=[]; function mesa(i){ if(mesaC[i]) return mesaC[i]; const g=new T.CylinderGeometry(1,1,1,34,2,false), p=g.attributes.position, taper=[1.22,1.06,1,.97,.93,.9,.84]; for(let k=0;k<p.count;k++){ const x=p.getX(k),y=p.getY(k),z=p.getZ(k), q=Math.hypot(x,z); if(q<.01) continue; const a=Math.atan2(x,z), n=1+.13*Math.sin(a*3+1)+.07*Math.sin(a*7+2)+.045*Math.sin(a*13+i*.4), f=q*n*(taper[i]+(i%2?.035:0))*(Math.abs(y)<.1?1.02:.985); p.setXYZ(k,Math.sin(a)*f,y,Math.cos(a)*f); } g.computeVertexNormals(); return mesaC[i]=g; }
let _w; const memoWedge=()=>_w||(_w=new T.LatheGeometry([[.7,-3.7],[1.5,-2.7],[2.9,-.9],[3.45,.8],[3.1,2.3],[1.9,3.4],[0,3.8]].map(q=>new T.Vector2(q[0],q[1])),3,0,TAU/12));

// ---------- streets as a map the other riders can follow ----------
export function network(){
  const nodes=[], link=(a,b,pts)=>{ nodes[a].out.push({to:b,pts}); nodes[b].out.push({to:a,pts:[...pts].reverse()}); }, node=(x,z,t)=>{ nodes.push({x,z,t,out:[]}); return nodes.length-1; }, ends={};
  for(const t of TOWNS){
    const sp=[...t.spokes].map(a=>((a%TAU)+TAU)%TAU).sort((a,b)=>a-b), ids=RINGS.map(r=>sp.map(a=>{ const [x,z]=polar(r,a); return node(t.x+x,t.z+z,t); }));
    RINGS.forEach((r,k)=>sp.forEach((a,i)=>{ const j=(i+1)%sp.length, e=j?sp[j]:sp[j]+TAU, n=Math.ceil((e-a)*r/2), pts=[]; for(let q=0;q<=n;q++){ const [x,z]=polar(r,a+(e-a)*q/n); pts.push([t.x+x,t.z+z]); } link(ids[k][i],ids[k][j],pts); }));
    sp.forEach((a,i)=>{ const p=polar(RINGS[0],a),q=polar(RINGS[1],a), pts=[]; for(let k=0;k<=8;k++) pts.push([t.x+p[0]+(q[0]-p[0])*k/8,t.z+p[1]+(q[1]-p[1])*k/8]); link(ids[0][i],ids[1][i],pts); ends[t.id+a.toFixed(2)]=ids[1][i]; });
  }
  for(const b of BRIDGES){ const n=v=>(((v%TAU)+TAU)%TAU).toFixed(2), i=ends['harbour'+n(b.a)], j=ends[b.town.id+n(b.town.spokes[0])]; if(i===undefined||j===undefined) continue; const A=nodes[i],B=nodes[j],pts=[]; for(let k=0;k<=50;k++) pts.push([A.x+(B.x-A.x)*k/50,A.z+(B.z-A.z)*k/50]); link(i,j,pts); }
  return nodes;
}
