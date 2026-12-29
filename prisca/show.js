/* The home page wall: close enough to touch at first, then the whole setup from across the room. */
import { createWall } from './wall.js?fbc6dc5';
import { mine, pick, onChange, copy } from './site.js?fbc6dc5';

const $ = (q) => document.querySelector(q), root = document.body.dataset.root;
const show = $('#show'), stage = $('#stage'), canvas = $('#wall'), bar = $('#bar'), house = $('#house');
const small = matchMedia('(max-width: 780px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const TABLE = {"&":[438,605,-0.403,2.847],"0":[405,605,-0.376,2.625],"1":[284,605,-0.403,1.566],"2":[369,605,-0.403,2.304],"3":[377,605,-0.462,2.313],"4":[386,605,-0.412,2.471],"5":[374,605,-0.366,2.367],"6":[356,605,-0.403,2.15],"7":[379,605,-0.38,2.349],"8":[363,605,-0.403,2.218],"9":[356,605,-0.416,2.15],"A":[506,605,-0.516,3.186],"B":[453,605,-0.38,3.005],"C":[460,605,-0.376,3.055],"D":[484,605,-0.38,3.281],"E":[428,605,-0.38,2.77],"F":[417,605,-0.38,2.648],"G":[466,605,-0.376,3.163],"H":[482,605,-0.38,3.254],"I":[279,605,-0.38,1.566],"J":[270,605,-0.623,1.204],"K":[474,605,-0.38,3.05],"L":[402,605,-0.38,2.543],"M":[544,605,-0.38,3.779],"N":[480,605,-0.38,3.218],"O":[484,605,-0.376,3.286],"P":[438,605,-0.38,2.829],"Q":[399,605,-0.411,2.507],"R":[468,605,-0.38,3.023],"S":[404,605,-0.348,2.584],"T":[452,605,-0.448,2.874],"U":[482,605,-0.416,3.195],"V":[485,605,-0.52,3.005],"W":[640,605,-0.511,4.313],"X":[490,605,-0.475,3.141],"Y":[482,605,-0.525,2.969],"Z":[411,605,-0.353,2.684]};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const NAME = 5.65;                                        // how high the name hangs, in feet

let fit = closeUp(), fitH = -1;                           // set in the page itself, so the photo and the wall line up
addEventListener('resize', () => { fitH = -1; closeUp(); }); document.fonts.ready.then(() => fitH = -1);

let name = mine.name ?? 'Valentina', letters = (mine.letters ?? 'XV').slice(0, 4), color = mine.color || 'white';
for (const i of ['#t-name', '#b-name']) $(i).value = name; $('#b-letters').value = letters;
const mark = (c) => document.querySelectorAll('[name=t-color], [name=b-color]').forEach(i => i.checked = i.value == c); mark(color);

let wall;
const label = () => canvas.setAttribute('aria-label', canvas.dataset.label.replace('{name}', name.trim() || '…').replace('{letters}', letters || '…'));

createWall(canvas, { img: `${root}img/`, letters: TABLE, small: small.matches }).then(w => { wall = w; if (wall) start(); else plain(); });

/* no 3D graphics on this device: the photo stays and the name is set in type */
function plain() {
  const p = Object.assign(document.createElement('p'), { className: 'plaque', textContent: name }); $('.still').after(p); show.classList.remove('tall');
  $('#t-name').addEventListener('input', (e) => { p.textContent = e.target.value; pick({ name: e.target.value }); });
  document.querySelectorAll('[name=t-color]').forEach(i => i.onchange = () => pick({ color: i.value, chose: 1 }));
}

async function start() {
  const s = wall.s, aim = { x: 0, y: 0 }, now = { x: 0, y: 0, house: 1, bulb: 0, up: 0 };
  let p = 0, byHand = null, later = null, seat = null, going = 0, last = 0, visible = true, swapping = 0;
  Object.assign(s, { a: color, b: color, swap: 1 });

  const place = () => {
    const vw = canvas.clientWidth, vh = canvas.clientHeight, phone = vw < vh * .95, t = still.matches ? +(p > .3) : ease(clamp((p - .02) / .58));
    if (vh != fitH) { fit = closeUp(); fitH = vh; }          // phones grow the window when their address bar slides away
    const barH = bar.offsetHeight, open = vh - barH, [near, y0] = fit;
    const far = phone ? Math.min(vw / 10, open / 12.6) : Math.min(vw / 26.6, Math.max(open / 13, Math.min(vw / 28, open / 9.6)));
    const ppf = Math.exp(mix(Math.log(near), Math.log(far), t)), k = (1 / ppf - 1 / near) / (1 / far - 1 / near);   // k follows the widening view, so nothing swims
    const y1 = (phone ? 4.55 : 4.75 - Math.max(0, 13 - open / far) * .1) - barH / 2 / far, x1 = phone ? 0 : .95;
    s.ppf = ppf; s.view = [mix(0, x1, k), mix(y0, y1, k)];
    s.dist = mix(7, 30, k); s.eye = [now.x * mix(.34, 1.5, t), mix(5.2, 4.6, k) + now.y * mix(.22, .5, t)];
    s.light = [mix(-1.7, -3.2, t) + now.x * mix(2.4, 6, t), mix(7.9, 10.5, t) + now.y * mix(1.6, 3, t), mix(3.3, 11, t)];
    s.key = mix(1.04, 1.5, t); s.reach = mix(4.6, 17, t);
    s.signAt = [0, NAME]; s.signW = mix(Math.min(4.2, .82 * vw / near), 4.2, t); s.signH = 1.9;
    s.arch = phone ? 0 : 1; s.sofa = phone ? 40 : 1.25; s.lz = phone ? 2.4 : 1.6; s.lx = phone ? 0 : -2.35 - (s.span || 6) / 2;
    s.letters = phone ? ease(clamp((p - .42) / .13)) : 1; s.house = now.house; s.bulb = now.bulb; s.up = now.up;
    const there = p > .55; stage.classList.toggle('far', there); stage.classList.toggle('front', phone); bar.inert = !there; stage.classList.toggle('dim', now.house < .5);
    if (later && !phone) couch();
    if (p > .5 && !phone) tags(vw, vh, ppf);
  };

  const cap = $('.cap'), tag = Object.fromEntries([...document.querySelectorAll('.tags span')].map(e => [e.dataset.at, e]));
  let capAt = 0, capX = 0;                                // where the heading's words really end
  const tags = (vw, vh, ppf) => {
    if (capAt != vw) { const r = document.createRange(); r.selectNodeContents(cap.firstChild); capX = Math.max(...[...r.getClientRects()].map(x => x.right)); capAt = vw; }
    const put = (id, x, y, end, after = 0) => {
      const e = tag[id], X = vw / 2 + (x - s.view[0]) * ppf, Y = vh / 2 - (y - s.view[1]) * ppf; e.hidden = false;
      const w = e.offsetWidth; e.hidden = X < 8 || X < after || X + w > vw - 4 || Y < 10 || (Y < cap.offsetTop + cap.offsetHeight && X < capX + 16) || (y - end) * ppf < 36;       // only where there is room for it
      e.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`; e.style.setProperty('--drop', Math.max(0, (y - end) * ppf - e.offsetHeight - 10) + 'px'); return e.hidden ? after : X + w + 16;
    };
    put('arch', 5.4, 9.7, 8.05, put('name', 1, 9.7, NAME + .5, put('wall', -3.9, 9.7, 8.1))); put('lights', s.lx - (s.span || 6) / 2 + .15, 5.5, 4.05);
  };

  // lights go down once the whole setup is in view, unless the visitor has touched the switch
  const lights = () => { const on = byHand ?? p < .80; if (house.checked != on) house.checked = on; return on; };

  // if the picture can't keep up while it moves, draw fewer pixels, then one sharp frame when it stops
  const dense = () => { const k = Math.min(devicePixelRatio || 1, small.matches ? 2 : 1.75), n = canvas.clientWidth * canvas.clientHeight * k * k, most = small.matches ? 1.5e6 : 3e6; return n > most ? k * Math.sqrt(most / n) : k; };
  let q = 1, slow = 0, quick = 0, ready = Infinity, rest_ = 0; const sharp = () => { wall.size(dense()); wall.draw(); };

  const step = (time) => {
    going = 0; const dt = Math.min(.1, last ? (time - last) / 1000 : .016), gap = time - last; last = time;
    if (gap > 5 && gap < 900 && time > ready + 1200) {
      if (gap > 34) { slow += gap > 80 ? 3 : 1; quick = 0; } else { slow = Math.max(0, slow - .5); quick++; }
      if (slow > 5 && q > .36) { q *= gap > 80 ? .6 : .78; slow = 0; } else if (quick > 50 && q < 1) { q = Math.min(1, q * 1.3); quick = 0; }
    }
    const on = lights(), to = { x: aim.x, y: aim.y, house: +on, bulb: on ? 0 : 1, up: on ? 0 : 1 }; let left = 0;
    for (const n in to) { const k = still.matches ? 1 : 1 - Math.exp(-dt / ({ house: .42, up: .5, bulb: .16 }[n] ?? .26)), d = to[n] - now[n]; now[n] = Math.abs(d) < .003 ? to[n] : now[n] + d * k; left += Math.abs(to[n] - now[n]); }
    if (swapping) { const t = clamp((time - swapping) / (still.matches ? 1 : 1700)); s.swap = 1 - (1 - t) ** 1.7; if (t >= 1) { swapping = 0; s.a = s.b; } else left = 1; }
    place(); wall.size(dense() * q); wall.draw(); clearTimeout(rest_);
    if (left > 0 && visible) go(); else { last = 0; if (q < 1) rest_ = setTimeout(sharp, 180); }
  };
  const go = () => { if (!going) going = requestAnimationFrame(step); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) go(); }).observe(stage);

  const scroll = () => { const r = show.getBoundingClientRect(); p = clamp(-r.top / (r.height - innerHeight)); if (p > .01) rest(); go(); };
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
  stage.addEventListener('pointermove', (e) => { if (e.pointerType == 'touch' || still.matches) return; aim.x = e.clientX / innerWidth * 2 - 1; aim.y = 1 - e.clientY / innerHeight * 2; go(); });

  const dye = (c, at) => { if (c == s.b) return; Object.assign(s, { a: s.b, b: c, swap: 0, from: at || s.signAt }); swapping = performance.now(); mark(c); go(); };
  const feet = (e) => { const r = canvas.getBoundingClientRect(); return [s.view[0] + (e.clientX - r.left - r.width / 2) / s.ppf, s.view[1] - (e.clientY - r.top - r.height / 2) / s.ppf]; };
  const order = ['white', 'pink', 'lavender', 'red'];
  canvas.addEventListener('click', (e) => { const c = order[(order.indexOf(s.b) + 1) % 4]; dye(c, feet(e)); pick({ color: c, chose: 1 }, 'wall'); });   // tap the roses and the color starts there

  document.querySelectorAll('[name=t-color], [name=b-color]').forEach(i => i.onchange = () => { dye(i.value, i.name == 't-color' ? [s.view[0], s.view[1] - 1] : null); pick({ color: i.value, chose: 1 }, 'wall'); });
  const rename = (v, from) => { name = v; for (const i of ['#t-name', '#b-name']) if ($(i) != from) $(i).value = v; wall.name(v); label(); go(); };
  for (const i of ['#t-name', '#b-name']) $(i).oninput = (e) => { rename(e.target.value, e.target); pick({ name: e.target.value }, 'wall'); };
  const spell = (v) => { letters = v; label(); wall.letters(v).then(go); };
  $('#b-letters').oninput = (e) => { spell(e.target.value); pick({ letters }, 'wall'); };
  house.onchange = () => { byHand = house.checked; go(); };
  onChange((o, from) => { if (from != 'form') return; if (o.color) dye(o.color); if (o.name != null) rename(o.name); if (o.letters != null) { spell(o.letters.slice(0, 4)); $('#b-letters').value = letters; } });
  for (const f of [bar, $('#try')]) f.addEventListener('submit', (e) => { e.preventDefault(); document.activeElement.blur(); });
  $('#this-one').addEventListener('click', () => pick({ name, letters, color: s.b, chose: 1 }));
  $('#share').onclick = (e) => { const u = new URL(location.href); u.hash = ''; u.search = new URLSearchParams({ name, color: s.b, letters }); if (navigator.share && small.matches) navigator.share({ url: u.href }).catch(() => {}); else copy(u.href, e.currentTarget); };
  canvas.addEventListener('lost', () => stage.classList.remove('on'));

  // the room, the arch and the letters can wait until the first picture is up
  const rest = () => later ??= Promise.all([wall.far(), wall.hall(), wall.letters(letters)]).then(go);
  const couch = () => seat ??= wall.seat().then(go);      // it only fits on wider screens

  await Promise.all([wall.near(), wall.wood(), document.fonts.load('80px "Great Vibes"')]);
  wall.name(name); label(); s.sign = 1; scroll(); wall.size(dense()); place(); wall.draw(); stage.classList.add('on'); document.documentElement.dataset.wall = 'on'; ready = performance.now();
  setTimeout(rest, 900);
  // first visit: the roses turn pink on their own, once, so people see that they can
  if (!mine.color) setTimeout(() => { if (!mine.chose) { dye('pink'); pick({ color: 'pink' }, 'wall'); } }, still.matches ? 0 : 1500);
}
