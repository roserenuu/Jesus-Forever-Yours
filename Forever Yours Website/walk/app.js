import PLACES from './places.js';
import { sound } from './sound.js';
import { BOOKS, COUNT, PLAN, book, chapterName, find, names, parseRef, step } from './bible.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('walk.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('walk.' + k, JSON.stringify(v)); } catch {} } };
const track = (n, p) => { try { window.gtag?.('event', n, p); } catch {} };
const byId = Object.fromEntries(PLACES.map(p => [p.id, p])), walk = $('#walk'), pins = $('#w-pins'), card = $('#w-card'), panel = $('#w-panel'), BASE = location.pathname;
let viewer, map, cur, open = false, pane = null, game = null, tour = 0, opener, noGL = false, wantSound = store.get('sound', true);

// ---------- opening, closing, addresses ----------
const setHash = (h, push) => history[push ? 'pushState' : 'replaceState'](null, '', h ? BASE + '#' + h : BASE);
function show() {
  if (open) return; open = true; opener = document.activeElement; walk.hidden = false; document.documentElement.classList.add('w-open'); for (const e of document.body.children) if (e !== walk && e.tagName !== 'SCRIPT') e.inert = true;
  if (wantSound && navigator.userActivation?.hasBeenActive !== false) sound.set(true); paintSound(); walk.focus({ preventScroll: true });
}
function close() {
  if (!open) return; open = false; endGame(); setTour(false); closePane(); viewer?.stop(); viewer?.motion(false); paintMotion(); sound.quiet(); walk.hidden = true; document.documentElement.classList.remove('w-open'); for (const e of document.body.children) e.inert = false; setHash('', false); opener?.focus?.({ preventScroll: true });
}
async function getViewer() {
  if (viewer || noGL) return viewer; const { Viewer } = await import('./viewer.js'); if (viewer || noGL) return viewer;
  try { viewer = new Viewer($('#w-view'), placePins, pins); window.__walk = viewer; } catch { noGL = true; walk.classList.add('flat'); } $('#w-view').addEventListener('pointerdown', () => { setTour(false); pins.querySelector('.open')?.classList.remove('open'); }); return viewer;
}
let going = 0;
async function go(p, { push = false, hash = true } = {}) {
  show(); const id = ++going; cur = p; if (hash) setHash(p.id, push); walk.classList.add('loading'); pins.replaceChildren(); if (!game) fillCard(p);
  await getViewer(); if (id !== going || !open) return;
  if (viewer) { viewer.start(); try { await viewer.show(p); } catch { if (id === going) say('This picture did not load. Check your connection and try again.'); } } else { const i = $('#w-flat'); i.src = `/walk/s/${p.id}.webp`; i.alt = p.title; i.onload = () => { i.parentNode.scrollLeft = i.width * p.u - i.parentNode.clientWidth / 2; }; }
  if (id !== going) return; walk.classList.remove('loading'); sound.place(p.sound); if (!game) { makePins(p); if (viewer && !store.get('seen', false)) { store.set('seen', true); say('Drag to look all around. Tap the white dots to learn more.'); } track('walk_place', { place: p.id }); }
  if (map && pane === 'map') map.focus(p); const n = PLACES[(PLACES.indexOf(p) + 1) % PLACES.length]; setTimeout(() => { if (id === going) new Image().src = `/walk/p/${n.id}.webp`; }, 1500);
}
const move = d => { closePane('soft'); go(PLACES[(PLACES.indexOf(cur) + d + PLACES.length) % PLACES.length]); };
function route(push) {
  const h = decodeURIComponent(location.hash.slice(1)); if (!h) { if (open && !push) close(); return; }
  if (byId[h]) { endGame(); closePane(); return go(byId[h], { hash: false }); }
  const r = h.match(/^read-([a-z0-9-]+?)-(\d+)$/); if (r) { const b = BOOKS.findIndex(n => n.toLowerCase().replace(/ /g, '-') === r[1]) + 1, c = +r[2]; if (b && c >= 1 && c <= COUNT[b - 1]) return tool('read', { b, c }); }
  if (['map', 'read', 'plan', 'find', 'game'].includes(h)) tool(h);
}
let sayT; function say(t) { const s = $('#w-say'); s.textContent = t; s.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => s.classList.remove('on'), 3200); }

