// Optional in-game side of the platform chat. The chat box itself belongs to the platform (it works for every game);
// a game that uses this module also shows messages as bubbles over the characters, and its other players answer.
// Platform -> game: {src:'host', type:'chat', text}  ·  {src:'host', type:'chat-visible', on}
// Game -> platform: {src:'game', type:'chat', name, color, text}  (what the other players say)
// The other players are simulated in this prototype; each game moves them and reacts through onTeam / onTeamEnd.
import * as THREE from 'three';

const CSS = `
#soc{position:fixed;inset:0;pointer-events:none;z-index:4;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#soc .sb{position:absolute;left:0;top:0;max-width:170px;padding:6px 10px;border-radius:14px;background:#fff;color:#1d2033;font-size:12px;font-weight:600;line-height:1.25;
  box-shadow:0 4px 14px rgba(0,0,0,.25);opacity:0;transition:opacity .25s;overflow-wrap:anywhere}
#soc .sb:after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#fff}
#soc .sb b{display:block;font-size:10px;letter-spacing:.02em;margin-bottom:1px}
#soc .sb.on{opacity:1}
#soc.off{display:none}
`;
const pick = a => a[Math.floor(Math.random()*a.length)];
const post = m => parent !== window && parent.postMessage(Object.assign({src:'game'}, m), '*');
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export function social(camera, opts){
  const o = Object.assign({range:30, headY:2.6, ambientEvery:[8,14], teamSecs:60}, opts);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id='soc'; document.body.appendChild(root);
  const players = []; const v = new THREE.Vector3(); let me = null, next = 5, playing = false, visible = true;

  function bubble(){ const b=document.createElement('div'); b.className='sb'; root.appendChild(b); return b; }
  function add(name, color, obj, headY=o.headY){ const p={name, color, obj, headY, b:bubble(), ttl:0, follow:0}; players.push(p); return p; }
  function setMe(obj, headY=o.headY){ me = {name:'You', color:'#FFC83D', obj, headY, b:bubble(), ttl:0}; }
  // a player speaks: bubble over their head, and the line goes to the platform's chat
  function say(p, text, ms=3600){ p.b.innerHTML=`<b style="color:${p.color}">${esc(p.name)}</b>${esc(text)}`; p.ttl=ms/1000; if(p!==me) post({type:'chat', name:p.name, color:p.color, text}); }
  function dist(p){ return me ? p.obj.position.distanceTo(me.obj.position) : 1e9; }
  function nearest(range=o.range){ let best=null, bd=range; for(const p of players){ const d=dist(p); if(d<bd){ bd=d; best=p; } } return best; }
  const mate = () => players.find(p=>p.follow>0);

  // someone answers what you typed: the nearest player if one is close, otherwise now and then someone further away
  function answer(text){
    const near = nearest(), p = near || (Math.random()<.45 ? pick(players) : null); if(!p) return;
    if(near && /follow|come|team|together|join me|with me|bia|بیا|باهم/i.test(text)){
      if(p.stay) return setTimeout(()=>say(p, p.stay), 900);
      if(mate()) return setTimeout(()=>say(p, pick(o.teamBusy||['You already have a teammate!'])), 900);
      return setTimeout(()=>{ p.follow=o.teamSecs; say(p, pick(o.teamYes||['Sure, lead the way!'])); o.onTeam && o.onTeam(p); }, 900); }
    const rule = (o.answers||[]).find(([re])=>re.test(text)) || (o.waveReplies && /\bhi\b|hey|hello|salam|سلام|👋/i.test(text) ? [0, o.waveReplies] : null);
    setTimeout(()=>say(p, pick(rule ? rule[1] : (o.replies||['😄','Nice!']))), 900+Math.random()*900);
    if(near && o.onGreet && /hi|hey|hello|salam|سلام|👋/i.test(text)) o.onGreet(p);
  }
  addEventListener('message', e=>{ const d=e.data; if(!d || d.src!=='host') return;
    if(d.type==='chat' && me && d.text){ me.b.innerHTML=`<b style="color:${me.color}">You</b>${esc(d.text)}`; me.ttl=3.2; answer(d.text); }
    if(d.type==='chat-visible'){ visible = !!d.on; } });

  function update(dt, isPlaying){
    playing = isPlaying; root.classList.toggle('off', !playing || !visible);
    for(const p of players){ if(p.follow>0){ p.follow-=dt; if(p.follow<=0){ say(p, pick(o.teamEnd||['That was fun! See you around 👋'])); o.onTeamEnd && o.onTeamEnd(p); } } }
    if(!playing) return;
    camera.updateMatrixWorld();
    const W=innerWidth, H=innerHeight;
    for(const p of me?[...players, me]:players){
      if(p.ttl>0) p.ttl-=dt;
      const show = p.ttl>0; p.b.classList.toggle('on', show); if(!show) continue;
      v.copy(p.obj.position); v.y += p.headY; v.project(camera);
      if(v.z>1 || Math.abs(v.x)>1.1 || Math.abs(v.y)>1.1){ p.b.classList.remove('on'); continue; }
      const bw=p.b.offsetWidth/2+6, x=Math.min(W-bw, Math.max(bw, (v.x*.5+.5)*W));
      p.b.style.transform = `translate(${x}px,${Math.max(p.b.offsetHeight+12,(.5-v.y*.5)*H)}px) translate(-50%,-100%) translateY(-8px)`;
    }
    // the other players chat on their own every few seconds
    next -= dt; if(next<=0 && o.ambient){ next = o.ambientEvery[0]+Math.random()*(o.ambientEvery[1]-o.ambientEvery[0]);
      const p = pick(players); if(p){ const t = typeof o.ambient==='function' ? o.ambient(p) : pick(o.ambient); if(t) say(p, t); } }
  }
  return {add, setMe, say, nearest, dist, update, players, mate};
}
