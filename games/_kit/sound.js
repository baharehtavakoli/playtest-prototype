// Music and sound effects made live with the Web Audio API: no audio files to download.
// The platform turns sound on when you join, off when you leave, and the play bar's speaker button mutes it:
// {src:'host', type:'sound', on}. Opened on its own (outside the platform), sound starts on the first tap.
const N = m => 440 * Math.pow(2, (m - 69) / 12);       // MIDI note -> Hz

export function sound(style){
  const S = Object.assign({root:62, scale:[0,2,4,7,9], tempo:.9, pad:[0,4,7,11], air:'wind', bright:2200, vol:.5}, style);
  let ctx=null, master=null, verb=null, on=false, wanted=parent===window, timers=[];

  function init(){
    if(ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // a soft echo makes the simple tones feel like a space
    verb = ctx.createDelay(1); verb.delayTime.value = .32; const fb = ctx.createGain(); fb.gain.value = .32; const wet = ctx.createGain(); wet.gain.value = .35;
    const lp = ctx.createBiquadFilter(); lp.frequency.value = 2400; verb.connect(lp); lp.connect(fb); fb.connect(verb); lp.connect(wet); wet.connect(master);
  }
  function tone(freq, t0, dur, {type='sine', vol=.12, attack=.01, echo=true, glide=0}={}){
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0);
    if(glide) o.frequency.exponentialRampToValueAtTime(freq*glide, t0+dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0+attack); g.gain.exponentialRampToValueAtTime(.0001, t0+dur);
    o.connect(g); g.connect(master); if(echo) g.connect(verb); o.start(t0); o.stop(t0+dur+.05);
  }
  function noise(dur, {freq=800, q=.7, vol=.1, type='bandpass', attack=.3}={}){
    const n = ctx.sampleRate*dur, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer=b; f.type=type; f.frequency.value=freq; f.Q.value=q;
    const t=ctx.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+attack); g.gain.linearRampToValueAtTime(0,t+dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(); return {f, g};
  }
  const note = deg => { const sc=S.scale, o=Math.floor(deg/sc.length); return S.root + 12*o + sc[((deg%sc.length)+sc.length)%sc.length]; };

  // gentle generative music: a slow chord pad, a wandering melody, and the sound of the place (wind, birds or waves)
  function startMusic(){
    stopMusic(); let step=0, chord=0;
    const padEvery = 8/S.tempo*1000;
    const pad = () => { if(!on) return; const t=ctx.currentTime, shift=[0,-3,2,-5][chord++%4];
      S.pad.forEach((iv,k)=>tone(N(S.root-12+iv+shift), t+k*.05, padEvery/1000+1.5, {type:'triangle', vol:.035, attack:1.6, echo:false})); };
    const mel = () => { if(!on) return; const t=ctx.currentTime;
      if(Math.random()<.72){ step += [-2,-1,1,1,2,3][Math.floor(Math.random()*6)]; step=Math.max(-2,Math.min(9,step));
        tone(N(note(step)+12), t, 1.4, {type:'sine', vol:.05}); if(Math.random()<.25) tone(N(note(step+2)+12), t+.18, 1.2, {type:'sine', vol:.035}); }
      timers.push(setTimeout(mel, (420+Math.random()*520)/S.tempo)); };
    const air = () => { if(!on) return;
      if(S.air==='wind'){ const w=noise(6, {freq:500+Math.random()*500, q:.6, vol:.05, attack:2.5}); w.f.frequency.linearRampToValueAtTime(300+Math.random()*700, ctx.currentTime+6); }
      if(S.air==='waves'){ noise(5, {freq:420, q:.4, vol:.045, attack:2.2, type:'lowpass'}); }
      if(S.air==='birds' && Math.random()<.8){ const t=ctx.currentTime, f=2400+Math.random()*1600; for(let k=0;k<2+Math.floor(Math.random()*3);k++) tone(f*(1+k*.06), t+k*.11, .09, {type:'sine', vol:.025, glide:1.25, echo:false}); }
      timers.push(setTimeout(air, S.air==='birds' ? 1600+Math.random()*3500 : 4200+Math.random()*1800)); };
    pad(); timers.push(setInterval(pad, padEvery)); timers.push(setTimeout(mel, 900)); timers.push(setTimeout(air, 400));
  }
  function stopMusic(){ timers.forEach(t=>{ clearTimeout(t); clearInterval(t); }); timers=[]; }

  function set(v){ wanted=v; if(v) init(); if(!ctx) return; ctx.resume && ctx.resume();
    if(v===on) return; on=v; const t=ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(v?S.vol:0, t+(v?1.2:.4)); if(v) startMusic(); else setTimeout(()=>{ if(!on) stopMusic(); }, 450); }
  addEventListener('message', e=>{ const d=e.data; if(d && d.src==='host' && d.type==='sound') set(!!d.on); });
  // phones only allow sound after a touch inside the game: the first touch unlocks it
  const unlock = () => { if(wanted){ init(); ctx.resume && ctx.resume(); if(!on) set(true); } };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);

  // effects
  const fx = (fn) => { if(on && ctx) fn(ctx.currentTime); };
  return {
    set,
    pickup: (k=0) => fx(t=>{ [0,2,4].forEach((d,i)=>tone(N(note(4+k%3+d)+12), t+i*.07, .5, {type:'triangle', vol:.09})); }),
    chime:  () => fx(t=>{ tone(N(note(7)+12), t, 1.2, {type:'sine', vol:.11}); tone(N(note(9)+12), t+.09, 1.1, {type:'sine', vol:.08}); tone(N(note(11)+12), t+.18, 1.4, {type:'sine', vol:.07}); }),
    whoosh: () => fx(()=>{ const w=noise(.7, {freq:900, q:.9, vol:.12, attack:.15}); w.f.frequency.exponentialRampToValueAtTime(2600, ctx.currentTime+.6); }),
    thud:   () => fx(t=>{ tone(90, t, .35, {type:'sine', vol:.25, glide:.5, echo:false}); noise(.25, {freq:300, vol:.12, attack:.01, type:'lowpass'}); }),
    win:    () => fx(t=>{ [0,2,4,5,7,9].forEach((d,i)=>tone(N(note(d)+12), t+i*.12, 1.2, {type:'triangle', vol:.09})); }),
    blip:   () => fx(t=>tone(N(note(5)+24), t, .12, {type:'sine', vol:.05, echo:false})),
  };
}
