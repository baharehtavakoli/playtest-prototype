// Playtest platform — clickable prototype. Everything is local: no server, data in localStorage.
// Icons come from the "Icon system" Figma library (see icons.js). A colour other than 'none' picks the solid version when the library has one.
const icon = (n, fill) => {
  const solid = fill && fill!=='none' && LIB_ICONS[n+'Solid'];
  return `<svg viewBox="0 0 24 24" fill="${fill && fill!=='none' ? fill : 'currentColor'}">${solid || LIB_ICONS[n]}</svg>`;
};
const fillIcons = root => root.querySelectorAll('i[data-i]').forEach(el => { el.innerHTML = icon(el.dataset.i); });
const AV = n => `img/avatars/${n}.svg`; // DiceBear avatars, CC0 (see CREDITS.md)

const MAKERS = {
  lumen:{name:'Lumen Studio', type:'Studio', img:AV('studio-Lumen'), bio:'Three friends making cozy open worlds you can glide through. Berlin.'},
  kai:{name:'Kai Ortega', type:'Solo maker', img:AV('Kai'), bio:'One-tap space games, made at night after work.'},
  tidewater:{name:'Tidewater Games', type:'Studio', img:AV('studio-Orbit'), bio:'A small team building a sailing world you share with friends.'},
  ava:{name:'Ava Lin', type:'Solo maker', img:AV('Ava'), bio:'Space colony builder, one module at a time.'},
  theo:{name:'Theo Brandt', type:'Solo maker', img:AV('Theo'), bio:'Slow, cozy forests to get lost in.'},
  sam:{name:'Sam Okafor', type:'Solo maker', img:AV('Sam'), bio:'Castles, sieges and very stubborn walls.'},
  lee:{name:'Lee Park', type:'Solo maker', img:AV('Lee'), bio:'Survival games where the night really matters.'},
  tower:{name:'iamkun', type:'Open source', img:AV('studio-iamkun'), bio:'Author of the open-source HTML5 game “Tower Building”, used here as a demo with credit.', os:true},
  hexgl:{name:'BKcore', type:'Open source', img:AV('studio-BKcore'), bio:'Author of HexGL, an open-source futuristic racing game, used here as a demo with credit.', os:true},
  sketchbook:{name:'swift502', type:'Open source', img:AV('studio-swift502'), bio:'Author of Sketchbook, an open-source 3D playground, used here as a demo with credit.', os:true},
};
const PEOPLE = ['Nova','Mira','Tidebit','PixelOwl','Juno','Rafi','Sam','Lee','Ava','Theo'];
const pname = p => p==='PixelOwl' ? 'Pixel Owl' : p;

const GAMES = [
  {id:'glide', title:'Skyward Glide', maker:'lumen', genres:['Open-world','Adventure'], src:'games/glide/index.html', cover:'games/glide/cover.jpg', badge:'PLAYTEST · v0.4', grad:['#3d9bff','#ffd9a8'],
   reward:'+50 pts · Golden Glider skin', pts:50, time:'3–5 min', mission:{text:'Fly through 8 rings', goal:8, mins:4}, community:{unit:'rings flown', goal:20000, base:13460}, cont:sv=>`Continue · ring ${sv.target+1}`, q:'Did the sparkling air (thermals) feel easy to find and use?',
   seed:{sum:46*4.6, n:46, plays:12400}, rewards:[['Golden Glider skin','Rate one build'],['Early access to v0.5','3 helpful reviews'],['Your name in the credits','Top 20 tester']],
   live:{n:132, world:'Sunset Isles', events:[['Nova','flew through 12 rings'],['Theo','joined the sky'],['Mira','is riding a thermal with 3 friends'],['Sam','unlocked the Golden Glider']]}},
  {id:'mossbound', title:'Mossbound', maker:'theo', genres:['Open-world','Cozy'], src:'games/forest/index.html', cover:'games/forest/cover.jpg', badge:'PLAYTEST · v0.2', grad:['#62bdff','#86de5a'],
   reward:'+40 pts · Lantern hat', pts:40, time:'3–6 min', mission:{text:'Find 10 glowing mushrooms', goal:10, mins:5}, community:{unit:'glowcaps found', goal:5000, base:3120}, cont:sv=>`Continue · ${sv.got.length}/30 found`, q:'Did the arrow help you find the glowing mushrooms?',
   seed:{sum:31*4.5, n:31, plays:5200}, rewards:[['Lantern hat','Rate one build'],['Name a mushroom','Top 10 tester']],
   live:{n:58, world:'Golden-hour forest', events:[['Tidebit','is fishing at the pond'],['Juno','found 18 glowcaps'],['Ava','joined the forest'],['Rafi','is resting by the campfire']]}},
  {id:'lantern', title:'Lantern Town', maker:'lumen', genres:['Cozy','Open-world'], src:'games/lantern/index.html', cover:'games/lantern/cover.jpg', badge:'PLAYTEST · v0.1', grad:['#ff8a5c','#2b2c55'],
   reward:'+45 pts · Golden scooter', pts:45, time:'4–8 min', q:'Did the town feel more alive as the evening came on?', mission:{text:'Light 8 lanterns', goal:8, mins:4}, community:{unit:'lanterns lit', goal:8000, base:5210}, cont:sv=>`Continue · ${sv.lit.length}/25 lit`,
   seed:{sum:22*4.4, n:22, plays:2900}, rewards:[['Golden scooter','Rate one build'],['Your name on a street sign','Top 10 tester']],
   live:{n:94, world:'Harbour at sunset', events:[['Mira','lit the lighthouse road'],['Rafi','joined the town'],['Juno','lit 12 lanterns'],['Nova','is racing Pip around the square']]}},
  // Coming soon: fictional games, cover art from Kenney.nl (CC0)
  {id:'saltwind', title:'Saltwind Isles', maker:'tidewater', genres:['Open-world','Adventure'], cover:'img/kenney/pirate-kit.png', soon:true, wait:2140, grad:['#1b6f8a','#0b2a4a'], blurb:'Sail a shared sea of islands with friends. Build a crew, find wrecks, trade at ports.'},
  {id:'starhaven', title:'Starhaven', maker:'ava', genres:['Sci-fi','Building'], cover:'img/kenney/space-kit.png', soon:true, wait:860, grad:['#1a1450','#3b2f63'], blurb:'Build a colony on a cold moon. Every player’s base is part of one big map.'},
  {id:'keepfall', title:'Keepfall', maker:'sam', genres:['Strategy'], cover:'img/kenney/castle-kit.png', soon:true, wait:540, grad:['#5a4a3a','#2a2147'], blurb:'Hold your keep for seven nights. Allies can send stones and archers.'},
  {id:'lastember', title:'Last Ember', maker:'lee', genres:['Survival','Open-world'], cover:'img/kenney/survival-kit.png', soon:true, wait:980, grad:['#6b3a1b','#2a1b10'], blurb:'Keep the fire alive. Nights are long and the woods are shared.'},
];
const PLAYABLE = GAMES.filter(g => g.src);
const TAGS = ['Fun','Beautiful','Confusing','Too hard','Laggy','Want more'];
const RIVALS = [['Nova',1240,'Open-world specialist'],['Mira',1105,'38 tests'],['Tidebit',960,'31 tests'],['PixelOwl',720,'24 tests'],['Juno',430,'15 tests'],['Rafi',180,'6 tests']];
const coverBg = g => `background:url('${g.cover}') center/cover no-repeat, linear-gradient(160deg,${g.grad[0]},${g.grad[1]})`;

