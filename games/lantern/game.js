// Lantern Town: ride between four island towns and light their lanterns.
import * as T from 'three';
import {social} from '../_kit/social.js';
import {sound} from '../_kit/sound.js';
import {TAU,U,LAMPS,NOISE} from './build.js?v=5';
import {TOWNS,BRIDGES,lane,along,nextTurn,buildWorld,ground,free,hit,townAt,network} from './world.js?v=5';
import {makeRider,Crowd} from './actors.js?v=5';

const sfx=sound({root:65,scale:[0,2,4,7,9],tempo:.75,air:'waves',pad:[0,4,7,9]});
const $=id=>document.getElementById(id), clamp=T.MathUtils.clamp, damp=T.MathUtils.damp, pickL=a=>a[Math.floor(Math.random()*a.length)];
const report=(type,extra={})=>parent.postMessage({src:'game',type,...extra},'*');
const phone=matchMedia('(pointer:coarse)').matches;

// ---------- renderer, light, sky ----------
let renderer;
try{ renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); }
catch(error){ $('info').textContent='This browser needs WebGL 2 to open Lantern Town.'; throw error; }
const scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.15,620);
let dpr=Math.min(devicePixelRatio,1.5); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap; renderer.shadowMap.autoUpdate=false; renderer.toneMapping=T.NeutralToneMapping; renderer.toneMappingExposure=1.12; $('world').append(renderer.domElement);
scene.fog=new T.Fog(0xffd6ae,55,330);
const hemi=new T.HemisphereLight(0xffffff,0x88aa99,1.7), sun=new T.DirectionalLight(0xffd9a0,3), SH=76; scene.add(hemi,sun,sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-SH,right:SH,top:SH,bottom:-SH,near:10,far:230}); sun.shadow.normalBias=.1; sun.shadow.bias=-.0004;
const own=new T.PointLight(0xffb45a,0,15,1.6); scene.add(own);
const C=h=>new T.Color(h), DIR=new T.Vector3(-.62,.42,-.66).normalize();
const look={top:C('#3d74c0'),mid:C('#ffb38a'),hor:C('#ffd6ae'),sun:C('#ffd9a0'),hemi:C('#ffe8d8'),gnd:C('#8fae9a'),nTop:C('#0b1238'),nMid:C('#54407e'),nHor:C('#8a5a80')};
for(const t of TOWNS){ t.c={}; for(const k in t.sky) t.c[k]=C(t.sky[k]); }
const S={top:{value:C(0)},mid:{value:C(0)},hor:{value:C(0)},sunC:{value:C(0)},dir:{value:DIR},dusk:U.dusk,time:U.time,aur:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(500,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:S,
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 top,mid,hor,sunC,dir;uniform float dusk,time,aur;varying vec3 d;
float h1(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(hor,mid,smoothstep(.0,.2,h));c=mix(c,top,smoothstep(.14,.72,h));
float s=max(dot(n,dir),0.);c+=sunC*(pow(s,700.)*3.+pow(s,60.)*.35+pow(s,7.)*.22)*(1.-dusk*.86);
vec3 q=floor(n*120.);float st=step(.988,h1(q))*smoothstep(.26,.08,length(fract(n*120.)-.5))*smoothstep(.08,.4,h);c+=vec3(1.,.95,.85)*st*dusk*(.6+.4*sin(time*2.+h1(q.yzx)*40.));
float m=dot(n,normalize(vec3(.5,.55,.67)));c=mix(c,vec3(1.,.96,.84),smoothstep(.9982,.9986,m)*dusk);c+=vec3(.5,.55,.8)*pow(max(m,0.),90.)*.3*dusk;
float a=atan(n.x,n.z)*3.;float w=sin(a+time*.12)*.09+sin(a*2.3-time*.17)*.05;float b=h-.34-w;float cur=exp(-max(b,0.)*7.)*smoothstep(-.02,.03,b)*(.55+.45*sin(a*13.+time*.7+sin(a*5.)*2.));c+=mix(vec3(.1,.9,.55),vec3(.45,.3,.95),clamp(b*4.,0.,1.))*cur*aur*(.04+dusk*.7);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})); sky.renderOrder=3; sky.frustumCulled=false; scene.add(sky);

const world=buildWorld(scene), {lamps,movers}=world;
const crowd=new Crowd(scene,lamps,TOWNS,ground);

