/* what a visitor has picked so far follows them from page to page */
const root = document.body.dataset.root, es = document.documentElement.lang == 'es';
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const COLORS = ['white', 'pink', 'lavender', 'red'];

const read = () => { try { return JSON.parse(localStorage.prisca || '{}'); } catch { return {}; } };
export const mine = read();
const link = new URLSearchParams(location.search);
if (COLORS.includes(link.get('color'))) Object.assign(mine, { color: link.get('color'), chose: 1 });
for (const k of ['name', 'letters']) if (link.has(k)) mine[k] = link.get(k).slice(0, k == 'name' ? 24 : 8);

const hear = new Set();
export const onChange = (f) => hear.add(f);
export function pick(o, from) {
  Object.assign(mine, o);
  try { localStorage.prisca = JSON.stringify(mine); } catch { /* private window: it still works, it just won't remember */ }
  if (o.color) document.documentElement.dataset.color = o.color;
  hear.forEach(f => f(o, from));
}
if (mine.color) document.documentElement.dataset.color = mine.color;

export async function copy(text, button) {
  try { await navigator.clipboard.writeText(text); }
  catch { const x = Object.assign(document.createElement('textarea'), { value: text }); x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); }
  const was = button.textContent; button.textContent = button.dataset.done; setTimeout(() => button.textContent = was, 1800);
}

/* ---------- the message to Prisca */
const form = $('#request');
if (form) {
  const f = form.elements, KIND = es
    ? ['una boda', 'una quinceañera', 'un Sweet 16', 'una propuesta de matrimonio', 'un baby shower', 'una despedida de soltera', 'un cumpleaños', 'una fiesta de empresa', 'un evento']
    : ['a wedding', 'a quinceañera', 'a Sweet 16', 'a proposal', 'a baby shower', 'a bridal shower', 'a birthday', 'a company party', 'an event'];
  const today = new Date(); f.date.min = new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  const write = () => {
    const kind = f.what.selectedIndex ? KIND[f.what.selectedIndex - 1] : '';
    const date = f.date.value && new Date(f.date.value + 'T12:00').toLocaleDateString(es ? 'es-US' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const color = $('[name=r-color]:checked')?.value, dot = (s) => /[.!?]$/.test(s) ? s : s + '.';
    const say = es
      ? [date ? `Hola, Prisca. ¿Tiene libre el ${date}${kind ? ` para ${kind}` : ''}?` : kind ? `Hola, Prisca. Estoy planeando ${kind}.` : 'Hola, Prisca. Quiero preguntar por una fecha.',
        f.place.value.trim() && `El lugar es ${dot(f.place.value.trim())}`, f.guests.value && `Somos unos ${f.guests.value} invitados.`,
        color && `Rosas: ${{ white: 'blancas', pink: 'rosa romántico', lavender: 'lavanda y lila', red: 'rojo intenso' }[color]}.`,
        f.name.value.trim() && `Nombre en la pared: ${dot(f.name.value.trim())}`, f.letters.value.trim() && `Letras iluminadas: ${dot(f.letters.value.trim().toUpperCase())}`]
      : [date ? `Hi Prisca! Is ${date} open${kind ? ` for ${kind}` : ''}?` : kind ? `Hi Prisca! I’m planning ${kind}.` : 'Hi Prisca! I’d like to ask about a date.',
        f.place.value.trim() && `The place is ${dot(f.place.value.trim())}`, f.guests.value && `About ${f.guests.value} guests.`,
        color && `Roses: ${{ white: 'white', pink: 'romantic pink', lavender: 'lavender and lilac', red: 'luxurious red' }[color]}.`,
        f.name.value.trim() && `Name on the wall: ${dot(f.name.value.trim())}`, f.letters.value.trim() && `Letters in lights: ${dot(f.letters.value.trim().toUpperCase())}`];
    const text = say.filter(Boolean).join(' ') + (f.more.value.trim() ? `\n\n${f.more.value.trim()}` : '');
    $('#message').textContent = text;
    const e = encodeURIComponent, to = (id, u) => { const a = $(id); a.href = a.href.split('?')[0] + u; };
    to('#go-text', `?&body=${e(text)}`); to('#go-mail', `?subject=${e(es ? 'Consulta de fecha' : 'Checking a date')}&body=${e(text)}`);
  };
  const fill = (o) => {
    if (o.name != null) f.name.value = o.name; if (o.letters != null) f.letters.value = o.letters;
    if (o.color && o.chose) $(`[name=r-color][value=${o.color}]`).checked = true;
    write();
  };
  fill(mine); onChange((o, from) => from == 'form' || fill(o));
  form.addEventListener('input', (e) => {
    if (e.target.name == 'r-color' && e.target.value) pick({ color: e.target.value, chose: 1 }, 'form');
    if (e.target == f.name || e.target == f.letters) pick({ [e.target.name]: e.target.value }, 'form');
    write();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  $('#go-copy').onclick = (e) => copy($('#message').textContent, e.currentTarget);
}

/* ---------- packages: a line in the list and its place in the room */
const deal = $('#deal');
if (deal) {
  const plan = $('.room svg', deal), rows = $$('button[data-on]', deal), narrow = matchMedia('(max-width: 780px)');
  let held = null;
  const show = (b) => {
    rows.forEach(r => r.setAttribute('aria-pressed', r == b));
    $$('g[data-on]', plan).forEach(g => g.classList.toggle('hit', !!b && g.dataset.on == b.dataset.on)); plan.classList.toggle('pick', !!b);
  };
  const party = (id) => $$('g[data-for]', plan).forEach(g => g.style.display = g.dataset.for.includes(id) ? '' : 'none');
  rows.forEach(b => {
    b.onclick = () => { held = held == b ? null : b; show(held); };
    b.onpointerenter = (e) => e.pointerType == 'mouse' && show(b); b.onpointerleave = (e) => e.pointerType == 'mouse' && show(held);
    b.onfocus = () => b.matches(':focus-visible') && show(b);
  });
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && party(e.target.id)), { rootMargin: '-45% 0px -45% 0px' }).observe(rows[0].closest('.pack'));
  const o = new IntersectionObserver(l => l.forEach(e => e.isIntersecting && party(e.target.id)), { rootMargin: '-45% 0px -45% 0px' }); $$('.pack', deal).forEach(p => o.observe(p));
  // on a phone the room stays on top and follows the list as you read
  const r = new IntersectionObserver(l => { if (narrow.matches && !held) l.forEach(e => e.isIntersecting && show(e.target)); }, { rootMargin: '-58% 0px -36% 0px' }); rows.forEach(b => r.observe(b));
}

/* ---------- gallery */
const hang = $('#hang');
if (hang) {
  const all = $$('figure', hang), look = $('#look'), want = { c: '', k: '' }; let at = 0;
  const shown = () => all.filter(f => !f.hidden);
  $('#sift').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = 'c' in b.dataset ? 'c' : 'k';
    want[k] = b.dataset[k]; $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x == b));
    all.forEach(f => f.hidden = (want.c && f.dataset.c != want.c) || (want.k && f.dataset.k != want.k)); $('#none').hidden = shown().length > 0;
  });
  const open = (i) => {
    const list = shown(); at = (i + list.length) % list.length; const f = list[at], im = $('img', f), big = $('img', look);
    const best = $('source[type="image/avif"]', f)?.srcset.split(',').pop().trim().split(' ')[0];
    big.onerror = () => { big.onerror = null; big.src = im.currentSrc || im.src; }; big.src = best || im.src; big.alt = im.alt; $('p', look).textContent = $('figcaption', f).textContent;
    if (!look.open) look.showModal();
  };
  all.forEach(f => $('button', f).onclick = () => open(shown().indexOf(f)));
  look.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) return +b.dataset.go ? open(at + +b.dataset.go) : look.close(); if (e.target.closest('.pic') && e.target.tagName != 'IMG') look.close(); });
  look.addEventListener('keydown', (e) => { if (e.key == 'ArrowRight') open(at + 1); if (e.key == 'ArrowLeft') open(at - 1); });
  let x0 = null; look.addEventListener('touchstart', (e) => x0 = e.touches.length == 1 ? e.touches[0].clientX : null, { passive: true });
  look.addEventListener('touchend', (e) => { const d = x0 == null ? 0 : e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) open(at + (d < 0 ? 1 : -1)); x0 = null; });
  look.addEventListener('close', () => $('button', shown()[at])?.focus());
}