// ---------- state ----------
const KEY='pp_state_v1';
let S = JSON.parse(localStorage.getItem(KEY)||'null') || {points:0, tests:[], saved:[]};
S.waitlist = S.waitlist || []; S.progress = S.progress || {}; S.missions = S.missions || {}; S.community = S.community || {};
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const $ = s => document.querySelector(s);
const game = id => GAMES.find(g => g.id===id);
function ratingOf(g){ let sum=g.seed?g.seed.sum:0, n=g.seed?g.seed.n:0; S.tests.filter(t=>t.game===g.id && t.stars).forEach(t=>{sum+=t.stars;n++}); return {avg:n?(sum/n).toFixed(1):'–', n}; }
const fmt = n => n>=1000 ? (n/1000).toFixed(1).replace('.0','')+'k' : String(n);
function toast(msg, ms=2200){ const t=$('#toast'); t.textContent=msg; t.classList.remove('hidden'); clearTimeout(toast.h); toast.h=setTimeout(()=>t.classList.add('hidden'),ms); }
// Discord logo (Simple Icons, CC0): the community of each game lives on its Discord server
const DC_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>';
const DISCORD = {glide:{members:1840, online:212}, mossbound:{members:760, online:64}, lantern:{members:1120, online:131}};
// invite a friend: the link opens the same game in the feed
function invite(g){ const url=location.href.split('#')[0]+'#'+g.id+'/invite', text=`Come play ${g.title} with me on Playtest!`;
  if(navigator.share) navigator.share({title:g.title, text, url}).catch(()=>{}); else { navigator.clipboard?.writeText(text+' '+url); toast('Invite link copied — send it to a friend'); } }

// ---------- tester level: XP is the points earned across every game ----------
const LEVELS = [[0,'Newcomer'],[50,'Explorer'],[150,'Scout'],[300,'Pathfinder'],[600,'Trailblazer'],[1000,'Legend']];
function levelOf(xp){ let i=0; while(i<LEVELS.length-1 && xp>=LEVELS[i+1][0]) i++; const next=LEVELS[i+1];
  return {n:i+1, name:LEVELS[i][1], from:LEVELS[i][0], to:next?next[0]:null, pct:next?(xp-LEVELS[i][0])/(next[0]-LEVELS[i][0]):1}; }
function addPoints(pts){ const before=levelOf(S.points).n; S.points+=pts; save(); const after=levelOf(S.points);
  if(after.n>before) setTimeout(()=>toast(`Level up! You're now ${/^[AEIOU]/.test(after.name)?'an':'a'} ${after.name}`), 1500); }
const BADGES = [
  ['🎯','First mission','Finish any mission', ()=>Object.keys(S.missions).length>=1],
  ['🌍','Two worlds','Finish missions in 2 games', ()=>Object.keys(S.missions).length>=2],
  ['💬','Helpful voice','Write a detailed review', ()=>S.tests.some(t=>(t.text||'').length>=40)],
  ['🚪','Honest exit','Tell a maker why you left', ()=>S.tests.some(t=>t.kind==='leave')],
  ['⭐','Five reviews','Rate 5 builds', ()=>S.tests.filter(t=>t.stars).length>=5],
];
const commNow = g => g.community.base + (S.community[g.id]||0);