// ---------- sea: soft waves, foam round the islands, light on the water ----------
const isl=TOWNS.map(t=>new T.Vector4(t.x,t.z,t.R,t.ph));
const seaM=new T.ShaderMaterial({uniforms:{...S,nz:NOISE,isl:{value:isl},fogC:{value:C(0)},deep:{value:C('#1f8fa8')},shal:{value:C('#6fd9cf')}},
vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
fragmentShader:`uniform vec3 top,mid,hor,sunC,dir,deep,shal,fogC;uniform vec4 isl[4];uniform float dusk,time;varying vec3 w;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}uniform sampler2D nz; float vn(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(nz,(i+f*f*(3.-2.*f)+.5)/64.).r;}
float wv(vec2 p){return vn(p*.34+time*vec2(.22,.13))*.6+vn(p*.9-time*vec2(.2,.31))*.3+vn(p*2.1+time*.35)*.1;}
void main(){vec2 p=w.xz;float e=.35,a=wv(p),dist=length(w-cameraPosition),fl=1./(1.+dist*.02);vec3 n=normalize(vec3((a-wv(p+vec2(e,0.)))*1.5*fl,1.,(a-wv(p+vec2(0.,e)))*1.5*fl));vec3 v=normalize(cameraPosition-w);
float sh=9.;for(int i=0;i<4;i++){vec2 d=p-isl[i].xy;float an=atan(d.x,d.y);float R=isl[i].z*(1.+.045*sin(3.*an+isl[i].w)+.025*sin(5.*an+isl[i].w*2.));sh=min(sh,length(d)/R);}
float k=smoothstep(1.32,1.,sh);vec3 c=mix(deep,shal,k*.85+a*.14);c*=1.-dusk*.68;
float fr=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 rc=mix(hor,top,smoothstep(0.,.6,r.y));c=mix(c,rc,clamp(.06+fr*.62,0.,.6));
c+=sunC*pow(max(dot(r,dir),0.),110.)*1.5*(1.-dusk*.8);c+=vec3(1.)*smoothstep(.72,.8,a)*.13*fl*2.;
float f=sh+a*.045+sin(time*.8+sh*60.)*.004;float foam=smoothstep(1.052,1.04,f)*smoothstep(.96,1.02,f)*.85+smoothstep(.012,.0,abs(f-1.082-sin(time*.6)*.008))*.5;c=mix(c,vec3(1.,.99,.96)*(1.-dusk*.55),clamp(foam,0.,1.));
c=mix(c,fogC,smoothstep(70.,400.,dist));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
const sea=new T.Mesh(new T.CircleGeometry(560,48).rotateX(-Math.PI/2),seaM); sea.position.y=-.6; sea.renderOrder=2; scene.add(sea);

// ---------- glows ----------
const glowTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.18,'rgba(255,255,255,.55)'); g.addColorStop(.5,'rgba(255,255,255,.14)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new T.CanvasTexture(c); })();
const px={value:600};
function points(n,vs,fs,uniforms,attrs){ const g=new T.BufferGeometry(); for(const k in attrs) g.setAttribute(k,attrs[k]); const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{map:{value:glowTex},px,...uniforms},vertexShader:vs,fragmentShader:fs})); m.frustumCulled=false; scene.add(m); return m; }
{ const all=[...lamps.map(l=>[l.x,l.y,l.z,4.6,l.i]),...world.halos.map(h=>[...h,-1])], P=[],A=[]; for(const h of all){ P.push(h[0],h[1],h[2]); A.push(h[3],h[4]); }
  points(all.length,`attribute vec2 a;uniform float px,dusk,time;uniform float lit[${LAMPS}];varying float v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float l=a.y<-.5?.45:lit[int(a.y+.5)];v=l*(.32+dusk*.5)*smoothstep(260.,120.,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=min(260.,a.x*(1.+dusk*.5+.05*sin(time*3.+position.x))*px/-m.z);if(v<.01)gl_Position=vec4(9.);}`,
  'uniform sampler2D map;varying float v;void main(){gl_FragColor=vec4(vec3(1.,.72,.38)*texture2D(map,gl_PointCoord).a*v*1.9,1.);}',{dusk:U.dusk,time:U.time,lit:U.lit},{position:new T.Float32BufferAttribute(P,3),a:new T.Float32BufferAttribute(A,2)}); }
{ // pools of light that lie on the ground round each lantern
  const P=[],A=[],I=[]; for(const l of lamps){ const b=P.length/3; P.push(l.x,ground(l.x,l.z)+.1,l.z); A.push(0,l.i); for(let r=1;r<=4;r++) for(let k=0;k<18;k++){ const a=k*TAU/18, q=r*1.65, x=l.x+Math.sin(a)*q, z=l.z+Math.cos(a)*q; P.push(x,ground(x,z)+.1,z); A.push(r/4,l.i); }
    for(let k=0;k<18;k++){ const n=(k+1)%18; I.push(b,b+1+k,b+1+n); for(let r=0;r<3;r++){ const o=b+1+r*18; I.push(o+k,o+18+k,o+n,o+n,o+18+k,o+18+n); } } }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('a',new T.Float32BufferAttribute(A,2)); g.setIndex(I);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,uniforms:{dusk:U.dusk,lit:U.lit},vertexShader:`attribute vec2 a;uniform float lit[${LAMPS}];varying vec2 v;void main(){v=vec2(a.x,lit[int(a.y+.5)]);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:'uniform float dusk;varying vec2 v;void main(){float f=1.-v.x;gl_FragColor=vec4(vec3(1.,.66,.3)*f*f*v.y*(.16+dusk*.6),1.);}'})); m.frustumCulled=false; scene.add(m); }
// what drifts in the air of each town: fireflies, petals, snow, golden dust
const AIR=260, airU={off:{value:new T.Vector3()},mid:{value:new T.Vector3()},col:{value:C('#ffd98a')},size:{value:.2},add:{value:1},time:U.time};
{ const P=[],A=[]; for(let i=0;i<AIR;i++){ P.push(Math.random()*36,Math.random()*16,Math.random()*36); A.push(Math.random()*TAU); }
  const m=points(AIR,`attribute float a;uniform vec3 off,mid;uniform float px,size,time;varying float v;void main(){vec3 b=vec3(36.,16.,36.);vec3 q=position+off+vec3(sin(time*1.3+a)*.6,0.,cos(time+a*2.)*.6);q=mod(q-mid+b*.5,b)-b*.5+mid;vec4 m=modelViewMatrix*vec4(q,1.);v=(.55+.45*sin(time*2.+a*3.))*smoothstep(20.,12.,-m.z)*smoothstep(2.,5.,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=size*px/-m.z;}`,
  'uniform sampler2D map;uniform vec3 col;uniform float add;varying float v;void main(){float a=add>.5?texture2D(map,gl_PointCoord).a:smoothstep(.5,.4,length((gl_PointCoord-.5)*vec2(1.,1.5)));gl_FragColor=vec4(col,a*v);\n#include <colorspace_fragment>\n}',airU,{position:new T.Float32BufferAttribute(P,3),a:new T.Float32BufferAttribute(A,1)}); m.material.blending=T.NormalBlending; }