// ---------- the card and the tap points ----------
function fillCard(p) {
  card.hidden = false; $('.c-era', card).textContent = p.era; $('.c-title', card).textContent = p.title; $('.c-where', card).textContent = `${p.where} · ${p.ref}`; $('.c-text', card).textContent = p.text; $('.c-verse', card).textContent = p.verse; $('.c-ref', card).textContent = `${p.ref}, NLT`;
  const b = $('.c-read', card); b.textContent = `Read ${chapterName(p.b, p.c)}`; b.onclick = () => tool('read', { b: p.b, c: p.c, v: p.v, z: p.z }); $('.c-n', card).textContent = `${PLACES.indexOf(p) + 1} of ${PLACES.length}`; $('.c-more', card).scrollTop = 0;
}
$('#w-fold').onclick = () => { const f = card.classList.toggle('full'); $('#w-fold').setAttribute('aria-expanded', f); $('#w-fold').setAttribute('aria-label', f ? 'Show less' : 'Show the verse'); };
function makePins(p) {
  pins.replaceChildren(...p.pins.map(([x, y, label, note]) => { const b = el('button', 'pn'); b.at = [x, y]; b.append(el('i'), el('span', 'pn-l', label), el('span', 'pn-n', note)); b.setAttribute('aria-expanded', 'false');
    b.onclick = () => { const o = !b.classList.contains('open'); $$('.pn', pins).forEach(e => { e.classList.remove('open'); e.setAttribute('aria-expanded', 'false'); }); if (o) { b.classList.add('open'); b.setAttribute('aria-expanded', 'true'); setTour(false); if (innerWidth <= 860 && card.classList.contains('full')) $('#w-fold').click(); viewer?.lookAt(x, y); } };
    b.onfocus = () => { if (b.matches(':focus-visible')) viewer?.lookAt(x, y); }; b.style.visibility = 'hidden'; return b; }));
}
function placePins(project, yaw, w, h) { for (const b of pins.children) { const q = project(b.at); if (!q || q[0] < -80 || q[0] > w + 80 || q[1] < -40 || q[1] > h + 40) { if (b !== document.activeElement) b.style.visibility = 'hidden'; continue; } b.style.visibility = ''; b.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; b.classList.toggle('lf', q[0] > w - 170); } }

// ---------- the round buttons ----------
const paintSound = () => { const b = $('#w-sound'); b.setAttribute('aria-pressed', sound.on); b.title = sound.on ? 'Sound is on' : 'Sound is off'; };
$('#w-sound').onclick = () => { wantSound = !sound.on; sound.set(wantSound); store.set('sound', wantSound); if (wantSound && cur) sound.place(cur.sound); paintSound(); };
const paintMotion = () => $('#w-motion').setAttribute('aria-pressed', !!viewer?.gyro);
$('#w-motion').onclick = async () => { if (!viewer) return; const was = viewer.gyro, ok = await viewer.motion(!was); paintMotion(); if (!was) say(ok ? 'Move your phone to look around' : 'Your phone did not share its motion. You can still drag to look.'); };
if (matchMedia('(pointer: coarse)').matches && window.DeviceOrientationEvent && navigator.maxTouchPoints) $('#w-motion').hidden = false;
$('#w-share').onclick = () => game ? share('Where in the Bible am I?', 'Can you guess where you are in the Bible?', 'game') : share(cur ? `Stand inside ${cur.title}` : 'Walk With Me', cur ? `I am standing inside the Bible: ${cur.title}, ${cur.ref}.` : 'Stand inside the Bible.', cur?.id);
async function share(title, text, id) { const url = `https://jesusforeveryours.com/walk/${id ? '#' + id : ''}`; track('walk_share', { place: id || 'page' }); try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title, text, url }); await navigator.clipboard.writeText(`${text} ${url}`); say('Link copied'); } catch (e) { if (e.name !== 'AbortError') say(url); } }
function setTour(on) { clearInterval(tour); tour = on ? setInterval(() => { if (!document.hidden) go(PLACES[(PLACES.indexOf(cur) + 1) % PLACES.length]); }, 24000) : 0; if (viewer) viewer.auto = !!on; const b = $('#w-tour'); b.setAttribute('aria-pressed', !!on); b.lastElementChild.textContent = on ? 'Stop' : 'Walk for me'; }
$('#w-tour').onclick = () => { setTour(!tour); if (tour) { closePane(); say('Sit back. The next place comes in a moment.'); } };
$('#w-close').onclick = close; $('#w-prev').onclick = () => move(-1); $('#w-next').onclick = () => move(1);

