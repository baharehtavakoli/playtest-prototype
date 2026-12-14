import * as T from 'three';
import {social} from '../_kit/social.js';
import {sound} from '../_kit/sound.js';
const sfx=sound({root:65,scale:[0,2,4,7,9],tempo:.75,air:'waves',pad:[0,4,7,9]});
let ready=false;
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, clamp = T.MathUtils.clamp;
const polar = (r,a) => [r*Math.sin(a),r*Math.cos(a)];
const height = r => 1.65 + 7.5*Math.pow(Math.max(0,1-r/57),1.55);
const ground = (x,z) => height(Math.hypot(x,z));
const scene = new T.Scene(), camera = new T.PerspectiveCamera(60,1,.08,460);
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(error){$('info').textContent='This browser needs WebGL 2 to open Lantern Town.';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;$('world').append(renderer.domElement);
scene.fog=new T.FogExp2(0xffc09b,.006);
const hemi=new T.HemisphereLight(0xffe6cb,0x91c5ba,1.8);scene.add(hemi);
const sun=new T.DirectionalLight(0xffdfaa,2.7);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:130});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.055;
scene.add(sun,sun.target);
const skyU={dusk:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(350,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,
vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform float dusk;varying vec3 dir;void main(){vec3 d=normalize(dir);float h=max(d.y,0.);vec3 col=mix(vec3(1.,.53,.32),vec3(.055,.19,.43),smoothstep(0.,.68,h));vec3 night=mix(vec3(.55,.27,.42),vec3(.03,.05,.16),smoothstep(0.,.5,h));col=mix(col,night,dusk);float s=distance(d,normalize(vec3(-.65,.18-dusk*.16,-.75)));col+=vec3(1.,.68,.26)*(1.-smoothstep(.043,.049,s)+.25*exp(-9.*s))*(1.-dusk*.75);float st=fract(sin(dot(floor(d*260.),vec3(12.9,78.2,37.7)))*43758.5);col+=vec3(.9,.92,1.)*step(.996,st)*smoothstep(.15,.5,h)*dusk;gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`}));
scene.add(sky);
let seed=8421;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const pick = a => a[Math.floor(rand()*a.length)];
const shapes={box:new T.BoxGeometry(1,1,1),post:new T.CylinderGeometry(.5,.5,1,8),ball:new T.IcosahedronGeometry(.6,0),cone:new T.ConeGeometry(.7,1,7),roof:new T.ConeGeometry(.7071,1,4).rotateY(Math.PI/4),wheel:new T.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2)};
const matte=new T.MeshStandardMaterial({flatShading:true,roughness:.93});
const warm=new T.MeshStandardMaterial({color:0xffd890,emissive:0xffae40,emissiveIntensity:1.6});
const temp=new T.Object3D(), identity=new T.Matrix4(), batches=new Map(), colliders=[];
function frame(x,y,z,a=0){temp.position.set(x,y,z);temp.rotation.set(0,a,0);temp.scale.setScalar(1);temp.updateMatrix();return temp.matrix.clone();}
function part(shape,color,x,y,z,w,h,d,base=identity,rx=0,ry=0,rz=0,kind='solid'){
 temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);temp.updateMatrix();
 const key=shape+kind;if(!batches.has(key))batches.set(key,{shape,kind,items:[]});
 const items=batches.get(key).items;items.push({m:temp.matrix.clone().premultiply(base),color});return items.length-1;
}
function surface(rings,colour){
 const pos=[],idx=[],steps=96;
 for(const [r,y] of rings)for(let j=0;j<=steps;j++){const [x,z]=polar(r,j*TAU/steps);pos.push(x,y,z);}
 for(let k=0;k<rings.length-1;k++)for(let j=0;j<steps;j++){const i=k*(steps+1)+j;idx.push(i,i+1,i+steps+1,i+1,i+steps+2,i+steps+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:colour,side:T.DoubleSide,flatShading:true}));mesh.receiveShadow=true;scene.add(mesh);
}
surface(Array.from({length:58},(_,i)=>[i,height(i)]),'#82c661');
surface([[57,height(57)],[59,.45],[62,-1]],'#edc68b');
surface([[0,-.62],[310,-.62]],'#30bdbe');
for(const r of [14,30,46])surface([[r-2,height(r-2)+.04],[r+2,height(r+2)+.04]],'#ecd098');
for(let n=0;n<5;n++)for(let r=3;r<54;r+=1.5){
 const a=n*TAU/5,[x,z]=polar(r,a);
 const grade=Math.atan((height(r-.75)-height(r+.75))/1.5);
 part('box','#e8c994',0,0,0,2.8,.055,1.58,frame(x,height(r)+.04,z,a),grade,0,0,'path');
}
for(let i=0;i<240;i++){
 const [x,z]=polar(65+rand()*120,rand()*TAU);
 part('box','#94e0d4',x,-.58,z,.8+rand()*4,.03,.1+rand()*.21);
}
const roofs=['#da604c','#f69443','#8262a5','#417caa','#c45758'], walls=['#fff0c4','#f7c8a8','#b6dbc3','#ffdfac'];
const lamps=[], litWindows=[],glass=[],villagers=[];
for(const [ring,total] of [[14,5],[30,9],[46,11]]){
 for(let j=0;j<total;j++){
  let a=(j+.44)*TAU/total;
  // Leave every radial street open at its junction.
  const step=TAU/5,near=Math.round(a/step)*step;
  if(Math.abs(a-near)*(ring-5)<4)a=near+(a>=near?1:-1)*4/(ring-5);
  const [x,z]=polar(ring-5.3,a),y=ground(x,z),base=frame(x,y,z,a);
  const colour=pick(roofs),w=3.8+rand()*.8,h=2.9+rand();
  part('box',pick(walls),0,h/2-.2,0,w,h+.4,3.4,base);
  part('roof',colour,0,h+.92,0,w+.85,1.85,4.25,base);
  part('box','#bb836a',1.15,h+1.2,-.5,.56,1.8,.58,base);
  part('box','#804f41',0,1,1.74,.91,2,.15,base);
  part('box',colour,0,2.25,1.99,1.42,.18,.72,base);
  const wins=[];
  for(const side of [-1,1]){
   part('box','#faf0cd',side*1.35,1.83,1.74,.99,1.09,.15,base);
   wins.push(part('box','#48616b',side*1.35,1.83,1.84,.74,.8,.1,base,0,0,0,'window'));
   part('box','#fff0ce',side*1.35,1.83,1.91,.07,.84,.05,base);
   part('box','#fff0ce',side*1.35,1.83,1.91,.78,.07,.05,base);
  }
  colliders.push({x,z,r:Math.hypot(w/2,1.7),top:y+h+1.85});
  const [lx,lz]=polar(ring-1.55,a+.047),ly=ground(lx,lz);
  part('post','#454e56',lx,ly+1.25,lz,.15,2.5,.15);
  part('post','#57595d',lx,ly+2.5,lz,.62,.14,.62);
  glass.push(part('post','#9aacac',lx,ly+2.85,lz,.53,.6,.53,identity,0,0,0,'lamp'));
  part('roof','#48515c',lx,ly+3.32,lz,.78,.4,.78);
  lamps.push({x:lx,y:ly+2.85,z:lz,lit:false,age:0,base});litWindows.push(wins);
  for(let f=0;f<4;f++)part('box','#fff0cb',-2.8,.55,-1.8+f*.85,.13,1.12,.13,base);
  part('box','#eedab7',-2.8,.71,-.53,.11,.15,2.8,base);
 }
}
for(let n=0;n<145;n++){
 const r=5+rand()*49,a=rand()*TAU,[x,z]=polar(r,a);
 if([14,30,46].some(v=>Math.abs(r-v)<3.8)||Math.abs(Math.sin(2.5*a))*r/2.5<2.6||colliders.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+1.7))continue;
 const y=height(r),s=.75+rand()*.65;
 part('post','#946243',x,y+s,z,.43*s,2*s,.43*s);
 part('ball',pick(['#43865a','#549a61','#6eab53']),x,y+2.6*s,z,2.6*s,3*s,2.5*s);
 colliders.push({x,z,r:.55*s,top:y+4*s});
}
for(let i=0;i<1500;i++){
 const r=Math.sqrt(rand())*56,a=rand()*TAU,[x,z]=polar(r,a);
 if([14,30,46].some(v=>Math.abs(v-r)<2.2)||Math.abs(Math.sin(2.5*a))*r/2.5<1.6)continue;
 const y=height(r);part('cone','#589849',x,y+.13,z,.19,.37,.2);
 if(i%3===0)part('ball',pick(['#fff6d5','#f5a748','#ed8198']),x,y+.34,z,.26,.17,.24);
}
function single(shape,col,parent,x,y,z,w,h,d){
 const mesh=new T.Mesh(shapes[shape],new T.MeshStandardMaterial({color:col,flatShading:true}));
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}
const millY=height(0),mill=new T.Group();scene.add(mill);mill.position.set(0,millY,0);
single('post','#fff0c7',mill,0,2.6,0,3.6,5.5,3.6);
single('cone','#b65d49',mill,0,6,0,3.5,2.2,3.5);
const blades=new T.Group();mill.add(blades);blades.position.set(0,4.7,1.89);
for(let j=0;j<4;j++){const arm=new T.Group();blades.add(arm);arm.rotation.z=j*Math.PI/2;
 single('box','#925b42',arm,0,1.55,0,.13,3.2,.12);
 single('box','#fff2cb',arm,.28,2.15,0,.52,1.9,.09);}
colliders.push({x:0,z:0,r:2,top:millY+7});
const boats=[];
for(let i=0;i<6;i++){
 const b=new T.Group();scene.add(b);const [x,z]=polar(65+i*.9,2.8+i*.14);b.position.set(x,0,z);b.rotation.y=i*.86;
 single('ball',pick(roofs),b,0,0,0,2.4,1.3,5.4);single('post','#805f4f',b,0,1.7,0,.12,3.5,.12);
 single('cone','#fff4cb',b,.39,1.9,0,1.8,2.8,.15);boats.push(b);
}
for(let j=0;j<12;j++){part('box','#aa7753',0,1.15,-55-j*1.05,3,.22,1);
 if(j%3===0)for(const x of [-1.25,1.25])part('post','#936c51',x,.22,-55-j*1.05,.28,2.4,.28);}
const clouds=[],gulls=[];
for(let i=0;i<9;i++){const [x,z]=polar(115,i*TAU/9),o=new T.Group();scene.add(o);o.position.set(x,18+rand()*13,z);
 for(let j=0;j<3;j++)single('ball','#fff0d8',o,j*3,j%2,0,7,3+j%2,3.5);
 clouds.push({o,x});}
for(let i=0;i<7;i++){const b=new T.Group();scene.add(b);
 for(const s of [-1,1]){const wing=single('ball','#fff5e3',b,s*.46,0,0,.98,.12,.29);wing.rotation.z=s*.28;}gulls.push(b);}
// Mobile actors share the same primitive batches as the scenery.
const moving=[];
function actor(){return {root:new T.Object3D(),parts:[]};}
function piece(actor,shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const id=part(shape,color,x,y,z,w,h,d,identity,rx,ry,rz,'actor'),key=shape+'actor';
 const p={id,key,local:batches.get(key).items[id].m.clone()};actor.parts.push(p);return p;
}
function costume(o,col,scooter){
 const dy=scooter ? .46 : 0;
 piece(o,'box',scooter?'#48818b':col,0,.94+dy,0,.59,.76,.43);
 piece(o,'ball','#c89373',0,1.56+dy,0,.67,.75,.67);
 piece(o,'ball',scooter?col:'#6d493e',0,1.77+dy,-.035,.75,.48,.76);
 for(const s of [-1,1]){
  piece(o,'box','#314d62',s*.16,.37+dy,.04,.22,.52,.23);
  piece(o,'box','#684838',s*.16,.12+dy,.1,.23,.19,.37);
 }
 if(!scooter){piece(o,'box',col,-.37,1.03,0,.2,.55,.2);
  o.arm=piece(o,'box',col,.44,1.32,0,.19,.62,.21,0,0,-.6);return;}
 piece(o,'box','#d7a15f',0,1.39,-.26,.42,.47,.2);
 piece(o,'box','#875f44',0,1.49,-.375,.42,.1,.05);
 piece(o,'box','#ffe09b',0,1.46,-.41,.09,.12,.035);
 piece(o,'box','#fff0ca',0,2.15,-.025,.11,.12,.49);
 for(const s of [-1,1])piece(o,'box','#48818b',s*.31,1.47,.24,.2,.23,.64);
 for(const z of [-.64,.68])piece(o,'wheel','#273d4c',0,.31,z,.23,.62,.62);
 piece(o,'box',col,0,.44,0,.51,.24,1.44);
 piece(o,'ball',col,0,.61,-.48,.73,.63,.99);
 piece(o,'box','#66453c',0,.88,-.27,.57,.17,.71);
 piece(o,'box',col,0,.95,.62,.48,1.27,.23,-.13);
 piece(o,'box','#47566a',0,1.46,.54,.79,.12,.13);
 piece(o,'ball','#fff2ba',0,1.35,.75,.31,.31,.21);
}
const player=actor();costume(player,'#e96649',true);moving.push(player);
const riderCols=['#3DF5C4','#FFA94D','#B197FC','#4DABF7','#FF6FAE','#FFD43B','#63E6BE'];
const riders=['Nova','Mira','Juno','Rafi','Pip','Ava','Sam'].map((name,i)=>{
 const o=actor();costume(o,[...roofs,'#2f9e8f','#e8a33d'][i],true);moving.push(o);
 const tag=document.createElement('span');tag.className='tag';tag.textContent=name;$('names').append(tag);
 return {o,tag,name,col:riderCols[i],r:[14,30,46,30,46,14,30][i],a:i*.9,v:(i%2?-1:1)*(2.6+i*.31),mode:'ring',r2:0,x:0,z:0,cool:2+i,wait:0,hop:0};
});
for(const l of lamps){const o=actor();costume(o,pick(roofs),false);villagers.push(o);moving.push(o);o.root.scale.setScalar(0);}
// Batch animated model components while keeping their scene-graph transforms.
const animatedParts=[];
for(const group of [mill,...boats,...gulls,...clouds.map(c=>c.o)]){
 group.traverse(node=>{
  if(!node.isMesh)return;
  const shape=Object.keys(shapes).find(k=>shapes[k]===node.geometry);
  const id=part(shape,node.material.color,0,0,0,1,1,1,identity,0,0,0,'actor');
  animatedParts.push({node,id,key:shape+'actor'});node.visible=false;
 });
}
for(const batch of batches.values()){
 const mesh=new T.InstancedMesh(shapes[batch.shape],matte,batch.items.length);
 batch.items.forEach(({m,color},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color));});
 mesh.castShadow=batch.kind!=='path';mesh.receiveShadow=true;batch.mesh=mesh;
 if(batch.kind==='actor'){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);}
 scene.add(mesh);
}
function overlay(key,ids){
 const src=batches.get(key),m=new T.InstancedMesh(shapes[src.shape],warm,ids.length);
 ids.forEach((id,i)=>m.setMatrixAt(i,src.items[id].m));m.count=0;m.frustumCulled=false;scene.add(m);return m;
}
const glowWindows=overlay('boxwindow',litWindows.flat()),glowGlass=overlay('postlamp',glass);
function illuminate(mesh,key,id){
 const batch=batches.get(key),matrix=batch.items[id].m;
 mesh.setMatrixAt(mesh.count++,matrix);mesh.instanceMatrix.needsUpdate=true;
 batch.mesh.setMatrixAt(id,hidden);batch.mesh.instanceMatrix.needsUpdate=true;
}
const hidden=new T.Matrix4().makeScale(0,0,0);
const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
gradient.addColorStop(0,'#fff6ca');gradient.addColorStop(.17,'#ffcb70bc');gradient.addColorStop(.5,'#ffae3b49');gradient.addColorStop(1,'#ff9c2400');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
const haloMaterial=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
for(const l of lamps){l.sprite=new T.Sprite(haloMaterial);l.sprite.position.set(l.x,l.y,l.z);l.sprite.scale.setScalar(3);l.sprite.visible=false;scene.add(l.sprite);}
const particles=[],num=2200,positions=new Float32Array(num*3),colors=new Float32Array(num*3);
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(positions,3));pg.setAttribute('color',new T.BufferAttribute(colors,3));pg.setDrawRange(0,0);
const sparks=new T.Points(pg,new T.PointsMaterial({size:.55,vertexColors:true,transparent:true,depthWrite:false,map:haloMaterial.map}));sparks.frustumCulled=false;scene.add(sparks);
function burst(x,y,z,n,power,color,life){
 const c=new T.Color(color);
 for(let i=0;i<n&&particles.length<num;i++){const a=rand()*TAU,k=rand()*2-1,s=power*(.4+.6*rand()),r=Math.sqrt(1-k*k);
 particles.push({x,y,z,vx:r*Math.cos(a)*s,vy:k*s+power*.2,vz:r*Math.sin(a)*s,t:life*(.6+.4*rand()),c});}
}
function updateParticles(dt){
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.t-=dt;if(p.t<=0){particles.splice(i,1);continue;}
 p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=3.8*dt;}
 particles.forEach((p,i)=>{positions.set([p.x,p.y,p.z],i*3);p.c.toArray(colors,i*3);});
 pg.setDrawRange(0,particles.length);pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
}
const keys=new Set(), joy=$('joy'), nub=$('nub');
const pickL=a=>a[Math.floor(Math.random()*a.length)];
const soc=social(camera,{range:16,headY:2.9,nobody:'No one is close — ride up to someone',
 ambient:p=>pickL(['The harbour looks amazing tonight 🌅','Who lit the square? So pretty ✨','Race you to the windmill! 🛵','I love this little town 🏡','Anyone seen the boats?']),
 waveReplies:['👋 Hi!','Beep beep! 🛵','Hey lamplighter!','Hello neighbour 👋'],
 teamYes:['Sure! I\'ll ride behind you 🛵','Let\'s light the town together!','Lead the way!'],teamLabel:'Riding with',
 teamEnd:['That was fun! See you around town 👋','Great ride, thanks!'],
 onGreet:p=>{const r=riders.find(x=>x.sp===p);if(r){r.hop=.5;if(r.mode!=='follow'){r.wait=Math.max(r.wait,2);}}},
 onTeam:p=>{const r=riders.find(x=>x.sp===p);if(r){r.mode='follow';}},
 onTeamEnd:p=>{const r=riders.find(x=>x.sp===p);if(r){r.r=Math.hypot(r.x,r.z);r.a=Math.atan2(r.x,r.z);r.r2=[14,30,46].reduce((b,v)=>Math.abs(v-r.r)<Math.abs(b-r.r)?v:b);r.mode='radial';}},
 answers:[[/race|مسابقه/i,['You\'re on! 🏁','Ha, try to keep up!']],[/lantern|light|lamp|چراغ|فانوس/i,['Follow the arrow at the top ⬆️','There are some on the outer street 👉']],[/thank|merci|مرسی|ممنون/i,['Anytime 💜','😊']],[/nice|cute|scooter|قشنگ|عالی/i,['Thanks! Yours is cuter 😄','🛵💨']]],
 replies:['😄','Beep beep! 🛵','Haha yes!','👍']});
riders.forEach(r=>r.sp=soc.add(r.name,r.col,r.o.root,2.9));
soc.setMe(player.root,2.7); window.__soc=soc;
let driveId=null,lookId=null,startX,startY,lastX,lastY,stickX=0,stickY=0,orbit=0,pitch=.3;
let state='intro',score=0,count=0,elapsed=0,heading=Math.PI-.15,speed=0,lean=0,now=0,festival=0,lastBurst=0,dustTime=0;
const pos=new T.Vector3(0,height(46),46),look=new T.Vector3(),eye=new T.Vector3(),offset=new T.Vector3(),projected=new T.Vector3(),matrix=new T.Matrix4();
const timeText=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const report=(type,extra={})=>parent.postMessage({src:'game',type,...extra},'*');
let session=0; // lanterns lit since this visit started: the platform turns it into mission progress
const saveNow=()=>report('save',{data:{lit:lamps.map((l,i)=>l.lit?i:-1).filter(i=>i>=0),score,x:pos.x,z:pos.z,heading}});
function release(){keys.clear();driveId=lookId=null;stickX=stickY=0;joy.hidden=true;}
function start(save){
 if(state==='running'||state==='festival')return;
 save=save&&save.lit&&save.lit.length<25?save:null;
 release();state='running';score=count=elapsed=festival=lastBurst=speed=lean=orbit=0;heading=Math.PI-.15;pitch=.3;
 pos.set(0,height(46),46);particles.length=0;glowWindows.count=glowGlass.count=0;
 lamps.forEach((l,i)=>{l.lit=l.sprite.visible=false;l.age=0;villagers[i].root.scale.setScalar(0);});
 for(const key of ['boxwindow','postlamp']){const b=batches.get(key);b.items.forEach((v,i)=>b.mesh.setMatrixAt(i,v.m));b.mesh.instanceMatrix.needsUpdate=true;}
 $('hud').hidden=false;$('panel').hidden=true;$('count').textContent='0/25';$('points').textContent='0';$('clock').textContent='0:00';
 if(save){save.lit.forEach(i=>light(lamps[i],i,true));score=save.score||count*100;if(save.x!=null&&free(save.x,save.z)){pos.set(save.x,ground(save.x,save.z),save.z);heading=save.heading;}
  $('points').textContent=score;$('count').textContent=count+'/25';}
 session=0;report('start');report('score',{score});report('progress',{n:0});updateGuide();
}
setInterval(()=>{if(state==='running')saveNow();},5000);
$('start').onclick=()=>start();window.addEventListener('lanternplay',()=>start(window.hostSave));
function win(){
 state='festival';release();festival=0;lastBurst=-1;sfx.win();
 report('gameover',{score});report('save',{data:{lit:[],score:0}});$('hud').hidden=true;
}
function light(l,i,quiet){
 l.lit=l.sprite.visible=true;count++;
 litWindows[i].forEach(id=>illuminate(glowWindows,'boxwindow',id));illuminate(glowGlass,'postlamp',glass[i]);
 if(quiet)l.age=1;
}
function collect(l,i){
 light(l,i);score+=100;sfx.chime();
 const mate=soc.mate();if(mate&&soc.dist(mate)<10){score+=50;if(Math.random()<.5)soc.say(mate,pickL(['Team light! +50 ✨','We did it! 🎉','So pretty together 🏮']));}
 burst(l.x,l.y,l.z,34,3.1,'#ffd15d',1.25);
 $('points').textContent=score;$('count').textContent=count+'/25';report('score',{score});
 session++;report('progress',{n:session});saveNow();
 if(count===25)win();
}
function updateGuide(){
 let nearest=null,best=Infinity;
 for(const l of lamps){const d=Math.hypot(l.x-pos.x,l.z-pos.z);if(!l.lit&&d<best){best=d;nearest=l;}}
 if(!nearest)return;
 const direction=Math.atan2(nearest.x-pos.x,nearest.z-pos.z);
 $('arrow').style.transform='rotate('+(heading+orbit-direction)+'rad)';
 $('distance').textContent=Math.ceil(best)+' m';
}
const input=renderer.domElement;
input.addEventListener('pointerdown',e=>{
 if(state!=='running')return;
 if(e.clientX<innerWidth/2&&driveId===null){driveId=e.pointerId;startX=e.clientX;startY=e.clientY;
 joy.style.left=startX+'px';joy.style.top=Math.min(startY,innerHeight-116)+'px';nub.style.transform='';joy.hidden=false;}
 else if(e.clientX>=innerWidth/2&&lookId===null){lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;}else return;
 input.setPointerCapture(e.pointerId);
});
input.addEventListener('pointermove',e=>{
 if(e.pointerId===driveId){let x=(e.clientX-startX)/40,y=(startY-e.clientY)/40;const norm=Math.max(1,Math.hypot(x,y));stickX=x/norm;stickY=y/norm;
 nub.style.transform='translate('+stickX*24+'px,'+(-stickY*24)+'px)';}
 else if(e.pointerId===lookId){orbit-=(e.clientX-lastX)*.009;pitch=clamp(pitch+(e.clientY-lastY)*.004,.14,.95);lastX=e.clientX;lastY=e.clientY;}
});
function up(e){if(e.pointerId===driveId){driveId=null;stickX=stickY=0;joy.hidden=true;}if(e.pointerId===lookId)lookId=null;}
for(const event of ['pointerup','pointercancel','lostpointercapture'])input.addEventListener(event,up);
const accepted=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
window.addEventListener('keydown',e=>{if(state==='running'&&accepted.has(e.code)){e.preventDefault();keys.add(e.code);}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',release);
const pressed=(...codes)=>Number(codes.some(c=>keys.has(c)));
function free(x,z){return Math.hypot(x,z)<56.4&&!colliders.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.38);}
function drive(dt){
 const throttle=clamp(stickY+pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS'),-1,1);
 const turn=clamp(stickX+pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA'),-1,1);
 const braking=pressed('Space')||throttle*speed<-.2;
 if(braking&&Math.abs(speed)>2&&now-dustTime>.12){burst(pos.x,pos.y+.2,pos.z,7,.8,'#dec4a0',.58);dustTime=now;}
 const target=pressed('Space')?0:throttle*(throttle<0?3.5:10);
 speed=T.MathUtils.damp(speed,target,braking?6:2.2,dt);
 heading-=turn*(speed<-.2?-1:1)*(1.3+Math.abs(speed)*.073)*dt;
 lean=T.MathUtils.damp(lean,turn*Math.min(Math.abs(speed)*.041,.32),8,dt);
 const x=pos.x+Math.sin(heading)*speed*dt,z=pos.z+Math.cos(heading)*speed*dt;
 if(free(x,z)){pos.x=x;pos.z=z;}else if(free(x,pos.z)){pos.x=x;}else if(free(pos.x,z)){pos.z=z;}else speed*=.65;
 pos.y=ground(pos.x,pos.z);$('clock').textContent=timeText(elapsed);
 lamps.forEach((l,i)=>{if(!l.lit&&Math.hypot(pos.x-l.x,pos.z-l.z)<2.75)collect(l,i);});updateGuide();
}
function follow(dt){
 if(lookId===null&&Math.abs(speed)>.5)orbit=T.MathUtils.damp(Math.atan2(Math.sin(orbit),Math.cos(orbit)),0,1.5,dt);
 const a=heading+orbit;look.copy(pos);look.y+=1.65;
 offset.set(-Math.sin(a)*Math.cos(pitch),Math.sin(pitch),-Math.cos(a)*Math.cos(pitch));
 let length=10.5;
 for(let t=.2;t<=10.5;t+=.17){
  const x=look.x+offset.x*t,y=look.y+offset.y*t,z=look.z+offset.z*t;
  if(y<ground(x,z)+.28||colliders.some(c=>y<c.top+.25&&Math.hypot(x-c.x,z-c.z)<c.r+.45)){length=Math.max(.12,t-.2);break;}
 }
 eye.copy(look).addScaledVector(offset,length);camera.position.copy(eye);camera.lookAt(look);
}
function animateTown(dt){
 player.root.position.copy(pos);player.root.rotation.set(0,heading,lean,'YXZ');
 for(const r of riders){let face;r.cool-=dt;if(r.hop>0)r.hop-=dt;
  if(r.mode==='follow'){const tx=pos.x-Math.sin(heading)*3.4+Math.cos(heading)*1.5,tz=pos.z-Math.cos(heading)*3.4-Math.sin(heading)*1.5,dx=tx-r.x,dz=tz-r.z,d=Math.hypot(dx,dz);
   const sp=Math.min(d*2.2,12);if(d>.05){r.x+=dx/d*sp*dt;r.z+=dz/d*sp*dt;}face=d>.3?Math.atan2(dx,dz):heading;}
  else{
   if(r.wait>0){r.wait-=dt;}
   else if(r.mode==='radial'){const s=Math.sign(r.r2-r.r);r.r+=s*Math.abs(r.v)*dt;if(Math.sign(r.r2-r.r)!==s){r.r=r.r2;r.mode='ring';r.v=(Math.random()<.5?-1:1)*Math.abs(r.v);r.cool=5;}}
   else{r.a+=dt*r.v/r.r;
    // switch street at a crossing now and then, so riders roam the whole town
    const step=TAU/5,near=Math.round(r.a/step)*step;
    if(r.cool<=0&&Math.abs(r.a-near)*r.r<.35&&Math.random()<.5){r.a=near;r.r2=pickL([14,30,46].filter(v=>v!==r.r));r.mode='radial';r.cool=4;}
    // stop for a moment by a lantern someone lit
    else if(r.cool<=0){const l=lamps.find(l=>l.lit&&Math.hypot(l.x-r.x,l.z-r.z)<2.6);if(l&&Math.random()<.4){r.wait=3;r.cool=12;if(soc.dist(r.sp)<40)soc.say(r.sp,pickL(['Love this glow ✨','Thanks for lighting this one! 🏮','So cozy here']));}}}
   [r.x,r.z]=polar(r.r,r.a);face=r.mode==='radial'?r.a+(r.r2<r.r?Math.PI:0):r.a+(r.v>0?1:-1)*Math.PI/2;}
  r.o.root.position.set(r.x,ground(r.x,r.z)+(r.hop>0?Math.sin(r.hop*Math.PI*2)*.3:0),r.z);
  r.o.root.rotation.y=r.wait>0&&r.hop>0?Math.atan2(pos.x-r.x,pos.z-r.z):face;}
 lamps.forEach((l,i)=>{if(!l.lit)return;
 l.age+=dt;const v=villagers[i];v.root.scale.setScalar(.86);
 v.root.position.set(0,0,1.68+Math.min(1,l.age)*1.13).applyMatrix4(l.base);
 v.root.position.y=ground(v.root.position.x,v.root.position.z);v.root.rotation.y=Math.atan2(l.base.elements[8],l.base.elements[10]);
 const angle=-.65+.45*Math.sin(l.age*8);
 temp.position.set(.45,1.33,0);temp.scale.set(.19,.62,.21);temp.rotation.set(0,0,angle);temp.updateMatrix();v.arm.local.copy(temp.matrix);
 });
 blades.rotation.z=now*.46;boats.forEach((b,i)=>{b.position.y=-.26+.14*Math.sin(now*1.3+i);b.rotation.z=.06*Math.sin(now+i);});
 clouds.forEach(({o,x},i)=>o.position.x=x+7*Math.sin(now*.043+i));
 gulls.forEach((b,i)=>{const a=now*.17+i*.64;b.position.set(16*Math.sin(a),10+i*.58+Math.sin(a*3),-49+12*Math.cos(a));b.rotation.y=a+Math.PI/2;
 b.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*Math.sin(now*4+i)*.46);});
 for(const o of moving){o.root.updateMatrix();for(const p of o.parts)batches.get(p.key).mesh.setMatrixAt(p.id,matrix.multiplyMatrices(o.root.matrix,p.local));}
 for(const group of [mill,...boats,...gulls,...clouds.map(c=>c.o)])group.updateMatrixWorld(true);
 for(const p of animatedParts)batches.get(p.key).mesh.setMatrixAt(p.id,p.node.matrixWorld);
 for(const b of batches.values())if(b.kind==='actor')b.mesh.instanceMatrix.needsUpdate=true;
}
function labels(){camera.updateMatrixWorld();
 for(const r of riders){const p=r.o.root.position;projected.copy(p);projected.y+=2.65;projected.project(camera);
 const distant=p.distanceToSquared(camera.position)>550;
 r.tag.hidden=state!=='running'||distant||projected.z<0||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>.97;
 if(!r.tag.hidden)r.tag.style.transform='translate('+((projected.x*.5+.5)*innerWidth)+'px,'+((.5-projected.y*.5)*innerHeight)+'px) translate(-50%,-100%)';
 }}
// dusk follows the lanterns: each one lit brings the evening on a little more, so the town glows brighter
let dusk=0;const fogDay=new T.Color(0xffc09b),fogNight=new T.Color(0x2b2c55);
function evening(dt){const goal=state==='intro'?0:Math.min(1,count/25*.95+(state==='festival'||state==='end'?.05:0));
 dusk=T.MathUtils.damp(dusk,goal,1.2,dt);skyU.dusk.value=dusk;scene.fog.color.copy(fogDay).lerp(fogNight,dusk);
 hemi.intensity=1.8-dusk*1.15;sun.intensity=2.7-dusk*2.3;warm.emissiveIntensity=1.6+dusk*1.6;
 for(const l of lamps)if(l.lit)l.sprite.scale.setScalar(3+dusk*3.5+Math.sin(now*3+l.x)*.25);}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
resize();window.addEventListener('resize',resize);
let last=performance.now();
function loop(t){
 const actual=(t-last)/1000,dt=Math.min(.05,Math.max(0,actual));last=t;
 if(document.hidden)return;now+=dt;
 if(state==='running'){elapsed+=Math.max(0,actual);drive(dt);if(state==='running')follow(dt);}
 if(state==='intro'){const a=.62+Math.sin(now*.055)*.24;camera.position.set(67*Math.sin(a),29,67*Math.cos(a));camera.lookAt(0,6,0);}
 if(state==='festival'||state==='end'){
 festival+=dt;const fa=.35+Math.sin(festival*.12)*.12;camera.position.set(Math.sin(fa)*30,13,-30+Math.cos(fa)*8);camera.lookAt(0,14,-62);
 if(festival-lastBurst>.38){burst(rand()*26-13,12+rand()*10,-60-rand()*6,130,7+rand()*4,pick(['#ffd05b','#fe7e83','#83fff0','#dba0ff']),1.85);lastBurst=festival;}
 if(state==='festival'&&festival>2.1){state='end';$('title').innerHTML='Harbour<br>aglow';$('info').textContent='25 lanterns lit · '+timeText(elapsed)+' · '+score+' points';$('start').textContent='Ride again';$('panel').hidden=false;}
 }
 evening(dt);animateTown(dt);updateParticles(dt);labels();soc.update(dt,state==='running');
 const focus=state==='intro'?look.set(0,6,0):pos;sun.target.position.copy(focus);sun.position.copy(focus).add(offset.set(-24,40,-16));
 sky.position.copy(camera.position);renderer.render(scene,camera);
 if(!ready){ready=true;report('ready');}
}
document.addEventListener('visibilitychange',()=>{last=performance.now();release();});
$('info').textContent=matchMedia('(pointer:coarse)').matches?'Steer with your left thumb and swipe to look around. Ride close to light all 25 lanterns.':'Drive with WASD or the arrow keys and ride close to light all 25 lanterns.';
$('start').disabled=false;if(pendingPlay)start(window.hostSave);
window.__g={get state(){return state},get heading(){return heading},pos,lamps};renderer.setAnimationLoop(loop);