const AIRS={harbour:{c:C('#ffe08a'),v:[.25,.12,.1],s:.34,add:1},blossom:{c:C('#ff9dc0'),v:[.9,-.95,.45],s:.2,add:0},frost:{c:C('#ffffff'),v:[.5,-1.5,.25],s:.17,add:0},sun:{c:C('#ffd07a'),v:[1.4,.05,.6],s:.24,add:1}};
// sparks and fireworks
const NUM=1600, parts=[], sp=new Float32Array(NUM*3), sc=new Float32Array(NUM*3), pg=new T.BufferGeometry(); pg.setAttribute('position',new T.BufferAttribute(sp,3)); pg.setAttribute('color',new T.BufferAttribute(sc,3));
const sparks=new T.Points(pg,new T.PointsMaterial({size:.75,vertexColors:true,transparent:true,depthWrite:false,map:glowTex,blending:T.AdditiveBlending,fog:false})); sparks.frustumCulled=false; scene.add(sparks);
const dustG=new T.BufferGeometry(), DU=36, dp=new Float32Array(DU*3), dust=[]; let dustI=0;
function burst(x,y,z,n,power,color,life){ const c=C(color); for(let i=0;i<n&&parts.length<NUM;i++){ const a=Math.random()*TAU,k=Math.random()*2-1,s=power*(.4+.6*Math.random()),r=Math.sqrt(1-k*k); parts.push({x,y,z,vx:r*Math.cos(a)*s,vy:k*s+power*.2,vz:r*Math.sin(a)*s,t:life*(.6+.4*Math.random()),l:life,c}); } }
function updateSparks(dt){ for(let i=parts.length-1;i>=0;i--){ const p=parts[i]; p.t-=dt; if(p.t<=0){ parts[i]=parts[parts.length-1]; parts.pop(); continue; } p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.vy-=3.8*dt; }
  parts.forEach((p,i)=>{ const f=Math.min(1,p.t/p.l*1.6); sp[i*3]=p.x; sp[i*3+1]=p.y; sp[i*3+2]=p.z; sc[i*3]=p.c.r*f; sc[i*3+1]=p.c.g*f; sc[i*3+2]=p.c.b*f; }); pg.setDrawRange(0,parts.length); pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true; }

// gulls over the harbour
const gulls=[]; { const mk=s=>{ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.16,0,0,.2, s*.6,.12,-.06, s*.6,.12,.16, s*1.25,0,-.2],3)); g.setIndex([0,1,2,1,3,2,2,3,4]); g.computeVertexNormals(); return g; }, m=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,side:T.DoubleSide,emissive:'#ffffff',emissiveIntensity:.3}), gs=[mk(-1),mk(1)];
  for(let i=0;i<9;i++){ const o=new T.Group(); o.add(new T.Mesh(gs[0],m),new T.Mesh(gs[1],m)); scene.add(o); gulls.push(o); } }

// ---------- the other riders ----------
const nodes=network(), me=makeRider('#ee6a4c',0,true); scene.add(me.root);
const cols=['#3DF5C4','#FFA94D','#B197FC','#4DABF7','#FF6FAE','#FFD43B','#63E6BE','#FF8F7A','#9BE564','#7FD1FF'], paints=['#4f9f98','#e8a13c','#7a5aa8','#4d86b8','#d9577e','#e0c04a','#5a9a5f','#c9505c','#7fae4a','#5f98d0'];
const riders=['Nova','Mira','Juno','Rafi','Pip','Ava','Sam','Leo','Kai','Zoe'].map((name,i)=>{
  const o=makeRider(paints[i],i+1), t=TOWNS[[0,0,0,1,1,2,2,3,3,0][i]], own=nodes.map((n,k)=>k).filter(k=>nodes[k].t===t&&Math.hypot(nodes[k].x,nodes[k].z-44.5)>14), at=own[(i*3+1)%own.length], tag=document.createElement('span'); tag.className='tag'; tag.textContent=name; $('names').append(tag); scene.add(o.root);
  return {o,tag,name,col:cols[i],at,from:-1,pts:null,d:0,x:nodes[at].x,z:nodes[at].z,v:4.4+i%4*.7,face:0,sp:null,follow:false,wait:i*.4,hop:0,speed:0,cool:4+i}; });
function nextLeg(r){ const n=nodes[r.at], opts=n.out.filter(e=>e.to!==r.from), e=pickL(opts.length?opts:n.out); r.from=r.at; r.to=e.to; r.pts=e.pts; r.k=0; }
const soc=social(camera,{range:17,headY:3.1,nobody:'No one is close — ride up to someone',
 ambient:()=>pickL(['The harbour looks amazing tonight 🌅','Who lit the square? So pretty ✨','Race you over the bridge! 🛵','Have you seen the giant cherry tree? 🌸','It\'s snowing in Frostpine ❄️','The balloons over Sunstone 😍']),
 waveReplies:['👋 Hi!','Beep beep! 🛵','Hey lamplighter!','Hello neighbour 👋'], teamYes:['Sure! I\'ll ride behind you 🛵','Let\'s light the town together!','Lead the way!'], teamLabel:'Riding with', teamEnd:['That was fun! See you around town 👋','Great ride, thanks!'],
 onGreet:p=>{ const r=riders.find(x=>x.sp===p); if(r){ r.hop=.5; if(!r.follow) r.wait=Math.max(r.wait,2); } }, onTeam:p=>{ const r=riders.find(x=>x.sp===p); if(r) r.follow=true; },
 onTeamEnd:p=>{ const r=riders.find(x=>x.sp===p); if(r){ r.follow=false; r.at=nodes.reduce((b,n,k)=>Math.hypot(n.x-r.x,n.z-r.z)<Math.hypot(nodes[b].x-r.x,nodes[b].z-r.z)?k:b,0); r.from=-1; r.to=r.at; r.pts=[[r.x,r.z],[nodes[r.at].x,nodes[r.at].z]]; r.k=0; } },
 answers:[[/race|مسابقه/i,['You\'re on! 🏁','Ha, try to keep up!']],[/lantern|light|lamp|چراغ|فانوس/i,['Follow the arrow at the top ⬆️','Every town has 12 of them 🏮']],[/town|city|bridge|شهر|پل/i,['Three bridges leave the harbour 🌉','Frostpine is my favourite ❄️']],[/thank|merci|مرسی|ممنون/i,['Anytime 💜','😊']],[/nice|cute|scooter|قشنگ|عالی/i,['Thanks! Yours is cuter 😄','🛵💨']]], replies:['😄','Beep beep! 🛵','Haha yes!','👍']});
