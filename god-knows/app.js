import { check, clean, enc, dec } from './words.js?v=bac1e960';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width:900px),(min-width:640px) and (min-aspect-ratio:3/2)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), band = (x, a, b, c, d) => clamp((x - a) / (b - a)) * (1 - clamp((x - c) / (d - c)));
const stage = $('#stage'), wrap = $('#wrap'), story = $('#story'), finish = $('#finish'), panel = $('#panel'), line = $('#line');
const caps = [...$$('.c0'), $('.c1'), $('.c2'), $('.c3'), $('.c4'), $('.c5')], poster = $('#poster'), world = $('#world');
const gk = $('#gk'), vb = gk.viewBox.baseVal, letter = { d: gk.firstElementChild.getAttribute('d'), w: vb.width, h: vb.height };
let gone = 0, hero = 0, scene = null, cur = 0, last = 0, seen = true, view = 'mine', got = '', walking = 0;

const online = /^https?:$/.test(location.protocol) && !/claude|anthropic/i.test(location.hostname), base = online ? location.href.split('#')[0] : 'https://godknowsclothingcompany.com/';

const say = (el, t) => { el.textContent = t; };
const put = (t, fade) => { if (scene) scene.write(t, fade); $$('.print').forEach(p => say(p, t)); };
const cards = ['#write', '#sent', '#mine', '#care'].map($);
function card(id, focus = true) { cards.forEach(c => c.hidden = c.id !== id); if (focus) { const h = $('#' + id + ' h2'); if (id === 'write') line.focus({ preventScroll: true }); else h && h.focus({ preventScroll: true }); } }
function face(v, ms) { view = v; $$('.swap button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); if (scene) scene.show(v, calm.matches ? 1 : ms || 1500); root.classList.toggle('look', v === 'mine'); }

const HEAVY = 'If tonight is heavy, call or text 988. Any hour, free.', prints = c => !c || c === 'soft';
const IDEAS = ['you got up anyway', "what you're carrying", 'who you miss today', 'what you prayed at 3 a.m.', 'what it cost you to stay', "I'm proud of you, Dad", "I'm trying", 'how to get you through'];
IDEAS.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { line.value = t; typed(true); }); $('.ideas').append(b); });
function typed(fade) {
  const raw = line.value, v = clean(raw); if (v !== raw) { const p = line.selectionStart; line.value = v; try { line.setSelectionRange(p, p); } catch { } }
  $('#left').textContent = 60 - v.length + ' left'; const c = check(v), n = $('#note');
  say(n, c === 'care' || c === 'soft' ? HEAVY : c === 'no' ? "That one won't print. Try a line you'd be glad to get." : /\p{Extended_Pictographic}/u.test(raw.replace(/[©®™‼⁉]/gu, '')) ? 'Letters only. It prints in one color.' : '');
  if (prints(c)) put(v.trim(), fade === true);
}
line.addEventListener('input', () => typed());
line.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#write button[type=submit]').click(); } });
$('#write').addEventListener('submit', e => {
  e.preventDefault(); const t = clean(line.value).trim(); if (!t) { say($('#note'), 'Write something first. Two words is enough.'); line.focus(); return; }
  const c = check(t); if (c === 'care') { put('', true); return card('care'); } if (!prints(c)) return line.focus();
  put(t); $('#url').value = base + '#m-' + enc(t); say($('#note2'), online ? '' : 'This link works once the site is online. For now, preview it.'); say($('#heavy'), c === 'soft' ? HEAVY : '');
  $('#copy').textContent = online && navigator.share ? 'Share the link' : 'Copy the link'; card('sent');
});
$('#copy').addEventListener('click', async () => {
  const u = $('#url'); if (online && navigator.share) { try { await navigator.share({ text: 'Turn your phone upside down.', url: u.value }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(u.value); say($('#note2'), 'Copied. Paste it in a text.'); } catch { u.focus(); u.select(); say($('#note2'), 'Select the link and copy it.'); }
});
$('#again').addEventListener('click', () => { line.value = ''; typed(true); card('write'); });
$('#careback').addEventListener('click', () => { line.value = ''; typed(true); card('write'); });
$('#peek').addEventListener('click', () => { receive(clean(line.value).trim()); scrollTo({ top: 0, behavior: 'instant' }); });
$('#back').addEventListener('click', () => { got = ''; line.value = ''; typed(true); $('#hello').hidden = false; $('#got').hidden = true; root.classList.remove('got'); hero = 0; card('write'); });
$$('.swap button').forEach(b => b.addEventListener('click', () => face(b.dataset.v)));

// ---------- a picture to post, printed the way the shirts are
const touch = !matchMedia('(hover:hover) and (pointer:fine)').matches; $('#how').textContent = (touch ? 'Press and hold' : 'Right-click') + " the picture to save it. Don't fix it. Let them turn their phones.";
let file = null;
async function picture(t) { // 1080 by 1920, with the words kept clear of the buttons a Story puts at the top and bottom
  if (!scene) return; await document.fonts.ready; put(t); const W = 1080, H = 1920, c = scene.still('front', W, H, .172), g = c.getContext('2d');
  g.fillStyle = '#000'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '800 96px Franklin, Arial, sans-serif'; try { g.letterSpacing = '-3px'; } catch { }
  g.fillText('Turn your phone', 72, 1424); g.fillText('upside down.', 72, 1516); try { g.letterSpacing = '0px'; } catch { } g.font = '600 36px Franklin, Arial, sans-serif'; g.fillText('godknowsclothingcompany.com', 74, 1582);
  const i = $('#shot'); i.src = c.toDataURL('image/jpeg', .92); i.alt = `A black sweatshirt with God Knows... ${t} printed upside down, and the words Turn your phone upside down.`; $('#box').showModal();
  if (online && navigator.canShare) c.toBlob(b => { file = b && new File([b], 'god-knows.jpg', { type: 'image/jpeg' }); $('#post').hidden = !(file && navigator.canShare({ files: [file] })); }, 'image/jpeg', .92);
}
$('#post').addEventListener('click', () => navigator.share({ files: [file] }).catch(() => { }));
$('#pic').addEventListener('click', () => { const t = clean(line.value).trim(), c = check(t); if (c === 'care') return card('care'); if (prints(c)) picture(t); });
$('#keep').addEventListener('click', () => picture(got));
$('#shut').addEventListener('click', () => $('#box').close());

// ---------- opening a link somebody sent
function receive(t) {
  got = t; $$('.theirs').forEach(p => say(p, 'God knows... ' + t)); say($('#worry'), check(t) === 'soft' ? 'Worried about them? Call them now. 988 helps friends too.' : ''); $('#hello').hidden = true; $('#got').hidden = false; root.classList.add('got'); hero = 0; put(t); card('mine', false); face('mine', 1); scene && (scene.S.view = null);
}
function fromLink() { const m = location.hash.match(/^#m-([A-Za-z0-9-]{1,260})$/); if (!m) return; const t = dec(m[1]); if (t && prints(check(t))) receive(t); }
addEventListener('hashchange', fromLink); fromLink();

// ---------- putting it on
const lid = () => ($('.mark') ? $('.mark').offsetHeight + 34 : 26);   // room kept clear above the shirt on phones
const H = () => stage.clientHeight, range = () => Math.max(1, story.offsetHeight - H()), END = () => got ? 1 : 1.32;   // 1 is looking down at it, 1.32 is standing behind it
// scrolls by itself, slowing down wherever there's a line to read: [seconds, how far along]
const WORN = [[0, 0], [1.5, .17], [3.1, .345], [5.2, .448], [6.6, .59], [8.6, .675], [10.2, .835], [12.6, .912], [13.3, .954]], ROUTE = { theirs: [...WORN, [15.8, 1], [17.2, 1.2]], ours: [...WORN, [15.2, 1.02], [17, 1.215], [20.6, 1.32], [22, 1.52]] };
let BEATS, slope; function route() { BEATS = got ? ROUTE.theirs : ROUTE.ours; slope = BEATS.map((b, i) => { const g = k => (BEATS[k + 1][1] - BEATS[k][1]) / (BEATS[k + 1][0] - BEATS[k][0]); if (!i || i === BEATS.length - 1) return 0; const l = g(i - 1), r = g(i); return 2 * l * r / (l + r); }); }
function along(t) { let i = 0; while (i < BEATS.length - 2 && t > BEATS[i + 1][0]) i++; const [a, x] = BEATS[i], [b, y] = BEATS[i + 1], h = b - a, u = clamp((t - a) / h), v = u * u; return x * (2 * v * u - 3 * v + 1) + h * slope[i] * (v * u - 2 * v + u) + y * (3 * v - 2 * v * u) + h * slope[i + 1] * (v * u - v); }
function walk() {
  if (calm.matches) return finish.scrollIntoView(); route(); const last = BEATS.length - 1, T = END(), top = wrap.getBoundingClientRect().top + scrollY, end = finish.getBoundingClientRect().top + scrollY, R = range(), at = clamp((scrollY - top) / R) * T, id = ++walking, rate = got ? 1.3 : 1; let t = 0, was = performance.now();
  while (t < BEATS[last - 1][0] && along(t) < at) t += .02;
  const step = n => { if (id !== walking) return; t += Math.min(.25, (n - was) / 1000) * rate; was = n; const p = along(t); scrollTo({ top: p <= T ? top + p / T * R : top + R + (end - top - R) * (p - T) / .2, behavior: 'instant' }); if (t < BEATS[last][0]) requestAnimationFrame(step); else walking = 0; }; requestAnimationFrame(step);
}
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, ev => { if (!(ev.target.closest && ev.target.closest('#puton,#puton2'))) walking = 0; }, { passive: true }));
$('#puton').addEventListener('click', walk); $('#puton2').addEventListener('click', walk);

function layout(now) {
  const full = H(), w = stage.clientWidth, dt = Math.min(80, now - last), lost = Math.max(0, Math.round(stage.getBoundingClientRect().bottom - innerHeight)), h = full - (lost < full * .5 ? lost : 0); last = now; if (lost !== gone) { gone = lost; root.style.setProperty('--now', h < full ? lost + 'px' : '0px'); }
  const p = clamp(-wrap.getBoundingClientRect().top / range()), T = END(), goal = calm.matches ? (got ? (p < .5 ? 0 : 1) : p < .34 ? 0 : p < .67 ? 1 : T) : p * T; cur += (goal - cur) * (calm.matches ? 1 : 1 - Math.exp(-dt / 95)); if (Math.abs(goal - cur) < .0002) cur = goal;
  const f = finish.getBoundingClientRect().top, inTool = clamp((h - f) / h);
  const on = [band(cur, -2, -1, .045, .09), band(cur, -2, -1, .045, .09), band(cur, .315, .35, .452, .478), band(cur, .56, .59, .675, .705), got ? band(cur, .82, .845, 2, 3) * (1 - clamp(inTool * 3.2)) : band(cur, .82, .845, .915, .93), got ? 0 : band(cur, .942, .956, 1.035, 1.055), got ? 0 : band(cur, 1.19, 1.215, 2, 3) * (1 - clamp(inTool * 3.2))];
  if (calm.matches) { on[2] = on[3] = 0; const o = 1 - clamp(inTool * 3.2); on[4] = got && goal ? o : 0; on[5] = !got && goal === 1 ? o : 0; on[6] = goal > 1 ? o : 0; }
  caps.forEach((c, i) => { const o = on[i] < .01 ? 0 : on[i]; c.style.opacity = o; c.classList.toggle('on', o > 0); });
  if (scene) {
    const S = scene.S; S.s = cur; S.tight = !wide.matches; if (inTool >= .02 && !S.view && T > 1) scene.show('mine', calm.matches ? 1 : 1700); if (inTool < .02 && S.view) { scene.show(null, 900); view = 'mine'; $$('.swap button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === 'mine'))); }
    if (wide.matches) { const e = ease(inTool), x = panel.offsetWidth * e, k = Math.max(1 - ease(clamp(cur / .2)), ease(clamp((cur - .50) / .09)) * (1 - e)); S.rect = { x, y: 0, w: (w - x) * (1 + .34 * k), h }; S.cover = inTool > .995 ? x : 0; }
    else { // phones: the shirt stands in whatever space the words leave free
      S.cover = 0;
      const vh = clamp(panel.getBoundingClientRect().top, h * .34, h), top = stage.getBoundingClientRect().top; S.rect = { x: 0, y: 0, w, h: vh }; S.tool = clamp((1 - vh / h) / .5);
      if (S.view === 'front') S.box = [0, 1, 12 / vh, 1 - 70 / vh]; else if (cur < .2) { if (cur < .02 || !hero || lost) hero = ($(got ? '#got' : '#hello').getBoundingClientRect().top - top - h * .018) / h; S.box = [0, 1, lid() / h, hero]; }
    }
    if (wide.matches) S.box = null;
  } else { root.classList.toggle('look', view === 'mine' && (inTool > .02 || cur > .72 && cur < 1.12)); root.classList.toggle('back', inTool < .02 && cur >= 1.12); root.classList.toggle('tool', inTool > .5); }
}
let lastDraw = 0, slow = 0, odd = false;
function frame(now) {
  requestAnimationFrame(frame); if (!seen || document.hidden) return; const dt = now - lastDraw, at = () => scene ? cur + scene.S.rect.h + scene.S.rect.x + scene.S.rect.w : 0, was = at(); layout(now); if (!scene) return; const moving = walking || scene.busy() || was !== at();
  if (!moving && (odd = !odd)) return;                                          // only breathing: every other frame is enough
  if (moving && dt < 200) { slow = Math.max(0, slow + (dt > 30 ? Math.min(6, dt / 30) : -1)); if (slow > 45 && scene.S.sharp > 1.3) { scene.S.sharp = scene.S.sharp > 1.6 ? 1.6 : 1.3; slow = 0; } }   // a slow phone gets fewer pixels, not fewer frames
  lastDraw = now; scene.render(now);
}
new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(wrap);
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm.matches) stage.parentElement.addEventListener('pointermove', e => { if (scene) { scene.S.tpx = e.clientX / innerWidth * 2 - 1; scene.S.tpy = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

// ---------- further down
{ const l = $('.stand'), t = () => l.scrollWidth > l.clientWidth + 4 ? l.setAttribute('tabindex', '0') : l.removeAttribute('tabindex'); t(); addEventListener('resize', t); addEventListener('load', t); }   // reachable by keyboard when it scrolls sideways
$$('.hang button').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));
const ends = $$('#ends li');
function lower() {
  const h = innerHeight, y = wide.matches ? h * .5 : h * .47; let best = null, bd = 1e9; const box = $('#ends').getBoundingClientRect();
  if (box.top < h && box.bottom > 0) { ends.forEach(l => { const r = l.getBoundingClientRect(), d = Math.abs(r.top + r.height * .36 - y); if (d < bd) { bd = d; best = l; } }); ends.forEach(l => l.classList.toggle('on', l === best)); }
  const w = world.getBoundingClientRect(); if (!calm.matches && w.top < h && w.bottom > 0) { const q = clamp(-w.top / (w.height - h)); poster.style.transform = `rotate(${(180 * (1 - ease(clamp((q - .10) / .66)))).toFixed(2)}deg)`; }
}
let queued = false; addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; lower(); }); } }, { passive: true }); addEventListener('resize', lower); lower();
$('#join').addEventListener('submit', e => { e.preventDefault(); const m = $('#mail'); say($('#jnote'), /^\S+@\S+\.\S{2,}$/.test(m.value.trim()) ? 'This is only a design preview, so nothing was sent.' : 'That email looks unfinished. Check it and try again.'); });

requestAnimationFrame(frame);
(async () => {
  try {
    await Promise.all([document.fonts.load('700 60px "Grenze Gotisch"', 'God Knows'), document.fonts.load('800 60px Franklin', 'Turn')]).catch(() => { });
    const { createScene } = await import('./scene.js?v=bac1e960'); scene = await createScene($('#gl'), { letter }); if (!scene) throw 0; scene.S.breathe = !calm.matches; if (got) scene.write(got); else if (line.value) typed(); window.__scene = scene;
    layout(performance.now()); scene.render(performance.now()); root.classList.add('live');
    $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); still(); });
  } catch (e) { still(e); }
})();
function still(e) { // no 3D here: the same story with two photographs
  scene = null; root.classList.remove('live'); root.classList.add('flat'); $$('.mine img,.back img').forEach(m => { m.src = wide.matches ? m.dataset.wide : m.dataset.src; }); $('#pic').hidden = $('#keep').hidden = true; if (e) console.warn(e);
}