// ---------- tabs & sub pages ----------
function showTab(tab){
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on', b.dataset.tab===tab));
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $('#s-'+tab).classList.add('active');
  if(tab!=='feed') stopPlaying(); else activateCard(currentIndex());
  if(tab==='discover') renderDiscover();
  if(tab==='playtests') renderPlaytests();
  if(tab==='ranks') renderRanks();
  if(tab==='profile') renderProfile();
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
function openSub(id){ stopPlaying(); document.querySelectorAll('.sub').forEach(s=>s.classList.remove('active')); $('#s-'+id).classList.add('active'); $('#s-'+id).scrollTop=0; }
function closeSub(id){ $('#s-'+id).classList.remove('active'); }

// ---------- feed ----------
const feed = $('#feed');
// spots where other players' bubbles float over the game preview (top %, left %)
const SPOTS = [[24,8],[34,58],[46,16],[18,62]];
function buildFeed(){
  feed.innerHTML = PLAYABLE.map((g,i)=>{ const m=MAKERS[g.maker], r=ratingOf(g), L=g.live;
    const crowd = L.events.map(e=>e[0]);
    const bubbles = crowd.slice(0,4).map((p,k)=>`<div class="bubble" style="top:${SPOTS[k][0]}%;left:${SPOTS[k][1]}%;animation-delay:${k*-1.3}s"><img src="${AV(p)}" alt=""><span>${pname(p)}</span></div>`).join('');
    return `
  <article class="card" data-i="${i}" style="${coverBg(g)}">
    <div class="frame-slot"></div>
    <div class="cover"></div>
    <div class="live-layer">
      <div class="live-pill"><span class="dot"></span>LIVE · ${L.n} in ${L.world}</div>
      <div class="goal"><div class="goal-t">Together this week · <b class="goal-n">${fmt(commNow(g))}</b> / ${fmt(g.community.goal)} ${g.community.unit}</div><div class="bar"><i style="width:${Math.min(100,commNow(g)/g.community.goal*100)}%"></i></div></div>
      ${bubbles}
    </div>
    <div class="shade"></div>
    <div class="rail">
      <button class="avatar" data-maker="${g.maker}"><img src="${m.img}" alt="${m.name}"></button>
      <button data-act="rate">${icon('star', '#FFC83D')}<span class="r-avg">${r.avg}</span></button>
      <button data-act="page">${icon('chat')}<span>${r.n}</span></button>
      <button data-act="save">${icon('bookmark', S.saved.includes(g.id)?'#fff':'none')}<span>${S.saved.includes(g.id)?'Saved':'Save'}</span></button>
      <button data-act="share">${icon('send')}<span>Invite</span></button>
    </div>
    <div class="info">
      <div class="ticker"><img src="${AV(L.events[0][0])}" alt=""><span><b>${pname(L.events[0][0])}</b> ${L.events[0][1]}</span></div>
      <span class="badge ${g.os?'os':''}">${g.badge}</span>
      <h3>${g.title}</h3>
      <div class="by">by <b data-maker="${g.maker}">${m.name}</b> · ${g.genres[0]} · ${g.time}</div>
      <div class="mission ${S.missions[g.id]?'done':''}"><div><span class="m-lbl">${S.missions[g.id]?'✓ MISSION DONE':'MISSION'} · ~${g.mission.mins} min</span><b>${g.mission.text}</b></div><span class="m-rw">${icon('gift')}${S.missions[g.id]?'Play for fun':'+'+g.pts+' pts'}</span></div>
      <div class="join-row"><button class="btn join" data-act="play"><span class="stack">${crowd.slice(0,3).map(p=>`<img src="${AV(p)}" alt="">`).join('')}</span>${S.progress[g.id]&&g.cont&&isSaved(g)?g.cont(S.progress[g.id]):'Join '+L.n+' players'}</button><button class="dc-btn" data-act="discord" aria-label="Join the Discord community">${DC_SVG}</button></div>
    </div>
  </article>`}).join('');
  feed.querySelectorAll('.card').forEach(card=>{
    const g = PLAYABLE[+card.dataset.i];
    card.querySelector('.cover').onclick = () => startPlaying(card);
    card.querySelectorAll('[data-maker]').forEach(el=>el.onclick=()=>openMaker(el.dataset.maker));
    card.querySelectorAll('[data-act]').forEach(el=>el.onclick=()=>{
      const a=el.dataset.act;
      if(a==='play') startPlaying(card);
      if(a==='page') openGame(g.id);
      if(a==='rate') openSheet(g, 0, null);
      if(a==='save'){ S.saved = S.saved.includes(g.id) ? S.saved.filter(x=>x!==g.id) : [...S.saved, g.id]; save();
        el.innerHTML = icon('bookmark', S.saved.includes(g.id)?'#fff':'none') + `<span>${S.saved.includes(g.id)?'Saved':'Save'}</span>`; }
      if(a==='share') invite(g);
      if(a==='discord') openDiscord(g);
    });
  });
}
// the activity line under the game rotates through what other players are doing
let tick=0;
setInterval(()=>{ const card=feed.children[activeIdx]; if(!card||card.classList.contains('playing')) return; const ev=PLAYABLE[activeIdx].live.events; tick=(tick+1)%ev.length;
  const t=card.querySelector('.ticker'); t.classList.remove('in'); void t.offsetWidth;
  t.innerHTML=`<img src="${AV(ev[tick][0])}" alt=""><span><b>${pname(ev[tick][0])}</b> ${ev[tick][1]}</span>`; t.classList.add('in'); }, 2600);

function isSaved(g){ const sv=S.progress[g.id]; return sv && ((sv.target||0)>0 || (sv.got||[]).length>0 || (sv.lit||[]).length>0); }
const currentIndex = () => Math.round(feed.scrollTop / feed.clientHeight);
let activeIdx = -1;
function activateCard(i){
  if(i===activeIdx) return; activeIdx=i; tick=0;
  feed.querySelectorAll('.card').forEach((card,j)=>{
    const slot = card.querySelector('.frame-slot');
    if(j===i && !slot.firstChild){ const f=document.createElement('iframe'); f.src=PLAYABLE[j].src; f.title=PLAYABLE[j].title;
      f.setAttribute('sandbox','allow-scripts allow-same-origin'); f.style.pointerEvents='none'; slot.appendChild(f); }
    if(j!==i && slot.firstChild) slot.innerHTML='';
  });
}
let scrollT; feed.addEventListener('scroll',()=>{ clearTimeout(scrollT); scrollT=setTimeout(()=>activateCard(currentIndex()),120); });

let play = null; // {card, game, start, n}
function startPlaying(card){
  const g = PLAYABLE[+card.dataset.i];
  activateCard(+card.dataset.i);
  const f = card.querySelector('iframe'); f.style.pointerEvents='auto'; f.focus();
  // Join already means play: the game skips its start screen and continues from the progress the platform kept
  const go = () => f.contentWindow?.postMessage({src:'host', type:'play', save:S.progress[g.id]||null}, '*'); go(); f.addEventListener('load', go, {once:true});
  card.classList.add('playing'); feed.classList.add('locked'); $('#s-feed').classList.add('playing');
  const done = !!S.missions[g.id];
  const bar = document.createElement('div'); bar.className='playbar';
  bar.innerHTML = `<button class="leave" aria-label="Leave game">${icon('x')}</button>
    <div class="mbar ${done?'done':''}"><div class="mrow"><span>${done?'✓ Mission done · free play':g.mission.text}</span><b class="mn">${done?'':'0/'+g.mission.goal}</b></div><div class="bar"><i class="mfill" style="width:${done?100:0}%"></i></div></div>
    <button class="leave chat-tog ${S.chatOff?'off':''}" aria-label="Chat">${icon('chat')}</button>`;
  bar.querySelector('.leave').onclick = () => leaveGame();
  bar.querySelector('.chat-tog').onclick = () => toggleChatInput(card);
  const log = document.createElement('div'); log.className='chatlog'; card.appendChild(log);
  card.appendChild(bar);
  setTimeout(()=>f.contentWindow?.postMessage({src:'host', type:'chat-visible', on:!S.chatOff}, '*'), 400);
  play = {card, game:g, start:Date.now(), n:0};
}
function stopPlaying(){
  if(!play) return;
  const {card} = play; play=null;
  card.classList.remove('playing'); feed.classList.remove('locked'); $('#s-feed').classList.remove('playing');
  card.querySelector('.playbar')?.remove(); card.querySelector('.quick')?.remove(); card.querySelector('.celebrate')?.remove();
  card.querySelector('.chatlog')?.remove(); card.querySelector('.chatin')?.remove();
  const f=card.querySelector('iframe'); if(f) f.style.pointerEvents='none';
  buildFeedKeep();
}
// leaving early is useful data for the maker: ask one tap, never a form
function leaveGame(){
  if(!play) return; const {game:g, start} = play, secs=(Date.now()-start)/1000;
  stopPlaying();
  if(!S.missions[g.id] && secs >= 40) openLeave(g, secs);
}
function onProgress(n){
  const g=play.game, d=Math.max(0, n-play.n); play.n=n;
  if(d){ S.community[g.id]=(S.community[g.id]||0)+d; save(); }
  if(S.missions[g.id]) return;
  const k=Math.min(n, g.mission.goal); play.card.querySelector('.mn').textContent=`${k}/${g.mission.goal}`; play.card.querySelector('.mfill').style.width=(k/g.mission.goal*100)+'%';
  if(n >= g.mission.goal) completeMission();
}
function completeMission(){
  const g=play.game, card=play.card, secs=Math.round((Date.now()-play.start)/1000);
  S.missions[g.id]={at:Date.now(), secs}; addPoints(g.pts);
  card.querySelector('.mbar').classList.add('done'); card.querySelector('.mrow span').textContent='✓ Mission done · free play'; card.querySelector('.mn').textContent='';
  const c=document.createElement('div'); c.className='celebrate';
  c.innerHTML = Array.from({length:42},(_,i)=>`<i style="left:${Math.random()*100}%;background:${['#FFC83D','#3DF5C4','#FF5C8A','#8B5CFF','#fff'][i%5]};animation-delay:${Math.random()*.4}s;transform:rotate(${Math.random()*360}deg)"></i>`).join('')
    + `<div class="cel-box"><div class="cel-t">Mission complete!</div><div class="cel-p">+${g.pts} pts · ${g.reward.split('· ')[1]||'reward'} unlocked</div></div>`;
  card.appendChild(c); setTimeout(()=>{ c.remove(); if(play && play.card===card) openQuick(g, secs); }, 2200);
}
// light feedback card: the game keeps running above it
function openQuick(g, secs){
  const card=play.card; const q=document.createElement('div'); q.className='quick'; let stars=0, ans=null;
  q.innerHTML = `<div class="q-top"><b>How was this mission?</b><span>${Math.max(1,Math.round(secs/60))} min</span></div>
    <div class="q-stars">${[1,2,3,4,5].map(n=>`<button data-n="${n}">${icon('star','none')}</button>`).join('')}</div>
    <div class="q-q">${g.q}</div><div class="yn q-yn"><button data-v="Yes">Yes</button><button data-v="No">No</button></div>
    <div class="q-actions"><button class="q-more">Write more</button><button class="q-icon q-inv" aria-label="Invite friends">${icon('send')}</button><button class="q-icon q-dc" aria-label="Join the Discord community">${DC_SVG}</button><button class="btn q-go">Keep playing</button></div>`;
  const draw=()=>q.querySelectorAll('.q-stars button').forEach(b=>{ const on=+b.dataset.n<=stars; b.innerHTML=icon('star', on?'#FFC83D':'none'); b.style.color=on?'#FFC83D':'#6a7398'; });
  q.querySelectorAll('.q-stars button').forEach(b=>b.onclick=()=>{ stars=+b.dataset.n; draw(); }); draw();
  q.querySelectorAll('.q-yn button').forEach(b=>b.onclick=()=>{ ans=b.dataset.v; q.querySelectorAll('.q-yn button').forEach(x=>x.classList.toggle('on',x===b)); });
  const send=()=>{ if(!stars && !ans) return 0; const pts=(stars?Math.round(g.pts*.4):0)+(ans?Math.round(g.pts*.2):0);
    S.tests.unshift({game:g.id, kind:'mission', stars:stars||null, tags:[], answer:ans, text:'', pts, at:Date.now()}); addPoints(pts); refreshRailRatings(); return pts; };
  q.querySelector('.q-go').onclick=()=>{ const p=send(); q.remove(); toast(p?`+${p} pts — thanks! Keep exploring`:'Keep exploring'); card.querySelector('iframe')?.focus(); };
  q.querySelector('.q-more').onclick=()=>{ q.remove(); openSheet(g, secs, null, {stars, answer:ans}); };
  q.querySelector('.q-inv').onclick=()=>invite(g); q.querySelector('.q-dc').onclick=()=>openDiscord(g);
  card.appendChild(q);
}
function openLeave(g, secs){
  const box=$('#leave'); box.querySelector('.l-t').textContent=`Leaving ${g.title}?`;
  const why=['Too hard','Got bored','Confusing','Bugs or lag','Just looking around'];
  box.querySelector('.l-chips').innerHTML = why.map(w=>`<button class="chip">${w}</button>`).join('');
  box.querySelectorAll('.l-chips button').forEach((b,i)=>b.onclick=()=>{ S.tests.unshift({game:g.id, kind:'leave', reason:why[i], secs:Math.round(secs), pts:5, at:Date.now()}); addPoints(5); closeLeave(); toast(`+5 pts — ${g.title}'s maker will see this`); });
  box.classList.remove('hidden'); $('#sheet-bg').classList.remove('hidden');
}
function closeLeave(){ $('#leave').classList.add('hidden'); $('#sheet-bg').classList.add('hidden'); }
// ---------- chat while playing: type freely, lines show on the side, one tap hides it all ----------
const escH = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function chatLine(name, color, text){ if(!play || S.chatOff) return; const log=play.card.querySelector('.chatlog'); if(!log) return;
  const d=document.createElement('div'); d.innerHTML=`<b style="color:${color}">${escH(name)}</b> ${escH(text)}`; log.appendChild(d);
  while(log.children.length>4) log.firstChild.remove(); setTimeout(()=>{ d.classList.add('fade'); setTimeout(()=>d.remove(), 700); }, 8000); }
function setChat(on){ S.chatOff=!on; save(); if(!play) return; const card=play.card;
  card.querySelector('.chat-tog').classList.toggle('off', !on); if(!on) card.querySelector('.chatlog').innerHTML='';
  card.querySelector('iframe')?.contentWindow?.postMessage({src:'host', type:'chat-visible', on}, '*'); }
function toggleChatInput(card){
  let box=card.querySelector('.chatin'); if(box){ box.remove(); card.querySelector('iframe')?.focus(); return; }
  box=document.createElement('form'); box.className='chatin';
  box.innerHTML=`<input maxlength="80" placeholder="Say something…" enterkeyhint="send" autocomplete="off"><button type="submit" class="send" aria-label="Send">${icon('send')}</button><button type="button" class="hide-chat">${S.chatOff?'Show chat':'Hide chat'}</button>`;
  box.onsubmit=e=>{ e.preventDefault(); const t=box.querySelector('input').value.trim(); if(!t) return;
    if(S.chatOff) setChat(true); // sending a message means you want to see the chat again
    chatLine('You', '#FFC83D', t); card.querySelector('iframe')?.contentWindow?.postMessage({src:'host', type:'chat', text:t}, '*'); box.remove(); card.querySelector('iframe')?.focus(); };
  box.querySelector('.hide-chat').onclick=()=>{ box.remove(); const on=S.chatOff; setChat(on);
    toast(on ? 'Chat is back on' : 'Chat hidden', 2600); card.querySelector('iframe')?.focus(); };
  card.appendChild(box); box.querySelector('input').focus(); }
addEventListener('message', e => { const d=e.data; if(!play||!d||d.src!=='game'||e.source!==play.card.querySelector('iframe')?.contentWindow) return;
  if(d.type==='chat') chatLine(d.name, d.color||'#8B5CFF', d.text);
  if(d.type==='progress') onProgress(d.n);
  if(d.type==='save'){ S.progress[play.game.id]=d.data; save(); } });
// rebuild card texts (mission done, continue, community) without losing the scroll position or the running game
function buildFeedKeep(){ feed.querySelectorAll('.card').forEach(card=>{ const g=PLAYABLE[+card.dataset.i];
  card.querySelector('.goal-n').textContent=fmt(commNow(g)); card.querySelector('.goal .bar i').style.width=Math.min(100,commNow(g)/g.community.goal*100)+'%';
  const m=card.querySelector('.mission'); m.classList.toggle('done',!!S.missions[g.id]); m.querySelector('.m-lbl').textContent=`${S.missions[g.id]?'✓ MISSION DONE':'MISSION'} · ~${g.mission.mins} min`;
  m.querySelector('.m-rw').innerHTML=icon('gift')+(S.missions[g.id]?'Play for fun':'+'+g.pts+' pts');
  const b=card.querySelector('.btn.join'); b.lastChild.textContent = isSaved(g)?g.cont(S.progress[g.id]):'Join '+g.live.n+' players'; }); }

// ---------- rating sheet ----------
let R = null;
function openSheet(g, secs, score, pre){
  R = {g, stars:pre?.stars||0, tags:[], answer:pre?.answer||null};
  const mins = secs>=60 ? Math.round(secs/60)+' min' : (secs||0)+' sec';
  $('#r-played').textContent = secs ? `You played ${mins}${score!=null?' · score '+score:''}` : 'Rate this build';
  $('#r-title').textContent = `How was ${g.title}?`;
  $('#r-q').textContent = g.q; $('#r-q-lbl').textContent = g.os ? 'QUICK QUESTION' : 'QUESTION FROM THE MAKER';
  $('#r-text').value=''; drawStars(); drawTags();
  document.querySelectorAll('#sheet .yn button').forEach(b=>{ b.classList.toggle('on', b.dataset.v===R.answer); b.onclick=()=>{ R.answer=b.dataset.v; document.querySelectorAll('#sheet .yn button').forEach(x=>x.classList.toggle('on',x===b)); }; });
  $('#sheet').classList.remove('hidden'); $('#sheet-bg').classList.remove('hidden'); $('#sheet').scrollTop=0;
}
function drawStars(){ $('#r-stars').innerHTML = [1,2,3,4,5].map(n=>`<button data-n="${n}" style="color:${n<=R.stars?'#FFC83D':'#6a7398'}">${icon('star', n<=R.stars?'#FFC83D':'none')}</button>`).join('');
  $('#r-stars').querySelectorAll('button').forEach(b=>b.onclick=()=>{R.stars=+b.dataset.n; drawStars();}); }
function drawTags(){ $('#r-tags').innerHTML = TAGS.map(t=>`<button class="chip ${R.tags.includes(t)?'on':''}">${R.tags.includes(t)?'✓ ':''}${t}</button>`).join('');
  $('#r-tags').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{ const t=TAGS[i]; R.tags = R.tags.includes(t)?R.tags.filter(x=>x!==t):[...R.tags,t]; drawTags(); }); }
