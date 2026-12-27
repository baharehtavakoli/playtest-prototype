// The result card (1200×627) and sharing it
const W = 1200, H = 627, LINK = 'https://baharehtavakoli.github.io/playtest-prototype/#reactor';
const fmt = (n) => Number(n).toLocaleString('en-US');
const outcome = (r) => (r.stationDown ? 3 : Math.min(r.explosions, 2));
const HEAD = ['Flawless shift. Every pump survived.', 'Only one pump blew up on my watch.', 'Two pumps exploded. The ship is fine.', 'I blew up the engine room.'];
const COLOR = ['#8dffdf', '#ffe09a', '#ffc06a', '#ff8d6b'];

export async function drawCard(r) {
  await Promise.all(['900 60px Nunito', '800 30px Nunito'].map((f) => document.fonts.load(f)));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#0d1319'; x.fillRect(0, 0, W, H);
  if (r.snapshot) x.drawImage(r.snapshot, 0, 0, W, H);
  const shade = (y0, y1, a, b) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(9,14,18,${a})`); g.addColorStop(1, `rgba(9,14,18,${b})`); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0); };
  shade(0, 260, 0.94, 0); shade(H - 230, H, 0, 0.95);
  const text = (t, px, py, size, color, align = 'left', w = 900) => { x.font = `${w} ${size}px Nunito, sans-serif`; x.textAlign = align; x.fillStyle = color; x.shadowColor = '#000a'; x.shadowBlur = 14; x.fillText(t, px, py); x.shadowBlur = 0; };
  const kind = outcome(r); let size = 66; x.font = `900 ${size}px Nunito`; while (x.measureText(HEAD[kind]).width > W - 100) x.font = `900 ${--size}px Nunito`;
  text(r.mode === 'daily' ? `Reactor Shift, night ${r.day}` : 'Reactor Shift, practice', 50, 62, 30, '#ead9bf', 'left', 800);
  text(HEAD[kind], 50, 132, size, COLOR[kind]);
  text(fmt(r.score), 50, H - 82, 96, '#fff');
  text(r.rank, 52, H - 38, 32, '#ffe09a', 'left', 800);
  text('Can you beat it?', W - 50, H - 82, 48, '#fff', 'right');
  text('Play it on Storic', W - 50, H - 38, 30, '#ead9bf', 'right', 800);
  return c;
}
const toBlob = (c) => new Promise((r) => c.toBlob(r, 'image/png'));
export async function saveImage(r) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(await toBlob(await drawCard(r))); a.download = `reactor-shift-${r.mode === 'daily' ? 'night-' + r.day : 'practice'}.png`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function shareResult(r) {
  const text = `${HEAD[outcome(r)]}\n${fmt(r.score)} points, ${r.rank}\nCan you beat it? ${LINK}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(text); return 'Copied. Paste it anywhere.'; } catch { return 'Sharing is blocked here.'; }
}
