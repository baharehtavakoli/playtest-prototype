// People, scooters and animals of Lantern Town.
import * as T from 'three';
import {TAU,box,cyl,ball,dome,pill,ring,lathe,lump,mat,Builder,clay} from './build.js?v=3';
const H=Math.PI/2;

function face(p,y,z,s=1){ // eyes, cheeks, smile on a head of radius .46 at height y
  for(const k of [-1,1]){ p(ball(10),'#2a2530',k*.165*s,y+.02,z+.4*s,{s:[.062*s,.092*s,.045*s]}); p(ball(6),'#ffffff',k*.165*s+.022*s,y+.06*s,z+.44*s,{s:.022*s}); p(ball(8),'#ff9a86',k*.28*s,y-.1*s,z+.345*s,{s:[.075*s,.05*s,.035*s]}); p(box(.12,.03,.03,.01),'#5b3a30',k*.17*s,y+.17*s,z+.415*s,{r:[0,0,k*.12]}); }
  p(ball(8),'#f2b08c',0,y-.055*s,z+.455*s,{s:[.05*s,.042*s,.05*s]}); p(ring(.075,.016,10,Math.PI),'#8a4438',0,y-.13*s,z+.425*s,{r:[0,0,Math.PI]});
}
const SKIN=['#ffd3b0','#eab48c','#c98a62','#f7c6a0'], HAIR=['#5b3a2e','#2f2a33','#b5643c','#d9a04a'];