function closeSheet(){ $('#sheet').classList.add('hidden'); $('#sheet-bg').classList.add('hidden'); R=null; }
$('#r-close').onclick = closeSheet; $('#sheet-bg').onclick = ()=>{ closeSheet(); closeLeave(); closeDiscord(); };
$('#l-skip').onclick = closeLeave;
$('#r-send').onclick = () => {
  if(!R.stars){ toast('Pick 1–5 stars first'); return; }
  const text = $('#r-text').value.trim();
  // points reward quality, not volume: written detail and answering the maker count most
  let pts = Math.round(R.g.pts*0.4) + (text.length>=40?Math.round(R.g.pts*0.4):text.length>=10?Math.round(R.g.pts*0.2):0) + (R.answer?Math.round(R.g.pts*0.2):0);
  addPoints(pts); S.tests.unshift({game:R.g.id, stars:R.stars, tags:R.tags, answer:R.answer, text, pts, at:Date.now()}); save();
  closeSheet(); toast(`+${pts} pts — thanks for the feedback!`); refreshRailRatings();
};
function refreshRailRatings(){ feed.querySelectorAll('.card').forEach(c=>{ const r=ratingOf(PLAYABLE[+c.dataset.i]); c.querySelector('.r-avg').textContent=r.avg; }); }