/* ---------- a broken link still has a light switch */
const lamp = $('#lamp'); if (lamp) lamp.onchange = () => $('#lost .sign').classList.toggle('off', !lamp.checked);

const memo = $('#memo'); if (memo) { $('#notes').onclick = () => memo.showModal(); $('.btn', memo).onclick = () => memo.close(); memo.onclick = (e) => e.target == memo && memo.close(); }

/* preview only: counts visits and button taps. No cookies, no names, no IP address, nothing that was typed. */
{
  const q = new URLSearchParams(location.search), test = q.has('test');
  if (location.protocol == 'https:' && (test || !(navigator.webdriver || q.has('me')))) {
    const id = 'visit-' + crypto.randomUUID(), sent = {}, send = (event) => {
      if (sent[event]) return; sent[event] = 1;
      fetch('https://us.i.posthog.com/i/v0/e/', { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key: 'phc_qKFHA2HFEKC6VVeqU2DjPd7ohj27kt7KsM9YwyvnmGJx', event, distinct_id: id, properties: { shop: 'prisca-new', page: document.body.dataset.page, screen: innerWidth < 760 ? 'phone' : 'computer', language: document.documentElement.lang, test, $process_person_profile: false, $geoip_disable: true, $ip: '0.0.0.0' } }) }).catch(() => {});
    };
    let s = 0; const tick = setInterval(() => { if (document.visibilityState == 'visible' && ++s >= 3) { clearInterval(tick); send('demo_opened'); } }, 500);
    addEventListener('input', () => send('demo_tried'), { capture: true, passive: true });
    addEventListener('click', (e) => { const a = e.target.closest?.('a'), u = a?.getAttribute('href') || ''; if (u.startsWith('sms:')) send('message_text_tapped'); else if (u.startsWith('mailto:')) send('message_email_tapped'); else if (e.target.closest?.('#go-copy')) send('message_copied'); else if (e.target.id == 'notes') send('notes_opened'); }, { capture: true, passive: true });
  }
}