// a rider on a scooter: body mesh, a head that looks around, and a scarf that streams behind
export function makeRider(col,i=0,you=false){
  const hair=you?'#8a4f35':HAIR[(i+1)%4], root=new T.Group(), tilt=new T.Group(); root.add(tilt);
  const b=new Builder(), p=b.at(), cream='#fff3dc', dark='#38424f', chrome='#cfd8df', skin=SKIN[i%4], jacket=['#3f8f93','#e8a13c','#6f6fb8','#5a9a5f','#d9687c','#4d86b8'][i%6], trouser=['#38506b','#5a4a63','#6b5140'][i%3];
  // scooter
  for(const z of [-.72,.82]){ p(ring(.27,.105,20),'#2c323b',0,.37,z,{r:[0,H,0]}); p(cyl(.17,.17,.13,14),chrome,0,.37,z,{r:[0,0,H]}); p(ball(8),col,0,.37,z,{s:[.1,.07,.07]}); }
  p(lump(2,2,.03),col,0,.72,-.62,{s:[.42,.4,.66],shade:.22}); p(ball(14),col,-.26,.62,-.62,{s:[.2,.3,.45],shade:.2}); p(ball(14),col,.26,.62,-.62,{s:[.2,.3,.45],shade:.2}); for(const k of [-1,1]) p(box(.03,.06,.62,.01),cream,k*.45,.66,-.6);
  p(box(.6,.13,.95,.05),cream,0,.4,.12); for(let k=0;k<3;k++) p(box(.05,.03,.8,.01),dark,-.16+k*.16,.475,.12);
  p(box(.74,1.02,.16,.075),col,0,.86,.6,{r:[-.2,0,0],shade:.15}); p(box(.3,.72,.06,.03),cream,0,.9,.7,{r:[-.2,0,0]}); p(ball(12),col,0,.6,.83,{s:[.19,.2,.4]}); p(cyl(.065,.075,.95,10),chrome,0,.86,.73,{r:[-.2,0,0]});
  p(ball(12),col,0,1.42,.6,{s:[.26,.2,.24]}); p(cyl(.15,.17,.12,14),chrome,0,1.42,.8,{r:[H,0,0]}); p(ball(10),'#fff2c2',0,1.42,.84,{s:[.13,.13,.07],lamp:99}); p(cyl(.045,.045,.98,8),dark,0,1.5,.5,{r:[0,0,H]}); for(const k of [-1,1]){ p(cyl(.065,.065,.2,8),'#8a5a42',k*.45,1.5,.5,{r:[0,0,H]}); p(cyl(.015,.015,.34,5),chrome,k*.36,1.68,.52,{r:[0,0,-k*.35]}); p(cyl(.11,.11,.03,12),chrome,k*.43,1.86,.52,{r:[H,0,0]}); }
  p(box(.5,.17,.84,.08),'#8a5a42',0,1.08,-.46); p(box(.52,.05,.86,.02),cream,0,.99,-.46); p(cyl(.055,.075,.62,8),chrome,.33,.33,-.78,{r:[H,0,0]}); p(ball(8),'#ff5a48',0,.82,-1.24,{s:[.12,.09,.05],lamp:99});
  // rack, wicker box and the travelling lantern
  p(box(.54,.05,.5,.02),chrome,0,1.12,-1.08); p(box(.6,.42,.5,.09),'#c9955c',0,1.36,-1.1,{shade:.2}); for(let k=0;k<3;k++) p(box(.63,.03,.53,.01),'#a87442',0,1.24+k*.12,-1.1); p(box(.64,.09,.54,.04),'#a87442',0,1.59,-1.1); p(box(.07,.5,.54,.02),'#7a4d38',-.17,1.37,-1.1); p(box(.07,.5,.54,.02),'#7a4d38',.17,1.37,-1.1);
  if(you){ p(cyl(.045,.045,1.3,6),dark,.36,1.75,-1.28); p(cyl(.03,.03,.36,6),dark,.36,2.38,-1.44,{r:[H,0,0]}); p(cyl(.13,.1,.26,6),'#ffe6a6',.36,2.14,-1.58,{lamp:99}); p(cyl(.03,.18,.14,6),dark,.36,2.34,-1.58); p(cyl(.13,.13,.04,6),dark,.36,2,-1.58); }
  // rider
  for(const k of [-1,1]){ p(pill(.135,.4),trouser,k*.2,1.08,-.08,{r:[H-.12,k*.1,0]}); p(pill(.12,.36),trouser,k*.23,.8,.2,{r:[-.1,0,0]}); p(box(.23,.18,.42,.08),'#7a4a38',k*.23,.56,.27); p(box(.24,.06,.44,.02),cream,k*.23,.475,.27); }
  p(lathe('coat',[[.34,0],[.37,.08],[.36,.34],[.3,.6],[.17,.74],[0,.76]],18),jacket,0,1.1,-.32,{r:[.08,0,0],shade:.16}); p(box(.05,.55,.03,.01),cream,0,1.46,.02,{r:[-.12,0,0]}); p(cyl(.37,.38,.08,18),'#7a4a38',0,1.22,-.31);
  for(const k of [-1,1]){ p(pill(.105,.34),jacket,k*.36,1.6,-.12,{r:[H*.72,0,k*.12]}); p(pill(.095,.26),jacket,k*.41,1.5,.24,{r:[H*.96,0,0]}); p(ball(8),cream,k*.42,1.52,.46,{s:.115}); }
  p(box(.52,.56,.28,.12),['#d9914f','#7a5aa8','#4f8f88'][i%3],0,1.5,-.72,{shade:.18}); p(box(.36,.24,.1,.05),['#b8743c','#5f4590','#3b726c'][i%3],0,1.38,-.89); p(cyl(.12,.12,.6,12),'#f3e2bd',0,1.86,-.7,{r:[0,0,H]}); for(const k of [-1,1]) p(cyl(.125,.125,.05,12),'#c9584a',k*.18,1.86,-.7,{r:[0,0,H]});
  p(ring(.23,.095,16),you?'#ffd25e':'#ff9f7a',0,1.88,-.3,{r:[H,0,0]});
  const body=new T.Mesh(b.geo(),clay); body.castShadow=body.receiveShadow=true; tilt.add(body);
  const hb=new Builder(), q=hb.at(); q(ball(20),skin,0,0,0,{s:[.46,.44,.45],shade:.08}); face(q,-.04,0); q(lump(3,2,.1),hair,0,.0,-.12,{s:[.49,.46,.44]}); for(const k of [-1,1]) q(ball(8),hair,k*.4,-.12,.08,{s:[.1,.2,.14]});
  q(dome(22),col,0,.06,-.02,{s:[.55,.53,.56]}); q(ring(.54,.045,26),cream,0,.075,-.02,{r:[H,0,0]}); q(box(.13,.05,.62,.02),cream,0,.555,-.06,{r:[.04,0,0]}); q(box(.13,.36,.05,.02),cream,0,.35,-.54,{r:[.45,0,0]}); q(box(.5,.05,.24,.02),col,0,.13,.54,{r:[.22,0,0]});
  q(ring(.5,.035,22),'#7a4a38',0,.26,-.02,{r:[H-.12,0,0]}); for(const k of [-1,1]){ q(cyl(.135,.135,.09,14),chrome,k*.15,.31,.47,{r:[H-.35,0,0]}); q(cyl(.105,.105,.1,14),'#8fd7e8',k*.15,.315,.485,{r:[H-.35,0,0]}); }
  const head=new T.Mesh(hb.geo(),clay); head.castShadow=true; head.position.set(0,2.24,-.27); tilt.add(head);
  const N=9,sp=[],si=[]; for(let k=0;k<=N;k++) for(const s of [-1,1]) sp.push(s*.12,0,-k*.15); for(let k=0;k<N;k++){ const a=k*2; si.push(a,a+2,a+1,a+1,a+2,a+3); }
  const sg=new T.BufferGeometry(); sg.setAttribute('position',new T.Float32BufferAttribute(sp,3)); sg.setIndex(si); sg.computeVertexNormals();
  const scarf=new T.Mesh(sg,new T.MeshStandardMaterial({color:you?'#ffd25e':'#ff9f7a',roughness:.9,side:T.DoubleSide})); scarf.position.set(.1,1.9,-.5); scarf.castShadow=true; scarf.frustumCulled=false; tilt.add(scarf);
  const ph=i*1.7;
  return {root,tilt,head,update(t,speed,lean,turn){ tilt.rotation.z=lean; tilt.position.y=Math.abs(speed)>.4?Math.sin(t*17+ph)*.014:Math.sin(t*2.2+ph)*.008; head.rotation.set(Math.sin(t*1.3+ph)*.03,turn*.45+Math.sin(t*.7+ph)*.1*(speed<1),-lean*.55);
    const a=sg.attributes.position, f=Math.min(1,Math.abs(speed)/8); for(let k=0;k<=N;k++){ const u=k/N, w=Math.sin(t*(5+f*7)-k*.8+ph)*(.05+f*.09)*u, y=-(1-f)*u*.95+w, z=-u*(.2+1.2*f)-.16*u*(1-f), x=Math.cos(t*4-k*.6+ph)*.07*u; for(let s=0;s<2;s++) a.setXYZ(k*2+s,(s?1:-1)*(.12+.03*u)+x,y,z); } a.needsUpdate=true; sg.computeVertexNormals(); }};
}