// ---------- discover ----------
let genre='All';
function tile(g){
  const r=ratingOf(g), plays=(g.seed?g.seed.plays:0)+S.tests.filter(t=>t.game===g.id).length;
  const badge = g.soon ? '<span class="t-badge soon">SOON</span>' : g.os ? '<span class="t-badge" style="background:#FFC83D">DEMO</span>' : `<span class="t-badge">${g.badge.split('· ')[1]}</span>`;
  const stats = g.soon ? `<span>${icon('users')}${fmt(g.wait)} waiting</span>`
    : `<span class="live"><i class="dot"></i>${g.live.n} live</span><span>${icon('star','#FFC83D')}${r.avg}</span>`;
  return `<div class="tile" data-g="${g.id}" style="${coverBg(g)}">${badge}
    <div class="t-bottom"><div class="t-name">${g.title}</div><div class="t-maker"><img src="${MAKERS[g.maker].img}" alt="">${MAKERS[g.maker].name}</div><div class="t-stats">${stats}</div></div></div>`; }
function bindTiles(root){ root.querySelectorAll('.tile').forEach(t=>t.onclick=()=>openGame(t.dataset.g)); }
function renderDiscover(){
  const all=['All',...new Set(GAMES.flatMap(g=>g.genres))];
  $('#genre-chips').innerHTML = all.map(x=>`<button class="chip ${x===genre?'on':''}">${x}</button>`).join('');
  $('#genre-chips').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{genre=all[i]; renderDiscover();});
  const q=$('#q').value.toLowerCase();
  const match=g=>(genre==='All'||g.genres.includes(genre)) && (!q || (g.title+' '+MAKERS[g.maker].name+' '+g.genres.join(' ')).toLowerCase().includes(q));
  const now=GAMES.filter(g=>!g.soon&&match(g)), soon=GAMES.filter(g=>g.soon&&match(g));
  $('#discover-grid').innerHTML =
    (now.length?`<h2 class="h2 span">Playing now</h2>${now.map(tile).join('')}`:'') +
    (soon.length?`<h2 class="h2 span">Coming soon</h2>${soon.map(tile).join('')}`:'') ||
    '<div class="empty span">No games match.</div>';
  bindTiles($('#discover-grid'));
}
$('#q').oninput = renderDiscover;