// ---------- panels ----------
const TITLES = { map: 'Pick a place on the map', read: 'The Bible', plan: 'One year with the Bible', find: 'Search' };
async function tool(name, arg) {
  if (name === 'game') return startGame(); endGame(); setTour(false); const first = !cur;
  if (first || !open) { const at = arg && PLACES.find(p => p.b === arg.b && p.c === arg.c); go(at || cur || byId['red-sea'], { hash: false }); }
  pane = name; walk.dataset.pane = name; $$('[data-tool]', walk).forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === name)); $('#w-map').hidden = name !== 'map'; panel.hidden = name === 'map';
  if (name === 'map') { if (!map) { const { BibleMap } = await import('./map.js'); map ||= new BibleMap($('#w-mapview'), PLACES, p => { closePane(); go(p); }); beyond(); } requestAnimationFrame(() => map.focus(cur)); setHash('map', false); return $('#w-map').focus({ preventScroll: true }); }
  $('.p-t', panel).textContent = TITLES[name]; const body = $('.p-b', panel); body.replaceChildren(); body.scrollTop = 0; body.className = 'p-b ' + name; ({ read: drawRead, plan: drawPlan, find: drawFind })[name](body, arg); if (name !== 'read') setHash(name, false); if (name !== 'find') panel.focus({ preventScroll: true });
}
function closePane(soft) { if (!pane) return; pane = null; delete walk.dataset.pane; panel.hidden = true; $('#w-map').hidden = true; $$('[data-tool]', walk).forEach(b => b.setAttribute('aria-pressed', 'false')); if (open && cur && !soft && !game) setHash(cur.id, false); }
$$('.p-x').forEach(b => b.onclick = () => { const t = pane; closePane(); $(`#walk [data-tool="${t}"]`)?.focus({ preventScroll: true }); });
$$('[data-tool]').forEach(b => b.onclick = e => { e.preventDefault(); pane === b.dataset.tool && open ? closePane() : tool(b.dataset.tool); });
$$('[data-zoom]').forEach(b => b.onclick = () => map.zoom(+b.dataset.zoom));
function beyond() { const l = $('#w-beyond'); PLACES.filter(p => !p.at).forEach(p => { const b = el('button', '', p.title); b.onclick = () => { closePane(); go(p); }; l.append(b); }); }

