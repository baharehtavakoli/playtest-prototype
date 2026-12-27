// Steam, water, sparks and smoke: one pool of points, drawn in a single call.
// kind 0 = soft puff, 1 = crisp drop, 2 = glowing spark
import * as THREE from 'three';

export function createParticles(scene, max = 500) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 4), dat = new Float32Array(max * 2);
  const g = new THREE.BufferGeometry();
  const attr = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const A = [attr('position', pos, 3), attr('tint', col, 4), attr('info', dat, 2)];
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { scale: { value: 1000 } },
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 tint; attribute vec2 info; uniform float scale; varying vec4 c; varying float k;
      void main(){ c=tint; k=info.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(400.,info.x*2.*scale/-p.z); }`,
    fragmentShader: `varying vec4 c; varying float k;
      void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.||c.a<=0.) discard;
        float s=k<.5?(1.-d)*(1.-d)*(1.+2.*d):k<1.5?smoothstep(1.,.6,d):pow(1.-d,1.6);
        vec3 col=c.rgb; if(k<.5) col*=.86+.25*(.5-gl_PointCoord.y); if(k>.5&&k<1.5) col+=.35*smoothstep(.5,0.,length(gl_PointCoord-vec2(.36,.34)));
        float a=c.a*s; gl_FragColor=vec4(col*a, k>1.5?0.:a); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const pool = Array.from({ length: max }, () => ({ life: 0, max: 1, v: new THREE.Vector3() }));
  let next = 0; const c = new THREE.Color();

  function emit({ kind = 0, pos: p, vel, color, size = 0.1, life = 1, grow = 0, gravity = 0, opacity = 1, hold = false }) {
    const i = next, q = pool[i]; next = (next + 1) % max;
    pos.set([p.x, p.y, p.z], i * 3); c.set(color).convertLinearToSRGB(); col.set([c.r, c.g, c.b, opacity], i * 4); dat.set([size, kind], i * 2);
    q.v.copy(vel); Object.assign(q, { life, max: life, size, grow, gravity, opacity, hold });
  }
  function update(dt) {
    for (let i = 0; i < max; i++) {
      const q = pool[i]; if (q.life <= 0) continue;
      q.life -= dt; if (q.life <= 0) { col[i * 4 + 3] = 0; continue; }
      q.v.y -= q.gravity * dt; pos[i * 3] += q.v.x * dt; pos[i * 3 + 1] += q.v.y * dt; pos[i * 3 + 2] += q.v.z * dt;
      const k = q.life / q.max; dat[i * 2] = q.size * (1 + q.grow * (1 - k)); col[i * 4 + 3] = q.hold ? q.opacity : q.opacity * Math.min(1, k * 1.6);
    }
    A.forEach((a) => (a.needsUpdate = true));
  }
  return { emit, update, setScale: (s) => (m.uniforms.scale.value = s) };
}