// ---------- playtests ----------
function renderPlaytests(){
  $('#w-tests').textContent=Object.keys(S.missions).length; $('#w-points').textContent=S.points;
  $('#playtest-list').innerHTML = PLAYABLE.map(g=>{ const m=MAKERS[g.maker], done=S.tests.some(t=>t.game===g.id); return `
    <div class="pt"><div class="pt-head"><div class="thumb" style="${coverBg(g)}"></div>
      <div><h4>${g.title}</h4><div class="meta">${m.name} · ${g.genres[0]}</div></div></div>
      <p><b>Mission:</b> ${g.mission.text} · about ${g.mission.mins} min.${S.missions[g.id]?' <span style="color:#3DF5C4">✓ Done</span>':''}</p>
      <div class="pt-foot"><span class="rw">${icon('gift')}${g.reward}</span><button class="small-btn" data-g="${g.id}">${S.missions[g.id]?'Play again':isSaved(g)?'Continue':'Start'}</button></div></div>`}).join('');
  $('#playtest-list').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>playFromFeed(b.dataset.g));
}
function playFromFeed(id){
  document.querySelectorAll('.sub').forEach(s=>s.classList.remove('active'));
  showTab('feed'); const i=PLAYABLE.findIndex(g=>g.id===id);
  feed.scrollTo({top:i*feed.clientHeight, behavior:'instant'}); activeIdx=-1; activateCard(i);
  setTimeout(()=>startPlaying(feed.children[i]), 50);
}