// ---------- reading ----------
let size = store.get('size', 19), readN = 0;
function drawRead(body, a) {
  a ||= store.get('last', null) || (cur ? { b: cur.b, c: cur.c } : { b: 1, c: 1 }); const { b, c } = a, id = ++readN; store.set('last', { b, c }); setHash(`read-${BOOKS[b - 1].toLowerCase().replace(/ /g, '-')}-${c}`, false);
  const bar = el('div', 'r-bar'), sb = el('select'), sc = el('select'); sb.setAttribute('aria-label', 'Book'); sc.setAttribute('aria-label', 'Chapter'); BOOKS.forEach((n, i) => sb.add(new Option(n, i + 1, false, i + 1 === b))); for (let i = 1; i <= COUNT[b - 1]; i++) sc.add(new Option(i, i, false, i === c));
  const re = (b, c) => { body.replaceChildren(); body.scrollTop = 0; drawRead(body, { b, c }); }; sb.onchange = () => { re(+sb.value, 1); $('select', body).focus(); }; sc.onchange = () => { re(b, +sc.value); $$('select', body)[1].focus(); };
  const mk = (t, l, f) => { const x = el('button', 'r-s', t); x.setAttribute('aria-label', l); x.onclick = f; return x; }, art = el('article', 'r-t'), fit = d => { size = Math.max(15, Math.min(28, size + d)); store.set('size', size); art.style.fontSize = size + 'px'; }; fit(0);
  bar.append(sb, sc, mk('A', 'Smaller text', () => fit(-2)), mk('A', 'Larger text', () => fit(2))); body.append(bar, el('h3', '', chapterName(b, c)));
  const here = PLACES.filter(p => p.b === b && p.c === c); if (here.length) { const w = el('div', 'r-here'); here.forEach(p => { const x = el('button'); const i = new Image(72, 48); i.src = `/walk/t/${p.id}.webp`; i.alt = ''; const s = el('span'); s.append(el('small', '', 'Stand here'), el('b', '', p.title)); x.append(i, s); x.onclick = () => { go(p, { hash: false }); if (innerWidth < 800) closePane(); }; w.append(x); }); body.append(w); }
  art.append(el('p', 'soft', 'Opening the Bible…')); body.append(art);
  book(b).then(d => { if (id !== readN) return; art.replaceChildren(...d[c - 1].map((t, i) => { const v = i + 1, p = el('p'); if (a.v && v >= a.v && v <= (a.z || a.v)) p.className = 'hit'; p.append(el('sup', '', v), document.createTextNode(' ' + t)); return p; }));
    const n = el('nav', 'r-n'), back = step(b, c, -1), next = step(b, c, 1); n.setAttribute('aria-label', 'Chapters'); if (back) { const x = el('button', '', chapterName(...back)); x.onclick = () => { re(...back); panel.focus({ preventScroll: true }); }; n.append(x); } if (next) { const x = el('button', 'next', chapterName(...next)); x.onclick = () => { re(...next); panel.focus({ preventScroll: true }); }; n.append(x); }
    art.after(n); n.after(el('p', 'soft end', 'King James Version')); const h = $('.hit', art); if (h) body.scrollTop = h.offsetTop - body.offsetTop - 90; }, () => { if (id !== readN) return; const x = el('button', 'w-btn', 'Try again'); x.onclick = () => re(b, c); art.replaceChildren(el('p', '', 'This chapter did not load. Check your connection.'), x); });
}

