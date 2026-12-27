// Modelling kit for Lantern Town: soft bevelled shapes, a mesh merger, and the shared materials.
import * as T from 'three';
// join points that sit on the same spot, so a lumpy ball is shaded smoothly
function weld(g){ const p=g.attributes.position, seen=new Map(), pos=[], idx=[]; for(let i=0;i<p.count;i++){ const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e3)).join(); if(!seen.has(k)){ seen.set(k,pos.length/3); pos.push(p.getX(i),p.getY(i),p.getZ(i)); } idx.push(seen.get(k)); }
  const o=new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(pos,3)); o.setIndex(idx); return o; }

export const TAU = Math.PI*2, LAMPS = 48;
let seed = 90817;
export const rand = () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
export const pick = a => a[Math.floor(rand()*a.length)];
export const between = (a,b) => a+rand()*(b-a);

// ---------- shapes ----------
const cache = new Map();
const memo = (key, make) => { if(!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const r2 = v => Math.round(v*50)/50;

// a box with soft edges for only 44 triangles: every corner keeps its three face normals, so light rolls over the edge
export function box(w,h,d,b=.08){
  w=r2(w); h=r2(h); d=r2(d); b=Math.min(b, w*.45, h*.45, d*.45);
  return memo(`b${w},${h},${d},${b}`, ()=>{
    const pos=[], nor=[], idx=[], S=[-1,1], id={};
    for(const x of S) for(const y of S) for(const z of S) for(let k=0;k<3;k++){
      id[[x,y,z,k]] = pos.length/3;
      pos.push(x*(w/2-(k===0?0:b)), y*(h/2-(k===1?0:b)), z*(d/2-(k===2?0:b)));
      nor.push(k===0?x:0, k===1?y:0, k===2?z:0);
    }
    const V = i => new T.Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]);
    const tri = (a,b,c) => { const A=V(a),B=V(b),C=V(c), n=B.clone().sub(A).cross(C.clone().sub(A)); if(n.dot(A.add(B).add(C))<0) idx.push(a,c,b); else idx.push(a,b,c); };
    const quad = (a,b,c,d) => { tri(a,b,c); tri(a,c,d); };
    for(const s of S){
      quad(id[[s,-1,-1,0]],id[[s,1,-1,0]],id[[s,1,1,0]],id[[s,-1,1,0]]);
      quad(id[[-1,s,-1,1]],id[[1,s,-1,1]],id[[1,s,1,1]],id[[-1,s,1,1]]);
      quad(id[[-1,-1,s,2]],id[[1,-1,s,2]],id[[1,1,s,2]],id[[-1,1,s,2]]);
      for(const t of S){
        quad(id[[-1,s,t,1]],id[[1,s,t,1]],id[[1,s,t,2]],id[[-1,s,t,2]]);
        quad(id[[s,-1,t,0]],id[[s,1,t,0]],id[[s,1,t,2]],id[[s,-1,t,2]]);
        quad(id[[s,t,-1,0]],id[[s,t,1,0]],id[[s,t,1,1]],id[[s,t,-1,1]]);
        for(const u of S) tri(id[[s,t,u,0]],id[[s,t,u,1]],id[[s,t,u,2]]);
      }
    }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setIndex(idx); return g;
  });
}
export const cyl = (rt,rb,h,s=12) => memo(`c${r2(rt)},${r2(rb)},${r2(h)},${s}`, ()=>new T.CylinderGeometry(rt,rb,h,s));
export const ball = (s=12) => memo('s'+s, ()=>new T.SphereGeometry(1,s,Math.max(6,Math.round(s*.7))));
export const dome = (s=16) => memo('d'+s, ()=>new T.SphereGeometry(1,s,7,0,TAU,0,Math.PI/2));
export const pill = (r,l,s=8) => memo(`p${r},${l},${s}`, ()=>new T.CapsuleGeometry(r,l,3,s));
export const ring = (r,t,s=18,arc=TAU) => memo(`t${r},${t},${s},${arc}`, ()=>new T.TorusGeometry(r,t,6,s,arc));
export const lathe = (name,pts,s=16) => memo('l'+name+s, ()=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),s));
// a lumpy ball for bushes, rocks, clouds
export function lump(kind=0, detail=2, rough=.16){
  return memo(`u${kind},${detail},${rough}`, ()=>{
    let g=new T.IcosahedronGeometry(1,detail); g=weld(g);
    const p=g.attributes.position, v=new T.Vector3();
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const n=Math.sin(v.x*3.1+kind*2.3)*Math.cos(v.y*2.7+kind)*.6+Math.sin(v.z*4.3+kind*5.1+v.x*2)*.4; v.multiplyScalar(1+n*rough); p.setXYZ(i,v.x,v.y,v.z); }
    g.computeVertexNormals(); return g;
  });
}
// gabled roof, ridge along z, gently curved slopes
export function gable(w,h,d,th=.2){
  w=r2(w); h=r2(h); d=r2(d);
  return memo(`g${w},${h},${d},${th}`, ()=>{
    const s=new T.Shape(), N=5, up=[], dn=[];
    for(let i=0;i<=N;i++){ const t=i/N, x=-w/2*(1-t), y=h*Math.pow(t,1.18); up.push([x,y]); }
    const right=up.slice(0,-1).reverse().map(([x,y])=>[-x,y]); const top=[...up,...right];
    top.forEach(([x,y],i)=>i?s.lineTo(x,y+th):s.moveTo(x,y+th)); [...top].reverse().forEach(([x,y])=>s.lineTo(x*.985,y));
    const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); g.deleteAttribute('uv'); return g;
  });
}
export function prism(w,h,d){ w=r2(w);h=r2(h);d=r2(d); return memo(`q${w},${h},${d}`, ()=>{ const s=new T.Shape(); s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(0,h); s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); g.deleteAttribute('uv'); return g; }); }
// swept roof with upturned corners
export function sweep(w,d,h,top=.12,lift=.5){
  return memo(`w${r2(w)},${r2(d)},${r2(h)},${top},${lift}`, ()=>{
    const pos=[], idx=[], R=6, P=32;
    for(let i=0;i<=R;i++){ const t=i/R, k=1-t*(1-top);
      for(let j=0;j<=P;j++){ const a=j/P*TAU+Math.PI/4, c=Math.cos(a), s=Math.sin(a), m=Math.max(Math.abs(c),Math.abs(s)), nx=c/m, nz=s/m, corner=Math.pow(Math.min(Math.abs(nx),Math.abs(nz)),3);
        pos.push(nx*w/2*k*(1+corner*.05*(1-t)), h*Math.pow(t,1.55)+lift*corner*Math.pow(1-t,2), nz*d/2*k*(1+corner*.05*(1-t))); } }
    for(let i=0;i<R;i++) for(let j=0;j<P;j++){ const a=i*(P+1)+j, b=a+P+1; idx.push(a,b,a+1,a+1,b,b+1); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
// a curved ribbon leaf for palms
export const frond = () => memo('frond', ()=>{ const pos=[],idx=[],N=7; for(let i=0;i<=N;i++){ const t=i/N, z=t*2.7, y=.75*Math.sin(t*2.1)-1.5*t*t, w=.42*Math.sin(Math.PI*Math.min(1,t*.92+.08)); pos.push(-w,y-w*.45,z, 0,y,z, w,y-w*.45,z); }
  for(let i=0;i<N;i++) for(let k=0;k<2;k++){ const a=i*3+k,b=a+3; idx.push(a,b,a+1,a+1,b,b+1); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; });

// ---------- merging ----------
const _e=new T.Euler(), _q=new T.Quaternion(), _s=new T.Vector3(), _p=new T.Vector3(), _c=new T.Color(), _n=new T.Matrix3(), _v=new T.Vector3();
export function mat(x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx){ return new T.Matrix4().compose(_p.set(x,y,z), _q.setFromEuler(_e.set(rx,ry,rz,'YXZ')), _s.set(sx,sy,sz)); }

export class Builder{
  constructor(cell=0){ this.cell=cell; this.items=new Map(); this.tris=0; }
  // o: r=[rx,ry,rz], s=number|[x,y,z], sway, lamp (0-based index, or 99 = always lit), shade (darken towards the bottom)
  add(base,g,color,x,y,z,o={}){
    const r=o.r||[0,0,0], s=o.s===undefined?1:o.s, S=Array.isArray(s)?s:[s,s,s];
    const m=mat(x,y,z,r[1],r[0],r[2],S[0],S[1],S[2]); if(base) m.premultiply(base);
    // small trims go in their own mesh: they are drawn, but not drawn a second time for shadows nobody can see
    if(!g.boundingBox) g.computeBoundingBox(); const bb=g.boundingBox, dim=[(bb.max.x-bb.min.x)*Math.abs(S[0]),(bb.max.y-bb.min.y)*Math.abs(S[1]),(bb.max.z-bb.min.z)*Math.abs(S[2])].sort((p,q)=>p-q), small=dim[1]<.55&&dim[2]<3;
    const e=m.elements, key=this.cell?Math.floor(e[12]/this.cell)+','+Math.floor(e[14]/this.cell)+(small?',s':''):'0';
    if(!this.items.has(key)) this.items.set(key,[]);
    this.items.get(key).push({g,m,color,sway:o.sway||0,lamp:o.lamp===undefined?0:o.lamp+1,shade:o.shade||0});
  }
  at(base){ return (g,color,x=0,y=0,z=0,o)=>this.add(base,g,color,x,y,z,o); }
  bake(){
    const out=[];
    for(const [key,list] of this.items){
      let nv=0, ni=0; for(const {g} of list){ nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; }
      const P=new Float32Array(nv*3), N=new Float32Array(nv*3), C=new Float32Array(nv*3), A=new Float32Array(nv*2), I=new Uint32Array(ni); let v=0,i=0;
      for(const {g,m,color,sway,lamp,shade} of list){
        const gp=g.attributes.position, gn=g.attributes.normal; _c.set(color); _n.getNormalMatrix(m); const flip=m.determinant()<0;
        if(!g.boundingBox) g.computeBoundingBox(); const y0=g.boundingBox.min.y, yh=(g.boundingBox.max.y-y0)||1;
        for(let k=0;k<gp.count;k++){
          _v.fromBufferAttribute(gp,k); const f=1-shade*(1-(_v.y-y0)/yh); _v.applyMatrix4(m).toArray(P,(v+k)*3);
          _v.fromBufferAttribute(gn,k).applyMatrix3(_n).normalize().toArray(N,(v+k)*3);
          C[(v+k)*3]=_c.r*f; C[(v+k)*3+1]=_c.g*f; C[(v+k)*3+2]=_c.b*f; A[(v+k)*2]=sway; A[(v+k)*2+1]=lamp;
        }
        const n=g.index?g.index.count:gp.count;
        for(let k=0;k<n;k+=3){ const a=g.index?g.index.getX(k):k, b=g.index?g.index.getX(k+1):k+1, c=g.index?g.index.getX(k+2):k+2; I[i++]=v+a; I[i++]=v+(flip?c:b); I[i++]=v+(flip?b:c); }
        v+=gp.count;
      }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('normal',new T.BufferAttribute(N,3)); g.setAttribute('color',new T.BufferAttribute(C,3)); g.setAttribute('aux',new T.BufferAttribute(A,2)); g.setIndex(new T.BufferAttribute(I,1));
      g.computeBoundingSphere(); this.tris+=ni/3; g.userData.small=key.endsWith('s'); out.push(g);
    }
    this.items.clear(); return out;
  }
  geo(){ return this.bake()[0]; }
}

// ---------- materials ----------
// ready-made random numbers: one texture read is far cheaper than computing noise for every pixel
export const NOISE=(()=>{ const d=new Uint8Array(64*64*4); for(let i=0;i<d.length;i++) d[i]=rand()*256; const t=new T.DataTexture(d,64,64); t.wrapS=t.wrapT=T.RepeatWrapping; t.magFilter=t.minFilter=T.LinearFilter; t.needsUpdate=true; return {value:t}; })();
export const U = {time:{value:0}, lit:{value:new Float32Array(LAMPS)}, dusk:{value:0}, rim:{value:new T.Color('#ffd9b0')}};
function patch(m, leaves){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms,{uTime:U.time,uLit:U.lit,uDusk:U.dusk,uRim:U.rim});
    sh.vertexShader = sh.vertexShader.replace('#include <common>',`#include <common>
attribute vec2 aux; uniform float uTime; uniform float uLit[${LAMPS}]; varying float vGlow;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
float w=uTime*1.7+position.x*.35+position.z*.41; transformed.x+=aux.x*sin(w)*.13; transformed.z+=aux.x*cos(w*.8)*.09;
vGlow = aux.y<.5 ? 0. : (aux.y>90. ? 1. : uLit[int(aux.y-.5)]);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>',`#include <common>
varying float vGlow; uniform float uDusk; uniform vec3 uRim;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(1.,.6,.2)*vGlow*(.75+uDusk*.75);
{ float f=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.); totalEmissiveRadiance += uRim*diffuseColor.rgb*f*f*f*${leaves?'.12':'.4'}; }`);
    // leaf cards are lit as one round tree crown, not as separate cards
    if(leaves) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  };
  return m;
}
export const clay = patch(new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide}));

// leaf / grass / flower / blossom cards painted once
function atlas(){
  const S=512, H=S/2, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d',{willReadFrequently:true});
  const leaf=(cx,cy,l,w,a,v)=>{ x.save(); x.translate(cx,cy); x.rotate(a); x.fillStyle=`rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(0,-l); x.quadraticCurveTo(w,0,0,l); x.quadraticCurveTo(-w,0,0,-l); x.fill(); x.restore(); };
  for(let i=0;i<150;i++){ const r=Math.sqrt(i/150)*92, a=i*2.4; leaf(H/2+Math.cos(a)*r, H/2+Math.sin(a)*r, 17+rand()*9, 13, a+Math.PI/2+rand()-.5, 178+rand()*77|0); }
  for(let i=0;i<34;i++){ const bx=H+H/2+(rand()-.5)*110, tip=bx+(rand()-.5)*130, h=80+rand()*150, v=170+rand()*85|0; x.fillStyle=`rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(bx-6,H-2); x.quadraticCurveTo(bx,H-h*.6,tip,H-h); x.quadraticCurveTo(bx+8,H-h*.5,bx+6,H-2); x.fill(); }
  for(let i=0;i<8;i++){ const fx=34+rand()*188, fy=H+44+rand()*110; x.strokeStyle='rgb(150,170,130)'; x.lineWidth=5; x.beginPath(); x.moveTo(H/2+(fx-H/2)*.4,S-2); x.quadraticCurveTo(fx,S-50,fx,fy); x.stroke();
    for(let k=0;k<6;k++){ x.fillStyle='#fff'; x.beginPath(); x.ellipse(fx+Math.cos(k*TAU/6)*14,fy+Math.sin(k*TAU/6)*14,12,9,k*TAU/6,0,TAU); x.fill(); } x.fillStyle='rgb(255,214,110)'; x.beginPath(); x.arc(fx,fy,8,0,TAU); x.fill(); }
  for(let i=0;i<85;i++){ const r=Math.sqrt(i/85)*92, a=i*2.4, cx=H+H/2+Math.cos(a)*r, cy=H+H/2+Math.sin(a)*r, v=205+rand()*50|0; for(let k=0;k<5;k++){ x.fillStyle=`rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(cx+Math.cos(k*TAU/5+i)*8,cy+Math.sin(k*TAU/5+i)*8,8,6,k*TAU/5+i,0,TAU); x.fill(); } }
  const d=x.getImageData(0,0,S,S).data; for(let i=0;i<d.length;i+=4) if(d[i+3]<8){ d[i]=d[i+1]=d[i+2]=215; }
  const t=new T.DataTexture(new Uint8Array(d.buffer),S,S); t.colorSpace=T.SRGBColorSpace; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.anisotropy=2; t.needsUpdate=true; return t;
}
export const LEAF=[0,0], GRASS=[.5,0], FLOWER=[0,.5], BLOSSOM=[.5,.5];
export const foliage = patch(new T.MeshLambertMaterial({map:atlas(), alphaTest:.42, vertexColors:true, side:T.DoubleSide}), true);

export class Cards{
  constructor(cell){ this.cell=cell; this.cells=new Map(); }
  card(x,y,z,w,h,tile,color,n,q,sway,ground){
    const key=Math.floor(x/this.cell)+','+Math.floor(z/this.cell); if(!this.cells.has(key)) this.cells.set(key,{p:[],n:[],c:[],u:[],a:[],i:[]}); const b=this.cells.get(key), k=b.p.length/3; _c.set(color);
    for(const [cx,cy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ _v.set(cx*w/2, ground?(cy+1)*h/2:cy*h/2, 0).applyQuaternion(q); const f=ground&&cy<0?.62:1;
      b.p.push(x+_v.x,y+_v.y,z+_v.z); b.n.push(n.x,n.y,n.z); b.c.push(_c.r*f,_c.g*f,_c.b*f); b.u.push(tile[0]+(cx>0?.495:.005), tile[1]+(cy>0?.005:.495)); b.a.push(ground&&cy<0?0:sway,0); }
    b.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  // a leafy crown: cards scattered over a squashed ball, all shaded like one volume
  crown(x,y,z,rx,ry,count,size,tile,dark,light){
    const q=new T.Quaternion(), n=new T.Vector3(), d=new T.Color(dark), l=new T.Color(light), m=new T.Color();
    for(let i=0;i<count;i++){ const k=1-2*(i+.5)/count, a=i*2.39996, s=Math.sqrt(1-k*k); n.set(Math.cos(a)*s,k,Math.sin(a)*s);
      q.setFromUnitVectors(_p.set(0,0,1),n).multiply(new T.Quaternion().setFromEuler(new T.Euler((rand()-.5)*.9,(rand()-.5)*.9,rand()*TAU)));
      m.copy(d).lerp(l, T.MathUtils.clamp(.45+k*.5+(rand()-.5)*.25,0,1));
      const sc=size*(.8+rand()*.45); this.card(x+n.x*rx*.86,y+n.y*ry*.86,z+n.z*rx*.86,sc,sc,tile,'#'+m.getHexString(),n.clone().setY(n.y+.25).normalize(),q,.8,false); }
  }
  tuft(x,y,z,w,h,tile,color){ const q=new T.Quaternion(), up=new T.Vector3(0,1,0), a=rand()*Math.PI; for(let i=0;i<2;i++){ q.setFromAxisAngle(up,a+i*Math.PI/2); this.card(x,y-.05,z,w,h,tile,color,up,q,.9,true); } }
  bake(){ const out=[]; for(const b of this.cells.values()){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(b.c,3)); g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2)); g.setAttribute('aux',new T.Float32BufferAttribute(b.a,2)); g.setIndex(b.i); g.computeBoundingSphere(); out.push(g); } this.cells.clear(); return out; }
}