// ---------- ranks ----------
function renderRanks(){
  const rows=[...RIVALS.map(r=>({name:pname(r[0]),img:AV(r[0]),pts:r[1],meta:r[2]})), {name:'You',img:AV('You'),pts:S.points,meta:S.tests.length+(S.tests.length===1?' test':' tests'),me:true}].sort((a,b)=>b.pts-a.pts);
  $('#ranks').innerHTML = rows.map((r,i)=>`<div class="lr ${r.me?'me':''}"><div class="rk ${i<3?'top':''}">${i+1}</div><img class="av" src="${r.img}" alt="">
    <div class="nm"><b>${r.name}</b><span>${r.meta}</span></div><div class="pts">${r.pts.toLocaleString()}</div></div>`).join('');
}

// ---------- profile ----------
function renderProfile(){
  const helpful=S.tests.filter(t=>(t.text||'').length>=40).length, L=levelOf(S.points);
  $('#prof-level').innerHTML = `<div class="lvl"><div class="lvl-n">${L.n}</div><div class="lvl-body"><div class="lvl-row"><b>${L.name}</b><span>${L.to?`${S.points} / ${L.to} XP`:'Max level'}</span></div>
    <div class="bar"><i style="width:${L.pct*100}%"></i></div><div class="lvl-sub">Tester level · grows with every mission and helpful review</div></div></div>
    <div class="badges">${BADGES.map(b=>`<div class="bdg ${b[3]()?'on':''}"><span>${b[0]}</span><b>${b[1]}</b><small>${b[2]}</small></div>`).join('')}</div>`;
  $('#prof-stats').innerHTML = `<div class="stat"><b>${Object.keys(S.missions).length}</b><span>Missions</span></div><div class="stat"><b style="color:#FFC83D">${S.points}</b><span>Points</span></div><div class="stat"><b style="color:#3DF5C4">${helpful}</b><span>Detailed</span></div>`;
  $('#prof-feedback').innerHTML = S.tests.length ? S.tests.map(t=>{ const g=game(t.game);
    if(t.kind==='leave') return `<div class="fb"><div class="top">${g.title} · left after ${Math.max(1,Math.round(t.secs/60))} min<span>+${t.pts}</span></div><p>Reason: ${t.reason}</p></div>`;
    return `<div class="fb"><div class="top">${g.title} · ${t.stars?'★'.repeat(t.stars):''}<span>+${t.pts}</span></div><p>${[(t.tags||[]).join(', '), t.answer?`“${g.q}” ${t.answer}`:'', t.text].filter(Boolean).join(' — ')||'No written feedback'}</p></div>`}).join('')
    : '<div class="empty">No feedback yet. Join a game in the feed and finish its mission. Your reviews will show up here.</div>';
}
$('#reset').onclick=()=>{ if(confirm('Clear your points and feedback in this prototype?')){ S={points:0,tests:[],saved:[],waitlist:[],progress:{},missions:{},community:{}}; save(); renderProfile(); buildFeed(); activeIdx=-1; toast('Prototype data cleared'); } };