riders.forEach(r=>r.sp=soc.add(r.name,r.col,r.o.root,3.1)); soc.setMe(me.root,3.1); window.__soc=soc;

// ---------- soft shadows that travel with everyone ----------
const BL=60, blobM=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowTex,color:'#1d1a35',transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),BL), bo=new T.Object3D(), bn=new T.Vector3(), bq=new T.Quaternion(), UPV=new T.Vector3(0,1,0);
blobM.frustumCulled=false; blobM.renderOrder=4; scene.add(blobM);
function blobs(){ let n=0; const put=(x,z,ry,w,l)=>{ if(n>=BL||Math.hypot(x-camera.position.x,z-camera.position.z)>55) return; const y=ground(x,z), e=.7; bn.set(ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)).normalize(); bo.position.set(x+.12,y+.07,z+.13); bo.quaternion.setFromUnitVectors(UPV,bn).multiply(bq.setFromAxisAngle(UPV,ry)); bo.scale.set(w,1,l); bo.updateMatrix(); blobM.setMatrixAt(n++,bo.matrix); };
  if(state==='running') put(pos.x,pos.z,heading,2.3,4); for(const r of riders) put(r.x,r.z,r.face,2.3,4); for(const p of crowd.people) if(p.l.lit) put(p.x,p.z,0,1.7,1.7); for(const q of crowd.pets) for(const p of q.list) put(p.x,p.z,p.ry,q.t.id==='sun'?2.4:1.3,q.t.id==='sun'?3.4:1.5);
  blobM.count=n; blobM.instanceMatrix.needsUpdate=true; }

// ---------- game state ----------
const HOME=[0,44.5], keys=new Set(), joy=$('joy'), nub=$('nub'), pos=new T.Vector3(HOME[0],ground(...HOME),HOME[1]), aim=new T.Vector3(), off=new T.Vector3(), proj=new T.Vector3();
let driveId=null,lookId=null,startX,startY,lastX,lastY,stickX=0,stickY=0,orbit=0,pitch=.27,camLen=9;
let state='intro',score=0,count=0,elapsed=0,heading=Math.PI,speed=0,lean=0,turnS=0,held=0,heldSide=0,turnTo=null,street=null,dodge=0,spin=0,view=Math.PI,now=0,festival=0,lastBurst=0,session=0,town=null,toastT=0,dusk=0,tiltX=0,show=null,ready=false;
const litIn=t=>t.lamps.reduce((n,l)=>n+l.lit,0), left=()=>lamps.length-count;
const saveNow=()=>report('save',{data:{v:2,lit:lamps.filter(l=>l.lit).map(l=>l.i),score,x:pos.x,z:pos.z,heading}});
function release(){ keys.clear(); driveId=lookId=null; stickX=stickY=0; joy.hidden=true; }
function hud(){ $('count').textContent=count+'/'+lamps.length; $('points').textContent=score; if(town) $('town').textContent=litIn(town)+'/'+town.lamps.length; }
function toast(a,b){ $('tname').textContent=a; $('tsub').textContent=b; $('toast').classList.add('on'); toastT=2.6; }
function light(l,quiet){ l.lit=true; l.age=quiet?9:0; count++; }
function start(save){
  if(state==='running'||state==='festival') return; save=save&&save.v===2&&save.lit&&save.lit.length<lamps.length?save:null;
  release(); state='running'; score=count=elapsed=festival=speed=lean=orbit=session=0; heading=Math.PI; pitch=.27; parts.length=0; town=null; show=null; pos.set(HOME[0],ground(...HOME),HOME[1]);
  lamps.forEach(l=>{ l.lit=false; l.age=0; U.lit.value[l.i]=0; });
  if(save){ save.lit.forEach(i=>lamps[i]&&!lamps[i].lit&&light(lamps[i],true)); score=save.score||count*100; if(save.x!=null&&free(save.x,save.z)){ pos.set(save.x,ground(save.x,save.z),save.z); heading=save.heading||0; } }
  view=heading;
  $('hud').hidden=false; $('panel').hidden=true; hud(); report('start'); report('score',{score}); report('progress',{n:0});
}
setInterval(()=>{ if(state==='running') saveNow(); },5000);
$('start').onclick=()=>start(); addEventListener('lanternplay',()=>start(window.hostSave));
function win(){ state='festival'; release(); festival=0; lastBurst=-1; sfx.win(); report('gameover',{score}); report('save',{data:{v:2,lit:[],score:0}}); $('hud').hidden=true; }
function collect(l){
  light(l); score+=100; sfx.chime(); const mate=soc.mate(); if(mate&&soc.dist(mate)<11){ score+=50; if(Math.random()<.5) soc.say(mate,pickL(['Team light! +50 ✨','We did it! 🎉','So pretty together 🏮'])); }
  burst(l.x,l.y,l.z,42,3.4,'#ffc75d',1.3); session++;
  if(litIn(l.town)===l.town.lamps.length){ score+=500; show={t:l.town,n:9,next:0}; sfx.win(); toast(l.town.name,'All lit! +500'); }
  hud(); report('score',{score}); report('progress',{n:session}); saveNow(); if(!left()) win();
}
// the arrow leads to the closest dark lantern; if it is in another town, to the bridge on the way
function guide(){
  let best=null,bd=1e9; const here=townAt(pos.x,pos.z), bridgeCost=l=>l.town===here?0:(l.town===TOWNS[0]||here===TOWNS[0]?400:800);
  for(const l of lamps) if(!l.lit){ const d=Math.hypot(l.x-pos.x,l.z-pos.z)+bridgeCost(l); if(d<bd){ bd=d; best=l; } } if(!best) return;
  let tx=best.x,tz=best.z,label=''; if(best.town!==here){ const b=BRIDGES.find(b=>b.town===(here===TOWNS[0]?best.town:here)), out=here===TOWNS[0], a=pos.x*b.ux+pos.z*b.uz, lat=Math.abs(pos.x*b.uz-pos.z*b.ux), r=(out?a>b.r0-4:a<b.r1+4)&&lat<5?(out?b.r1+8:b.r0-8):(out?b.r0:b.r1); tx=b.ux*r; tz=b.uz*r; label=out?best.town.name:'Lantern Harbour'; }
  $('arrow').style.transform='rotate('+(view+orbit-Math.atan2(tx-pos.x,tz-pos.z))+'rad)'; $('distance').textContent=(label?label+' · ':'')+Math.ceil(Math.hypot(tx-pos.x,tz-pos.z))+' m';
}