// townsfolk dress for their town; they come out when a lantern near them is lit
function folk(town,v){
  const b=new Builder(), p=b.at(), a=new Builder(), arm=a.at(), skin=SKIN[(v+1)%4], hair=HAIR[v%4];
  const coat={harbour:['#e2614c','#4d86b8','#e8a13c'],blossom:['#d9688c','#6f7fc0','#7fb08a'],frost:['#c9505c','#4c7fa8','#5e9a78'],sun:['#fbe6c4','#2f9aa0','#e0694c']}[town][v], trim={harbour:'#fff1d2',blossom:'#fff3dc',frost:'#ffffff',sun:'#f2c864'}[town];
  for(const k of [-1,1]){ p(cyl(.1,.1,.36,8),'#4a4152',k*.15,.24,0); p(box(.2,.15,.32,.07),'#6b4434',k*.15,.08,.05); }
  const long=town!=='harbour'; p(lathe('folk'+long,long?[[.4,0],[.42,.1],[.34,.55],[.27,.86],[.13,1],[0,1.02]]:[[.33,0],[.37,.12],[.35,.5],[.27,.72],[.13,.84],[0,.86]],16),coat,0,long?.2:.36,0,{shade:.16}); p(ring(long?.41:.35,.05,18),trim,0,long?.25:.42,0,{r:[H,0,0]}); p(cyl(.31,.33,.11,16),trim,0,long?.82:.85,0);
  p(pill(.09,.36),coat,-.36,.86,.02,{r:[.1,0,-.3]}); p(ball(8),skin,-.44,.62,.05,{s:.09});
  const hy=1.52; p(ball(18),skin,0,hy,0,{s:[.42,.4,.41]}); face(p,hy-.03,0,.9);
  if(town==='harbour'){ p(lump(1,2,.08),hair,0,hy+.06,-.1,{s:[.45,.42,.4]}); if(v!==1){ p(cyl(.62,.66,.05,20),'#ecc37a',0,hy+.24,-.02,{r:[-.1,0,0]}); p(lathe('hat',[[.4,0],[.38,.2],[.26,.32],[0,.35]],16),'#ecc37a',0,hy+.24,-.03); p(cyl(.4,.41,.08,16),coat,0,hy+.3,-.03); } else { p(dome(16),'#38506b',0,hy+.14,-.02,{s:[.46,.36,.46]}); p(box(.5,.05,.28,.02),'#263a52',0,hy+.17,.42,{r:[.2,0,0]}); } }
  if(town==='blossom'){ p(lump(2,2,.05),'#3a2d38',0,hy+.07,-.09,{s:[.46,.43,.42]}); p(ball(10),'#3a2d38',0,hy+.5,-.12,{s:.2}); for(let i=0;i<5;i++) p(ball(6),'#ffc4d8',.3+Math.cos(i*TAU/5)*.08,hy+.34+Math.sin(i*TAU/5)*.08,.14,{s:.06}); p(ball(6),'#ffd25e',.3,hy+.34,.19,{s:.045}); p(box(.3,.34,.18,.06),trim,0,1,-.34); }
  if(town==='frost'){ p(lump(1,2,.06),hair,0,hy,-.1,{s:[.45,.4,.4]}); p(dome(16),trim==='#ffffff'?coat:trim,0,hy+.1,-.02,{s:[.47,.46,.47]}); p(ring(.44,.09,18),'#ffffff',0,hy+.13,-.02,{r:[H,0,0]}); p(ball(8),'#ffffff',0,hy+.6,-.02,{s:.14}); p(ring(.25,.1,14),'#ffd25e',0,1.17,0,{r:[H,0,0]}); p(box(.16,.42,.07,.03),'#ffd25e',.14,.96,.28); }
  if(town==='sun'){ p(dome(16),['#e0694c','#fbe6c4','#3f78b5'][v],0,hy+.05,-.02,{s:[.49,.47,.49]}); p(ring(.42,.1,18),['#f0a55c','#e8d0a0','#5f98d0'][v],0,hy+.14,-.02,{r:[H-.16,0,0]}); p(ball(8),'#2f9aa0',0,hy+.22,.45,{s:.075}); p(box(.5,.62,.07,.03),['#e0694c','#fbe6c4','#3f78b5'][v],0,hy-.26,-.38,{r:[.1,0,0]}); }
  arm(pill(.09,.36),coat,0,.24,0); arm(ball(8),skin,0,.55,0,{s:.095});
  return [b.geo(),a.geo()];
}
function animal(town){
  const b=new Builder(), p=b.at();
  if(town==='harbour'){ const c='#f0a35c'; p(ball(12),c,0,.34,-.05,{s:[.22,.24,.36]}); p(ball(12),c,0,.62,.28,{s:[.24,.21,.21]}); for(const k of [-1,1]){ p(cyl(.005,.085,.17,5),c,k*.14,.84,.27); p(ball(6),'#2a2530',k*.09,.64,.475,{s:[.03,.04,.02]}); p(cyl(.05,.05,.26,6),'#fff3dc',k*.11,.12,.16); p(cyl(.05,.05,.26,6),c,k*.12,.12,-.25); } p(ball(8),'#fff3dc',0,.56,.45,{s:[.09,.07,.06]}); p(pill(.045,.5,6),c,0,.62,-.46,{r:[-.35,0,0]}); }
  if(town==='blossom'){ const c='#fffaf4'; p(ball(12),c,0,.28,-.05,{s:[.24,.25,.32]}); p(ball(12),c,0,.55,.22,{s:[.2,.19,.19]}); for(const k of [-1,1]){ p(pill(.055,.3,8),c,k*.09,.9,.15,{r:[-.15,0,-k*.12]}); p(pill(.028,.24,6),'#ffb3c4',k*.09,.9,.19,{r:[-.15,0,-k*.12]}); p(ball(6),'#2a2530',k*.1,.58,.39,{s:.03}); p(ball(6),c,k*.12,.07,.18,{s:[.07,.06,.13]}); } p(ball(6),'#ff9fb0',0,.52,.41,{s:.03}); p(ball(8),'#ffffff',0,.3,-.38,{s:.12}); }
  if(town==='frost'){ p(ball(14),'#3b4a63',0,.5,0,{s:[.34,.48,.32]}); p(ball(14),'#ffffff',0,.46,.08,{s:[.27,.4,.27]}); p(ball(12),'#3b4a63',0,1,0,{s:[.27,.25,.26]}); for(const k of [-1,1]){ p(ball(8),'#ffffff',k*.1,1,.17,{s:[.1,.11,.09]}); p(ball(6),'#1f2733',k*.1,1.02,.25,{s:.032}); p(ball(8),'#3b4a63',k*.34,.55,0,{s:[.07,.27,.15],r:[0,0,k*.35]}); p(ball(6),'#ffa23f',k*.13,.04,.12,{s:[.11,.05,.17]}); } p(cyl(.005,.07,.18,6),'#ffa23f',0,.94,.3,{r:[H,0,0]}); p(ring(.24,.07,12),'#e2564c',0,.82,0,{r:[H,0,0]}); }
  if(town==='sun'){ const c='#dba468'; p(ball(14),c,0,1.35,0,{s:[.44,.46,.82],shade:.15}); p(ball(12),c,0,1.8,-.1,{s:[.27,.36,.34]}); p(pill(.17,.75,8),c,0,1.75,.9,{r:[.5,0,0]}); p(ball(12),c,0,2.3,1.24,{s:[.2,.2,.33]}); p(ball(8),'#e9bd86',0,2.23,1.48,{s:[.15,.13,.14]}); for(const k of [-1,1]){ for(const z of [-.5,.5]){ p(cyl(.1,.085,1.1,8),c,k*.25,.55,z); p(ball(6),'#8a5a42',k*.25,.05,z+.03,{s:[.12,.07,.14]}); } p(ball(6),'#2a2530',k*.17,2.38,1.36,{s:.04}); p(ball(6),c,k*.17,2.5,1.1,{s:[.05,.1,.05]}); p(box(.05,.5,.7,.02),'#e0694c',k*.46,1.42,-.05); } p(box(.75,.09,.75,.04),'#2f9aa0',0,1.84,-.08); }
  return b.geo();
}
const tmp=new T.Object3D(), m1=new T.Matrix4(), m2=new T.Matrix4();
export class Crowd{
  constructor(scene,lamps,towns,ground){
    this.people=[]; this.sets=[]; this.pets=[];
    for(const t of towns) for(let v=0;v<3;v++){ const mine=t.lamps.filter((l,i)=>i%3===v), [g,ag]=folk(t.id,v), body=new T.InstancedMesh(g,clay,mine.length), arm=new T.InstancedMesh(ag,clay,mine.length); for(const m of [body,arm]){ m.castShadow=true; m.frustumCulled=false; m.visible=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); }
      const set={body,arm,t}; this.sets.push(set); mine.forEach((l,k)=>{ const s=l.r>30&&l.r<42||l.r<30?1:-1, a=l.a+1.7/l.r, r=l.r+(l.r===45||l.r<30?.7:-.7), x=t.x+Math.sin(a)*r, z=t.z+Math.cos(a)*r, facing=(l.r===39)?l.a:l.a+Math.PI; this.people.push({l,set,k,x,y:ground(x,z),z,facing}); }); }
    for(const t of towns){ const g=animal(t.id), n=5, m=new T.InstancedMesh(g,clay,n); m.castShadow=true; m.frustumCulled=false; scene.add(m); const list=[]; for(let i=0;i<n;i++){ const a=t.ph+i*TAU/n+.5, r=i%2?13.4:(t.id==='sun'?24.6:18.6); list.push({x:t.x+Math.sin(a)*r,z:t.z+Math.cos(a)*r,ry:a*3+i}); } this.pets.push({m,list,t}); this.ground=ground; }
  }
  update(t,pos){
    for(const s of this.sets){ const near=Math.hypot(pos.x-s.t.x,pos.z-s.t.z)<115; s.body.visible=s.arm.visible=near; }
    for(const p of this.people){ if(!p.set.body.visible) continue; const g=p.l.lit?Math.min(1,p.l.age*1.6):0, d=Math.hypot(pos.x-p.x,pos.z-p.z), pop=g<1?g*(1+Math.sin(g*Math.PI)*.35):1, hop=p.l.age<3&&g===1?Math.abs(Math.sin(t*7+p.k))*.22:Math.abs(Math.sin(t*2+p.k))*.025;
      const look=d<14?Math.atan2(pos.x-p.x,pos.z-p.z):p.facing; tmp.position.set(p.x,p.y+hop,p.z); tmp.rotation.set(0,look,Math.sin(t*2.2+p.k*2)*.035); tmp.scale.setScalar(Math.max(.0001,pop*1.02)); tmp.updateMatrix(); p.set.body.setMatrixAt(p.k,tmp.matrix);
      const wave=d<14||p.l.age<4?-.45+Math.sin(t*8+p.k)*.38:-2.75; m2.makeRotationZ(wave); m1.makeTranslation(.3,1.02,.03).multiply(m2); m1.premultiply(tmp.matrix); p.set.arm.setMatrixAt(p.k,m1); }
    for(const s of this.sets) if(s.body.visible) s.body.instanceMatrix.needsUpdate=s.arm.instanceMatrix.needsUpdate=true;
    for(const q of this.pets){ q.m.visible=Math.hypot(pos.x-q.t.x,pos.z-q.t.z)<115; if(!q.m.visible) continue; q.list.forEach((p,i)=>{ const near=Math.hypot(pos.x-p.x,pos.z-p.z)<9, big=q.t.id==='sun', hop=big?0:Math.max(0,Math.sin(t*(near?7:2.4)+i*2))*(near?.3:.06); tmp.position.set(p.x,this.ground(p.x,p.z)+hop,p.z); tmp.rotation.set(0,near?Math.atan2(pos.x-p.x,pos.z-p.z):p.ry+Math.sin(t*.4+i)*.5,big?0:Math.sin(t*3+i)*.04); tmp.scale.setScalar(big?1:1.15); tmp.updateMatrix(); q.m.setMatrixAt(i,tmp.matrix); }); q.m.instanceMatrix.needsUpdate=true; }
  }
}