// ---------- game page ----------
function openGame(id){
  const g=game(id), m=MAKERS[g.maker], r=ratingOf(g), mine=S.tests.filter(t=>t.game===id).length;
  const s=$('#s-game');
  const onList=S.waitlist.includes(id);
  const mainBtn = g.soon ? `<button class="btn" data-wait>${onList?icon('check')+'On the waitlist':icon('users')+'Join the waitlist'}</button>`
                         : `<button class="btn join" data-play><span class="stack">${g.live.events.slice(0,3).map(e=>`<img src="${AV(e[0])}" alt="">`).join('')}</span>${mine?'Play again':'Join '+g.live.n+' players'}</button>`;
  const stats = g.soon
    ? `<div class="stat"><b>${fmt(g.wait+(onList?1:0))}</b><span>Waiting</span></div><div class="stat"><b style="color:#3DF5C4">Soon</b><span>Playtest</span></div><div class="stat"><b>${g.genres[0]}</b><span>Genre</span></div>`
    : `<div class="stat"><b style="color:#FFC83D">${r.avg}</b><span>Rating</span></div><div class="stat"><b>${g.live.n}</b><span>Live now</span></div><div class="stat"><b style="color:#3DF5C4">${g.os?g.os.license:g.badge.split('· ')[1]}</b><span>${g.os?'License':'Build'}</span></div>`;
  const credit = g.soon ? `<p class="credit">Fictional game and maker for the prototype. Cover art: <a href="https://kenney.nl" target="_blank" rel="noopener">Kenney.nl</a> (CC0).</p>`
    : g.os ? `<p class="credit">Open-source game shown as a demo with credit. ${g.title} by ${m.name}, ${g.os.license} license. Source: <a href="${g.os.url}" target="_blank" rel="noopener">${g.os.url.replace('https://','')}</a>. Ads and analytics were removed for this prototype.</p>`
    : `<p class="credit">Fictional maker and stats for the prototype. Game made for this prototype.</p>`;
  s.innerHTML = `<button class="back" data-back>${icon('back')}</button>
    <div class="hero" style="${coverBg(g)}"></div>
    <div class="page-card">
      <h1 class="h1">${g.title}</h1>
      <div class="by"><img class="mini" src="${m.img}" alt=""><b data-maker="${g.maker}">${m.name}</b> · ${g.genres.join(' · ')}</div>
      ${g.soon?`<p class="blurb">${g.blurb}</p>`:''}
      <div class="stats">${stats}</div>
      <div style="height:14px"></div>
      ${mainBtn}
      ${!g.soon?`<div class="box"><h4 style="color:#fff">${icon('users')}In the world right now</h4>${g.live.events.map(e=>`<div class="act"><img src="${AV(e[0])}" alt=""><span><b>${pname(e[0])}</b> ${e[1]}</span></div>`).join('')}</div>`:''}
      ${g.rewards&&g.rewards.length?`<div class="box"><h4>${icon('gift')}Rewards from the maker</h4>${g.rewards.map((rw,i)=>`<div class="rw-row"><div><b>${rw[0]}</b><span>${rw[1]}</span></div><span class="pill ${i===0&&mine?'ok':''}">${i===0&&mine?'Unlocked':'Locked'}</span></div>`).join('')}</div>`:''}
      ${!g.os?`<div class="box"><h4 style="color:#fff">${icon('chat')}Fan room <span class="muted" style="margin:0 0 0 auto;font-size:13px">Discord</span></h4><div class="rw-row"><div><b>Talk to ${m.name} and other fans</b><span>Opens the game's Discord channel</span></div><button class="small-btn" data-join>Join</button></div></div>`:''}
      ${credit}
      <div style="height:24px"></div>
    </div>`;
  s.querySelector('[data-back]').onclick=()=>closeSub('game');
  s.querySelector('[data-play]')?.addEventListener('click',()=>playFromFeed(id));
  s.querySelector('[data-wait]')?.addEventListener('click',()=>{ S.waitlist = onList?S.waitlist.filter(x=>x!==id):[...S.waitlist,id]; save(); openGame(id); if(!onList) toast('You’ll be invited to the first playtest'); });
  s.querySelector('[data-maker]').onclick=()=>openMaker(g.maker);
  s.querySelector('[data-join]')?.addEventListener('click',()=>openDiscord(g));
  openSub('game');
}

// ---------- Discord community ----------
function openDiscord(g){ const d=DISCORD[g.id]||{members:300, online:24}, m=MAKERS[g.maker], box=$('#dc');
  box.querySelector('.dc-t').textContent=`${g.title} on Discord`;
  box.querySelector('.dc-n').innerHTML=`<span class="dot"></span>${d.online} online · ${fmt(d.members)} members`;
  box.querySelector('.dc-who').textContent=`Chat with ${m.name} and other players, share screenshots, and see what's coming in the next build.`;
  box.querySelector('.dc-join').onclick=()=>{ closeDiscord(); toast('In the real app this opens the Discord invite', 2600); };
  box.querySelector('.dc-inv').onclick=()=>invite(g);
  box.classList.remove('hidden'); $('#sheet-bg').classList.remove('hidden'); }
function closeDiscord(){ $('#dc').classList.add('hidden'); $('#sheet-bg').classList.add('hidden'); }
$('#dc-close').onclick=closeDiscord;

// ---------- maker page ----------
function openMaker(key){
  const m=MAKERS[key], list=GAMES.filter(g=>g.maker===key);
  const plays=list.reduce((a,g)=>a+(g.seed?g.seed.plays:0),0);
  const s=$('#s-maker');
  s.innerHTML = `<button class="back" data-back>${icon('back')}</button>
    <div class="hero" style="height:160px;${coverBg(list[0])}"></div>
    <div class="maker-head" style="margin-top:-52px"><img class="avatar big" src="${m.img}" alt="">
      <h1 class="h1" style="margin-bottom:8px">${m.name}</h1><span class="tag">${m.type}</span><p class="muted" style="margin:0 0 6px">${m.bio}</p></div>
    <div class="stats"><div class="stat"><b>${list.length}</b><span>Games</span></div><div class="stat"><b>${m.os?'–':fmt(plays)}</b><span>Plays</span></div><div class="stat"><b>${fmt(list.reduce((a,g)=>a+(g.live?g.live.n:0),0))}</b><span>Live now</span></div></div>
    ${m.os?'':'<button class="btn" data-follow style="margin-top:14px">Follow</button>'}
    <h2 class="h2">Games</h2><div class="grid">${list.map(tile).join('')}</div>`;
  s.querySelector('[data-back]').onclick=()=>closeSub('maker');
  s.querySelector('[data-follow]')?.addEventListener('click',e=>{ e.target.textContent = e.target.textContent==='Follow'?'Following ✓':'Follow'; });
  bindTiles(s); openSub('maker');
}

// ---------- fit the phone frame to the window (desktop) ----------
function fitPhone(){ const k=Math.min(1,(innerHeight-40)/844,(innerWidth-40)/390); document.documentElement.style.setProperty('--fit', k); }
addEventListener('resize', fitPhone); fitPhone();

// ---------- start ----------
fillIcons(document);
buildFeed();
addEventListener('load',()=>{ const [h, via]=location.hash.slice(1).split('/'), i=Math.max(0,PLAYABLE.findIndex(g=>g.id===h));
  if(via==='invite' && PLAYABLE[i]) setTimeout(()=>toast(`A friend invited you to ${PLAYABLE[i].title} — tap Join to play together`, 4200), 600); feed.style.scrollSnapType='none'; feed.scrollTop=i*feed.clientHeight; feed.style.scrollSnapType=''; activateCard(i); });