// ---------- controls ----------
const input=renderer.domElement;
input.addEventListener('pointerdown',e=>{ if(state!=='running') return;
  // the first finger (or the left mouse button) always drives, wherever it lands; a second finger or the right button looks around
  if(driveId===null&&e.button!==2){ driveId=e.pointerId; startX=e.clientX; startY=e.clientY; place(); nub.style.transform=''; joy.hidden=false; }
  else if(lookId===null){ lookId=e.pointerId; lastX=e.clientX; lastY=e.clientY; } else return; try{ input.setPointerCapture(e.pointerId); }catch(_){} });
const place=()=>{ joy.style.left=startX+'px'; joy.style.top=Math.min(startY,innerHeight-116)+'px'; };
input.addEventListener('contextmenu',e=>e.preventDefault());
input.addEventListener('pointermove',e=>{ if(e.pointerId===driveId){ let x=(e.clientX-startX)/46,y=(startY-e.clientY)/46; const n=Math.hypot(x,y);
    // the stick's base trails a finger that runs past the rim, so straightening up is always a short move away
    if(n>1){ x/=n; y/=n; startX=e.clientX-x*46; startY=e.clientY+y*46; place(); }
    stickX=x; stickY=y; nub.style.transform='translate('+x*24+'px,'+(-y*24)+'px)'; }
  else if(e.pointerId===lookId){ orbit-=(e.clientX-lastX)*.009; pitch=clamp(pitch+(e.clientY-lastY)*.004,.08,.95); lastX=e.clientX; lastY=e.clientY; } });
const up=e=>{ if(e.pointerId===driveId){ driveId=null; stickX=stickY=0; joy.hidden=true; } if(e.pointerId===lookId) lookId=null; }; for(const n of ['pointerup','pointercancel','lostpointercapture']) input.addEventListener(n,up);
const okKeys=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
addEventListener('keydown',e=>{ if(state==='running'&&okKeys.has(e.code)){ e.preventDefault(); keys.add(e.code); } }); addEventListener('keyup',e=>keys.delete(e.code)); addEventListener('blur',release);
const key=(...c)=>+c.some(k=>keys.has(k));