// ---------- the plan ----------
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, day0 = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d); };
const dayOf = s => Math.round((day0(iso(new Date())) - day0(s)) / 864e5), nice = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), plus = (s, n) => { const d = day0(s); d.setDate(d.getDate() + n); return d; };
function drawPlan(body) {
  const st = store.get('plan', null), again = () => { body.replaceChildren(); drawPlan(body); };
  if (!st) { body.append(el('p', 'lead', 'The whole Bible in 365 days, about fifteen minutes a day. Every day has a little of the Old Testament and something from the New Testament, Psalms or Proverbs.'));
    const b = el('button', 'w-btn', 'Start today'), l = el('label', 'pl-d', 'Or pick a day to begin'), i = el('input'); i.type = 'date'; i.value = iso(new Date()); l.append(i); const g = v => { if (!/^\d{4}-\d\d-\d\d$/.test(v)) return; store.set('plan', { start: v, done: [] }); track('walk_plan_start'); again(); }; b.onclick = () => g(iso(new Date())); const ok = el('button', 'w-btn line', 'Begin on this day'); ok.onclick = () => g(i.value); body.append(b, l, ok); return printBtn(body, null); }
  const done = new Set(st.done), n = dayOf(st.start), today = Math.max(0, Math.min(364, n)), next = [...PLAN.keys()].find(d => !done.has(d)); const save = () => store.set('plan', { start: st.start, done: [...done] });
  const top = el('div', 'pl-top'), pr = el('progress'); pr.max = 365; pr.value = done.size; pr.setAttribute('aria-label', 'Days read'); top.append(el('b', '', `${done.size} of 365 days read`), pr); body.append(top);
  if (n < 0) body.append(el('p', 'lead', `Your plan begins on ${nice(day0(st.start))}.`)); else if (next == null) body.append(el('p', 'lead', 'You read the whole Bible. Well done.')); else if (next < today) body.append(el('p', 'lead', `You left off on day ${next + 1}. There is no rush. Pick up right there.`));
  const row = (d, big) => { const r = el('div', 'pl-r' + (big ? ' big' : '')), c = el('input'), t = el('div'); c.type = 'checkbox'; c.checked = done.has(d); c.setAttribute('aria-label', `Day ${d + 1} is read`); c.onchange = () => { c.checked ? done.add(d) : done.delete(d); save(); const y = body.scrollTop; again(); body.scrollTop = y; }; t.append(el('small', '', `Day ${d + 1} · ${plus(st.start, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)); names(PLAN[d]).forEach(x => { const b = el('button', '', x.t); b.onclick = () => tool('read', { b: x.b, c: x.c }); t.append(b); }); r.append(c, t); return r; };
  if (n >= 0) body.append(el('h3', '', n > 364 ? 'Day 365' : 'Today'), row(today, true)); if (next != null && next < today) body.append(el('h3', '', 'Pick up here'), row(next, true));
  const all = el('details', 'pl-all'); all.open = store.get('all', false); all.ontoggle = () => { store.set('all', all.open); if (all.open && !all.dataset.y) { all.dataset.y = 1; all.append(...PLAN.map((_, d) => row(d))); } }; all.append(el('summary', '', 'See all 365 days')); if (all.open) { all.dataset.y = 1; all.append(...PLAN.map((_, d) => row(d))); } body.append(all); printBtn(body, st.start);
  const re = el('button', 'w-link', 'Start over'); let sure = false; re.onclick = () => { if (!sure) { sure = true; re.textContent = 'Tap again to erase your progress'; return; } store.set('plan', null); again(); }; body.append(re);
}
function printBtn(body, start) { const b = el('button', 'w-btn line', 'Print the plan'); b.onclick = () => { const p = $('#w-print'); p.replaceChildren(el('h1', '', 'One year with the Bible'), el('p', '', 'jesusforeveryours.com/walk')); const l = el('ol'); PLAN.forEach((d, i) => { const r = el('li'); r.append(el('b', '', start ? plus(start, i).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : `Day ${i + 1}`), document.createTextNode(' ' + names(d).map(x => x.t).join(', '))); l.append(r); }); p.append(l); print(); }; body.append(b); }

// ---------- search ----------
let hunt = 0;
function drawFind(body) {
  const i = el('input', 'f-q'), out = el('div', 'f-o'); i.type = 'search'; i.placeholder = 'A place, a verse or a word'; i.setAttribute('aria-label', 'Search'); i.enterKeyHint = 'search'; out.setAttribute('aria-live', 'polite'); body.append(i, out); let t; const run = () => {
    const q = i.value.trim(), id = ++hunt; out.replaceChildren(); if (q.length < 2) { out.append(el('p', 'soft', 'Try Moses, John 3:16 or living water.')); return; }
    const r = parseRef(q); if (r && (r.given || q.length > 2)) { const b = el('button', 'f-r'); b.append(el('b', '', chapterName(r.b, r.c) + (r.v ? `:${r.v}` : '')), el('span', '', 'Open this chapter')); b.onclick = () => tool('read', r); out.append(b); }
    const w = q.toLowerCase().split(/\s+/), hit = PLACES.filter(p => { const s = `${p.title} ${p.where} ${p.ref} ${p.text} ${p.pins.map(x => x[2]).join(' ')}`.toLowerCase(); return w.every(x => s.includes(x)); }).slice(0, 8);
    if (hit.length) out.append(el('h3', '', 'Places')); hit.forEach(p => { const b = el('button', 'f-p'), im = new Image(72, 48); im.src = `/walk/t/${p.id}.webp`; im.alt = ''; const s = el('span'); s.append(el('b', '', p.title), el('small', '', p.ref)); b.append(im, s); b.onclick = () => { closePane(); go(p); }; out.append(b); });
    if (r?.v || q.length < 3) return; const h = el('h3', '', 'Looking through the Bible…'), l = el('div'), l2 = el('div'); out.append(h, l, l2); clearTimeout(t); t = setTimeout(() => find(q, (b, c, v, text, exact) => { if (id !== hunt) return; const x = el('button', 'f-r'), s = el('span'); let at = 0; const re = new RegExp(w.map(y => y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi'); for (const m of text.matchAll(re)) { s.append(text.slice(at, m.index), el('mark', '', m[0])); at = m.index + m[0].length; } s.append(text.slice(at)); x.append(el('b', '', `${b === 19 ? 'Psalm' : BOOKS[b - 1]} ${c}:${v}`), s); x.onclick = () => tool('read', { b, c, v }); (exact ? l : l2).append(x); }, () => id === hunt && pane === 'find').then(n => { if (id === hunt) h.textContent = n ? `${n.toLocaleString('en-US')} ${n === 1 ? 'verse' : 'verses'}${n > 200 ? ', showing the first ones' : ''}` : 'No verses with those words in the King James Version'; }, () => { if (id === hunt) h.textContent = 'The search did not load. Check your connection.'; }), 350); };
  i.oninput = run; run(); i.focus({ preventScroll: true });
}

// ---------- where am I? ----------
const mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
function startGame() { closePane('soft'); setTour(false); game = { n: 0, right: 0, list: mix(PLACES).slice(0, 5) }; show(); setHash('game', false); walk.classList.add('gaming'); card.hidden = true; $('#w-game').hidden = false; track('walk_game_start'); ask(); }
function endGame() { if (!game) return; game = null; walk.classList.remove('gaming'); $('#w-game').hidden = true; if (cur && open) { fillCard(cur); makePins(cur); setHash(cur.id, false); } }
function ask() {
  const p = game.list[game.n], box = $('#w-game'), near = mix(PLACES.filter(x => x !== p && x.era === p.era)).slice(0, 1), rest = mix(PLACES.filter(x => x !== p && !near.includes(x))).slice(0, 3 - near.length); box.replaceChildren(el('small', '', `Round ${game.n + 1} of 5`), el('h2', '', 'Where in the Bible are you?'), el('p', '', 'Look all around, then choose.')); const o = el('div', 'g-o'); box.append(o);
  mix([p, ...near, ...rest]).forEach(x => { const b = el('button', '', x.title); b.onclick = () => { const ok = x === p; if (ok) game.right++; $$('button', o).forEach(y => { y.disabled = true; if (y.textContent === p.title) y.classList.add('yes'); }); if (!ok) b.classList.add('no'); $('h2', box).textContent = ok ? 'Yes!' : 'Not quite'; $('p', box).textContent = `This is ${p.title}, ${p.ref}. ${p.text}`; makePins(p); const n = el('button', 'w-btn', game.n < 4 ? 'Next place' : 'See my score'); n.onclick = () => { game.n++; game.n < 5 ? ask() : score(); }; box.append(n); n.focus({ preventScroll: true }); }; o.append(b); }); go(p, { hash: false });
}
function score() { const r = game.right, box = $('#w-game'); track('walk_game_end', { score: r }); box.replaceChildren(el('small', '', 'Your score'), el('h2', '', `${r} of 5`), el('p', '', r === 5 ? 'You know your way around the Bible.' : r > 2 ? 'You have been here before.' : 'Now you have five new places to read about.')); const a = el('button', 'w-btn', 'Play again'), s = el('button', 'w-btn line', 'Share my score'), x = el('button', 'w-link', 'Back to walking'); a.onclick = startGame; s.onclick = () => share('Where in the Bible am I?', `I got ${r} of 5 on Where in the Bible am I? Can you beat me?`, 'game'); x.onclick = endGame; box.append(a, s, x); a.focus({ preventScroll: true }); }

// ---------- keys, links, start ----------
const held = new Set(), KEY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const steer = () => { if (viewer) { viewer.keys = held.size ? [...held].reduce((a, k) => [a[0] + KEY[k][0], a[1] + KEY[k][1]], [0, 0]) : null; if (held.size) { viewer.touched = true; viewer.turn = null; } } };
addEventListener('keydown', e => { if (!open || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') { e.preventDefault(); return pane ? closePane() : game ? endGame() : close(); } if (KEY[e.key] && !e.target.closest('input,select,.p-b')) { e.preventDefault(); if (pane === 'map') return; held.add(e.key); steer(); setTour(false); } });
addEventListener('keyup', e => { held.delete(e.key); steer(); }); addEventListener('blur', () => { held.clear(); steer(); });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || open) return; const h = a.hash.slice(1); if (byId[h]) { e.preventDefault(); go(byId[h], { push: true }); } });
addEventListener('hashchange', () => route()); addEventListener('popstate', () => { if (!location.hash && open) close(); });
route(true);
