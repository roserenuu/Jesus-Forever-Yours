// The satellite map: two pictures (the Bible lands, and a sharper Israel on top), dragged and zoomed as one.
const W = 4096, H = 2816, X0 = 67 * 256, Y0 = 46 * 256, WORLD = 128 * 256;
export const spot = (lat, lon) => { const r = lat * Math.PI / 180; return [(lon + 180) / 360 * WORLD - X0, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * WORLD - Y0]; };
export class BibleMap {
  constructor(root, places, onPick) {
    this.root = root; this.onPick = onPick; this.places = places.filter(p => p.at).map(p => ({ p, xy: spot(...p.at) }));
    root.innerHTML = '<div class="mp-in"><img src="/walk/map/lands.webp" width="4096" height="2816" alt="Satellite picture of the Bible lands, from Italy to Persia" draggable="false"><img class="mp-is" src="/walk/map/israel.webp" alt="" draggable="false"></div><div class="mp-pins"></div>';
    this.inn = root.firstChild; this.pins = root.lastChild; this.s = .3; this.x = this.y = 0;
    const pts = new Map(); let gap = 0, moved = 0;
    root.addEventListener('pointerdown', e => { if (e.target.closest('button,.mp-list')) return; root.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; this.list?.remove(); });
    root.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = root.getBoundingClientRect(); if (gap) this.zoom(d / gap, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); gap = d; } else { this.x += dx; this.y += dy; this.draw(); } });
    const up = e => { pts.delete(e.pointerId); gap = 0; }; root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('wheel', e => { e.preventDefault(); const r = root.getBoundingClientRect(); this.zoom(Math.exp(-e.deltaY * .0018), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    new ResizeObserver(() => root.clientWidth && (this.seen ? this.draw() : this.home())).observe(root);
  }
  min() { return Math.max(this.root.clientWidth / W, this.root.clientHeight / H); }
  zoom(f, cx = this.root.clientWidth / 2, cy = this.root.clientHeight / 2) { const s = Math.max(this.min(), Math.min(9, this.s * f)), k = s / this.s; this.x = cx - (cx - this.x) * k; this.y = cy - (cy - this.y) * k; this.s = s; this.draw(); }
  view(cx, cy, s) { this.s = Math.max(this.min(), s); this.x = this.root.clientWidth / 2 - cx * this.s; this.y = this.root.clientHeight / 2 - cy * this.s; this.draw(); }
  home() { this.seen = true; const [x, y] = spot(31.4, 36.6), w = this.root.clientWidth; this.view(x, y, w < 700 ? .62 : .85); }
  focus(p) { this.now = p?.id; if (!this.seen) this.home(); else if (p?.at) { const [x, y] = spot(...p.at); this.view(x, y, Math.max(this.s, 2.2)); } else this.draw(); }
  draw() {
    const w = this.root.clientWidth, h = this.root.clientHeight; if (!w) return; this.list?.remove(); this.s = Math.max(this.s, this.min());
    this.x = Math.min(0, Math.max(w - W * this.s, this.x)); this.y = Math.min(0, Math.max(h - H * this.s, this.y));
    this.inn.style.transform = `translate(${this.x}px,${this.y}px) scale(${this.s})`;
    const g = []; for (const q of this.places) { const x = q.xy[0] * this.s + this.x, y = q.xy[1] * this.s + this.y; const n = g.find(o => Math.hypot(o.x - x, o.y - y) < 38); if (n) { n.l.push(q); n.x += (x - n.x) / n.l.length; n.y += (y - n.y) / n.l.length; } else g.push({ x, y, l: [q] }); }
    for (let again = true; again;) { again = false; for (let i = 0; i < g.length && !again; i++) for (let j = i + 1; j < g.length; j++) { const a = g[i], b = g[j]; if (Math.hypot(a.x - b.x, a.y - b.y) < 46) { const n = a.l.length + b.l.length; a.x = (a.x * a.l.length + b.x * b.l.length) / n; a.y = (a.y * a.l.length + b.y * b.l.length) / n; a.l.push(...b.l); g.splice(j, 1); again = true; break; } } }
    const hides = o => g.some(q => q !== o && Math.abs(q.y - o.y) < (q.l.length > 1 ? 34 : 24) && q.x > o.x && q.x - o.x < 34 + o.l[0].p.title.length * 7.5);
    this.pins.replaceChildren(...g.filter(o => o.x > -30 && o.y > -30 && o.x < w + 30 && o.y < h + 30).map(o => {
      const b = document.createElement('button'), one = o.l.length === 1 && o.l[0].p; b.className = 'mp-pin' + (one ? '' : ' many') + (o.l.some(q => q.p.id === this.now) ? ' now' : ''); b.style.left = o.x + 'px'; b.style.top = o.y + 'px';
      if (one) { b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = one.title; if (hides(o)) { b.lastChild.hidden = true; b.title = one.title; b.setAttribute('aria-label', one.title); } b.onclick = () => this.onPick(one); } else { b.textContent = o.l.length; b.setAttribute('aria-label', `${o.l.length} places close together: ${o.l.map(q => q.p.title).join(', ')}`); b.onclick = () => this.open(o); }
      return b; }));
  }
  open(o) { // zoom in on a group, or list it when the places share one spot
    const xs = o.l.map(q => q.xy[0]), ys = o.l.map(q => q.xy[1]), d = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), cap = xs.every((x, i) => x > 2240 && x < 2624 && ys[i] > 1280 && ys[i] < 1984) ? 9 : 3, s = Math.min(cap, Math.min(this.root.clientWidth, this.root.clientHeight) * .5 / Math.max(d, .01));
    if (s > this.s * 1.35 ) return this.view((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, s);
    this.list?.remove(); const l = this.list = document.createElement('div'); l.className = 'mp-list'; for (const { p } of o.l) { const b = document.createElement('button'); b.innerHTML = `<img src="/walk/t/${p.id}.webp" alt="" width="72" height="48"><span><b></b><small></small></span>`; b.querySelector('b').textContent = p.title; b.querySelector('small').textContent = p.ref; b.onclick = () => this.onPick(p); l.append(b); }
    this.root.append(l); const w = this.root.clientWidth, h = this.root.clientHeight; l.style.left = Math.max(12, Math.min(w - l.offsetWidth - 12, o.x - l.offsetWidth / 2)) + 'px'; l.style.top = Math.max(12, Math.min(h - l.offsetHeight - 12, o.y + 24)) + 'px'; l.querySelector('button').focus({ preventScroll: true });
  }
}