function drive(dt){
  const kx=key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'), ky=key('ArrowUp','KeyW')-key('ArrowDown','KeyS'), push=Math.hypot(stickX,stickY), ang=Math.atan2(stickX,stickY), back=ky<0||(push>.3&&Math.abs(ang)>2.4);
  // a stick pushed roughly forward means straight on: nobody holds a thumb or a mouse perfectly upright
  const su=push>.25&&!back?Math.sign(ang)*clamp((Math.abs(ang)-.36)/.95,0,1):0, u=clamp(su+kx,-1,1), go=back?-1:clamp(ky+(push>.15?Math.min(1,push*1.3):0),0,1), stop=key('Space'), brake=stop||go*speed<-.2;
  if(brake&&Math.abs(speed)>4&&Math.random()<.4) burst(pos.x,pos.y+.2,pos.z,2,.9,'#8a7a62',.5);
  const side=Math.abs(u)>.5?Math.sign(u):0; if(side&&side===heldSide) held+=dt; else { held=0; heldSide=side; }
  let l=speed>1.5?lane(pos.x,pos.z,heading):null, rate=0, onStreet=false;
  // On a street the scooter keeps to it by itself; a nudge only moves it to that side. Holding left or right takes the next street
  // on that side, all the way round the corner. Where there is none, it leaves the street, and keeping on holding turns it right round.
  if(turnTo){ const c=along(turnTo.id,pos.x,pos.z,heading); turnTo.t+=dt; if(!c||turnTo.t>5||go<=0||(side&&side!==turnTo.side)||(turnTo.t>.3&&Math.hypot(pos.x-turnTo.x,pos.z-turnTo.z)<.4*turnTo.t)) turnTo=null; else if(Math.abs(c.off)<1.2&&Math.abs(c.diff)<.3){ street=turnTo.id; turnTo=null; held=Math.min(held,-.8); } else { l=c; onStreet=true; } }
  if(!turnTo&&held>.2&&speed>1.5){ const id=nextTurn(pos.x,pos.z,heading,side,l&&l.id); if(id){ turnTo={id,side,t:0,x:pos.x,z:pos.z}; } }
  if(!turnTo&&l&&held<.38){ onStreet=true; street=l.id; }
  if(!turnTo&&!onStreet&&held>.38&&street){ const c=along(street,pos.x,pos.z,heading); if(c&&side*c.diff>1.5&&Math.abs(c.off)<14){ const id=street.slice(0,-1)+(street.endsWith('+')?'-':'+'); turnTo={id,side,t:0,x:pos.x,z:pos.z}; } }
  if(!onStreet&&!held&&!turnTo) street=null;
  const corner=turnTo&&l?clamp(1.5-Math.abs(l.off)/9,0,1)*Math.min(1,Math.abs(l.diff)):0;
  speed=damp(speed,stop?0:go*(go<0?4:11*(1-Math.max(Math.abs(turnS)*.38,corner*.45))),brake||corner>.3?4:1.9,dt);
  if(onStreet){ const reach=turnTo?1.35:.36, want=l.diff-clamp((l.off+(turnTo||held<0?0:u*1.7))*(turnTo?.3:.17),-reach,reach); rate=clamp(want*3.4,-2.5,2.5)+l.bend*speed; }
  turnS=damp(turnS,onStreet?0:u,u?5:10,dt);
  if(!onStreet) rate=-turnS*(speed<-.2?-1:1)*Math.max(1.15,1.95-Math.abs(speed)*.075)*Math.min(1,Math.abs(speed)/2+.15);
  // something solid or the sea ahead: lean towards the open side instead of running into it
  if(speed>2&&!onStreet){ const clear=(h,far)=>{ for(let d=1.2;d<=far;d+=.8) if(!free(pos.x+Math.sin(h)*d,pos.z+Math.cos(h)*d)) return d; return 99; }, far=2+speed*.42, d0=clear(heading,far);
    if(d0<99){ const s0=u?-Math.sign(u):dodge||1; let pick=0; for(const a of [.3,.6,.95,1.35]){ if(clear(heading+a*s0,far)===99){ pick=s0; break; } if(clear(heading-a*s0,far)===99){ pick=-s0; break; } } if(pick){ dodge=pick; rate+=pick*(1-d0/(far+1))*3.2; } } else dodge=0; }
  spin=damp(spin,rate,14,dt); heading+=spin*dt; lean=damp(lean,-spin*.8*Math.min(Math.abs(speed)*.04,.36),8,dt);
  const x=pos.x+Math.sin(heading)*speed*dt, z=pos.z+Math.cos(heading)*speed*dt; if(free(x,z)){ pos.x=x; pos.z=z; } else if(free(x,pos.z)){ pos.x=x; speed*=1-1.5*dt; } else if(free(pos.x,z)){ pos.z=z; speed*=1-1.5*dt; } else speed*=.65;
  const y=ground(pos.x,pos.z), f=ground(pos.x+Math.sin(heading)*.8,pos.z+Math.cos(heading)*.8), b=ground(pos.x-Math.sin(heading)*.8,pos.z-Math.cos(heading)*.8); pos.y=damp(pos.y,y,18,dt); tiltX=damp(tiltX,-Math.atan2(f-b,1.6),9,dt);
  for(const l of lamps) if(!l.lit&&Math.hypot(pos.x-l.x,pos.z-l.z)<3.3) collect(l);
  const t=townAt(pos.x,pos.z); if(t!==town&&Math.hypot(pos.x-t.x,pos.z-t.z)<t.R*.95){ town=t; hud(); toast(t.name,litIn(t)+' of '+t.lamps.length+' lanterns lit'); }
  guide();
}
function follow(dt){
  if(lookId===null&&Math.abs(speed)>.5) orbit=damp(Math.atan2(Math.sin(orbit),Math.cos(orbit)),0,1.5,dt);
  // the camera swings round a moment after the scooter, so small corrections do not shake the whole view
  view+=Math.atan2(Math.sin(heading-view),Math.cos(heading-view))*(1-Math.exp(-dt*3));
  const a=view+orbit, want=8.6+Math.abs(speed)*.12; aim.copy(pos); aim.y+=2.25; off.set(-Math.sin(a)*Math.cos(pitch),Math.sin(pitch),-Math.cos(a)*Math.cos(pitch)); let len=want;
  for(let t=.6;t<=want;t+=.3){ const x=aim.x+off.x*t,y=aim.y+off.y*t,z=aim.z+off.z*t; if(y<ground(x,z)+.5||hit(x,z,.35,y)){ len=Math.max(2.4,t-.5); break; } }
  camLen=len<camLen?damp(camLen,len,16,dt):damp(camLen,len,2.5,dt); camera.position.copy(aim).addScaledVector(off,camLen); camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.5); aim.x+=Math.sin(a)*2; aim.z+=Math.cos(a)*2; camera.lookAt(aim);
}
function moveRiders(dt){
  for(const r of riders){ r.cool-=dt; if(r.hop>0) r.hop-=dt; let face=r.face, sp=0;
    if(r.follow){ const tx=pos.x-Math.sin(heading)*3.8+Math.cos(heading)*1.6, tz=pos.z-Math.cos(heading)*3.8-Math.sin(heading)*1.6, dx=tx-r.x, dz=tz-r.z, d=Math.hypot(dx,dz); sp=Math.min(d*2.2,16); if(d>.05){ r.x+=dx/d*sp*dt; r.z+=dz/d*sp*dt; } face=d>.4?Math.atan2(dx,dz):heading; }
    else if(r.wait>0) r.wait-=dt;
    else { if(!r.pts) nextLeg(r); const p=r.pts[r.k], q=r.pts[r.k+1]; if(!q){ r.at=r.to; r.pts=null; } else { const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1, tx=q[0]-dz/l*.95, tz=q[1]+dx/l*.95, ex=tx-r.x, ez=tz-r.z, d=Math.hypot(ex,ez); sp=r.v; if(d<.5) r.k++; else { r.x+=ex/d*sp*dt; r.z+=ez/d*sp*dt; face=Math.atan2(ex,ez); } }
      if(r.cool<=0){ r.cool=9+Math.random()*8; const l=lamps.find(l=>l.lit&&Math.hypot(l.x-r.x,l.z-r.z)<4.5); if(l&&Math.random()<.5){ r.wait=3; if(soc.dist(r.sp)<40) soc.say(r.sp,pickL(['Love this glow ✨','Thanks for lighting this one! 🏮','So cozy here'])); } } }
    // nobody rides through anybody
    for(const o of [pos,...riders]) if(o!==r){ const dx=r.x-o.x,dz=r.z-o.z,d=Math.hypot(dx,dz); if(d<1.9&&d>.01){ const k=(1.9-d)*Math.min(1,dt*7)/d, sx=(dx+dz*.9)*k, sz=(dz-dx*.9)*k; if(free(r.x+sx,r.z+sz)){ r.x+=sx; r.z+=sz; } } }
    const dif=Math.atan2(Math.sin(face-r.face),Math.cos(face-r.face)); r.face+=dif*Math.min(1,dt*6); r.speed=damp(r.speed,sp,4,dt); r.o.root.position.set(r.x,ground(r.x,r.z)+(r.hop>0?Math.sin(r.hop*TAU)*.3:0),r.z); r.o.root.rotation.y=r.face;
    const far=Math.hypot(r.x-camera.position.x,r.z-camera.position.z); r.o.root.visible=far<130; if(far<60) r.o.update(now,r.speed,clamp(-dif*.6,-.3,.3),clamp(dif,-1,1)); }
}
function labels(){ camera.updateMatrixWorld(); for(const r of riders){ proj.copy(r.o.root.position); const d=proj.distanceTo(camera.position); proj.y+=3.05; proj.project(camera); r.tag.hidden=state!=='running'||d>26||proj.z>1||Math.abs(proj.x)>1||Math.abs(proj.y)>.97; if(!r.tag.hidden) r.tag.style.transform='translate('+((proj.x*.5+.5)*innerWidth)+'px,'+((.5-proj.y*.5)*innerHeight)+'px) translate(-50%,-100%)'; } }

// every town has its own light; crossing a bridge blends one sky into the next, and lit lanterns bring the evening on
const wsum={}; const tmpC=C(0), airV=new T.Vector3();
function atmosphere(dt,p,snap){
  let sum=0; const w=TOWNS.map(t=>{ const d=Math.hypot(p.x-t.x,p.z-t.z), v=Math.pow(clamp(1-(d-50)/95,0,1),1.5)+1e-5; sum+=v; return v; }), k=snap?1:1-Math.exp(-dt*2.5);
  for(const c in look){ tmpC.setRGB(0,0,0); TOWNS.forEach((t,i)=>{ const q=t.c[c], v=w[i]/sum; tmpC.r+=q.r*v; tmpC.g+=q.g*v; tmpC.b+=q.b*v; }); look[c].lerp(tmpC,k); }
  let goal=0; TOWNS.forEach((t,i)=>{ goal+=w[i]/sum*Math.min(1,litIn(t)/t.lamps.length*.92+count/lamps.length*.25); }); if(state==='intro') goal=.12; dusk=snap?goal:damp(dusk,goal,1,dt); const D=window.__dusk??dusk; U.dusk.value=D;
  S.top.value.copy(look.top).lerp(look.nTop,D); S.mid.value.copy(look.mid).lerp(look.nMid,D); S.hor.value.copy(look.hor).lerp(look.nHor,D); S.sunC.value.copy(look.sun); scene.fog.color.copy(S.hor.value); seaM.uniforms.fogC.value.copy(S.hor.value);
  hemi.color.copy(look.hemi).lerp(tmpC.set('#8f9be0'),D*.75); hemi.groundColor.copy(look.gnd).lerp(tmpC.set('#3a3a66'),D*.7); hemi.intensity=2.35-D*1.2; sun.color.copy(look.sun).lerp(tmpC.set('#9fb0ff'),D); sun.intensity=3-D*2.1; own.intensity=2+D*26; movers.cloudMat.emissive.copy(S.mid.value); movers.cloudMat.emissiveIntensity=.5-D*.25; movers.cloudMat.color.setRGB(1,1,1).lerp(tmpC.set('#7a78b8'),D);
  S.aur.value=damp(S.aur.value,w[2]/sum,1.5,snap?9:dt); U.rim.value.copy(look.sun).multiplyScalar(1-D*.6);
  const i=w.indexOf(Math.max(...w)), A=AIRS[TOWNS[i].id]; airU.col.value.lerp(A.c,k); airU.size.value=damp(airU.size.value,A.s,2,snap?9:dt); airU.add.value=A.add; airV.set(...A.v).multiplyScalar(dt); airU.off.value.add(airV); airU.mid.value.copy(p); airU.mid.value.y+=5;
}
function animate(dt){
  me.root.position.copy(pos); me.root.rotation.set(0,heading,0); me.tilt.rotation.x=tiltX; me.update(now,speed,lean,-turnS);
  lamps.forEach(l=>{ if(l.lit){ l.age+=dt; const a=Math.min(1,l.age*1.5); U.lit.value[l.i]=l.age>8?1:a+Math.sin(Math.min(1,l.age*.9)*Math.PI)*.8; } });
  movers.blades.rotation.z=now*.5; movers.boats.forEach((b,i)=>{ b.position.y=-.62+Math.sin(now*1.2+i)*.1; b.rotation.z=Math.sin(now*.9+i)*.05; b.rotation.x=Math.sin(now*.7+i*2)*.03; });
  movers.clouds.forEach((c,i)=>{ c.position.x+=dt*(.5+i%3*.2); if(c.position.x>300) c.position.x=-300; }); movers.balloons.forEach((b,i)=>{ b.position.y=b.userData.y+Math.sin(now*.35+i*2)*1.6; b.position.x=b.userData.x+Math.sin(now*.12+i)*4; b.rotation.y=now*.06+i; });
  gulls.forEach((g,i)=>{ const a=now*.16+i*.7, r=26+i%4*7; g.position.set(Math.sin(a)*r-4,15+i%5*1.6+Math.sin(a*3)*1.2,58+Math.cos(a)*r*.6); g.rotation.y=a+Math.PI/2; const f=Math.sin(now*5+i)*.5*(.4+.6*(Math.sin(now*.6+i*2)>0)); g.children[0].rotation.z=-f; g.children[1].rotation.z=f; });
  own.position.set(pos.x,pos.y+2.6,pos.z);
}
function fireworks(t,x,y,z){ burst(t.x+x,ground(t.x,t.z)+y,t.z+z,95,8+Math.random()*4,pickL(['#ffd05b','#ff7e83','#7ff5e8','#dba0ff','#ffb36b']),1.9); }
function resize(){ camera.aspect=innerWidth/innerHeight; camera.fov=camera.aspect<.8?62:52; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); px.value=innerHeight*dpr/(2*Math.tan(camera.fov*Math.PI/360)); }
resize(); addEventListener('resize',resize);

// ---------- loop ----------
let last=performance.now(), slow=0, frames=0, tock=false, shadeTown=null;
function loop(t){
  const real=(t-last)/1000, dt=Math.min(.05,Math.max(0,real)); last=t; if(document.hidden&&!window.__force) return; now+=dt; U.time.value=now;
  // phones that struggle get a slightly softer picture instead of a slower game
  if(state==='running'&&real<.2){ frames++; slow+=real; if(frames===45){ if(slow/45>1/38&&dpr>1){ dpr=Math.max(1,dpr-.25); renderer.setPixelRatio(dpr); resize(); } frames=slow=0; } }
  if(state==='running'){ elapsed+=dt; drive(dt); if(state==='running'&&!window.__cam) follow(dt); }
  if(state==='intro'){ const a=.5+now*.035; camera.position.set(Math.sin(a)*62,26,Math.cos(a)*62); camera.lookAt(0,6,0); }
  if(state==='festival'||state==='end'){ festival+=dt; const c=town||TOWNS[0], a=festival*.12+.4; camera.position.set(c.x+Math.sin(a)*46,ground(c.x,c.z)+17,c.z+Math.cos(a)*46); camera.lookAt(c.x,ground(c.x,c.z)+11,c.z); if(festival-lastBurst>.35){ fireworks(c,Math.random()*36-18,20+Math.random()*12,Math.random()*36-18); lastBurst=festival; }
    if(state==='festival'&&festival>2.4){ state='end'; $('title').innerHTML='The islands<br>are aglow'; $('info').textContent=lamps.length+' lanterns lit · '+Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0')+' · '+score+' points'; $('start').textContent='Ride again'; $('panel').hidden=false; } }
  if(show){ show.next-=dt; if(show.next<=0){ fireworks(show.t,Math.random()*30-15,18+Math.random()*8,Math.random()*30-15); show.next=.4; if(--show.n<=0) show=null; } }
  if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('on'); }
  if(window.__cam) window.__cam(camera,pos);
  const focus=state==='running'?pos:state==='intro'?aim.set(0,8,0):town||TOWNS[0]; atmosphere(dt,window.__cam?(window.__focus||pos):focus,!ready);
  moveRiders(dt); animate(dt); crowd.update(now,state==='intro'?TOWNS[0]:window.__focus||pos); updateSparks(dt); labels(); soc.update(dt,state==='running');
  // the sun stands still, so a town's shadows are drawn once on arrival and kept; people and scooters carry their own soft ones
  const st=townAt((window.__focus||focus).x,(window.__focus||focus).z); if(st!==shadeTown){ shadeTown=st; const y=ground(st.x,st.z)*.5; sun.target.position.set(st.x,y,st.z); sun.position.copy(sun.target.position).addScaledVector(DIR,110); renderer.shadowMap.needsUpdate=true; }
  blobs();
  // far grass is too small to see
  if((tock=!tock)||!ready){ for(const m of movers.tufts){ const c=m.geometry.boundingSphere.center; m.visible=Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<85; } }
  sky.position.copy(camera.position); sea.position.x=camera.position.x; sea.position.z=camera.position.z; renderer.render(scene,camera);
  if(!ready){ ready=true; report('ready'); }
}
document.addEventListener('visibilitychange',()=>{ last=performance.now(); release(); });
$('info').textContent=phone?'Four towns, three bridges. Steer with one thumb and ride close to a lantern to light it.':'Four towns, three bridges. Drive with WASD or the arrow keys and ride close to a lantern to light it.';
$('start').disabled=false; if(window.pendingPlayFlag&&window.pendingPlayFlag()) start(window.hostSave);
window.__g={scene,sun,get state(){return state},get heading(){return heading},set heading(v){heading=view=v},pos,lamps,towns:TOWNS,ground,free,renderer,riders,collect,world,start,get speed(){return speed},get street(){return street},get view(){return view},get count(){return count}};
// shaders are prepared in the background, so the feed around the game never freezes while it loads
const go=()=>{ last=performance.now(); renderer.setAnimationLoop(loop); };
camera.position.set(30,26,54); camera.lookAt(0,6,0); atmosphere(0,TOWNS[0],true); renderer.compileAsync(scene,camera).then(go,go);
