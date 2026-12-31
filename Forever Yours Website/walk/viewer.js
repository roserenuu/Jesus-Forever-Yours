// A 360 degree picture viewer in plain WebGL: drag, zoom, phone motion, soft crossfade, drifting particles.
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 s;uniform mat3 Ma,Mb;uniform float k,t,fa,fb;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 look(sampler2D T,mat3 M,float fx){
  vec3 d=normalize(M*vec3(v*s,-1.));vec2 p=vec2(fract(atan(d.x,-d.z)/6.2831853+.5),acos(clamp(d.y,-1.,1.))/3.14159265);
  vec3 c=texture2D(T,p).rgb;
  if(fx>.5&&fx<1.5){float w=smoothstep(.55,1.,c.r)*smoothstep(.15,.5,c.r-c.b);
    vec2 o=vec2(n(p*vec2(90.,60.)+vec2(0.,t*1.7))-.5,n(p*vec2(80.,70.)+vec2(9.,t*2.1))-.5)*.005*w;
    c=mix(c,texture2D(T,p+o).rgb,w)*(1.+w*.22*(n(vec2(t*3.2,p.x*24.))-.5));}
  else if(fx>1.5){float w=smoothstep(.5,.57,p.y)*(1.-smoothstep(.88,1.,p.y));float l=dot(c,vec3(.3,.6,.1));
    c+=w*smoothstep(.5,.9,l)*.5*pow(n(p*vec2(420.,260.)+vec2(t*.7,-t*.9)),5.);}
  return c;}
void main(){vec3 c=k<=0.?look(A,Ma,fa):k>=1.?look(B,Mb,fb):mix(look(A,Ma,fa),look(B,Mb,fb),k);
  float e=length(v)*.72;c*=1.-.22*e*e;gl_FragColor=vec4(c,1.);}`;
// Particles live in a box around you and wrap, so there is always something moving nearby.
const PV = `attribute vec4 q;uniform mat3 M;uniform vec2 s;uniform vec4 m;uniform float t,z,hgt;varying float o;
void main(){vec3 w=vec3(q.x,q.y,q.z)*12.;float ph=q.w*6.283;
  w.x+=m.x*t+sin(t*.35+ph)*m.w;w.y+=m.y*t+sin(t*.27+ph*2.)*m.w*.6;w.z+=m.z*t+cos(t*.31+ph)*m.w;
  w=mod(w+6.,12.)-6.;float r=length(w);vec3 c=w*M;
  gl_Position=vec4(c.x/s.x,c.y/s.y,0.,-c.z);if(c.z>-.4)gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=clamp(z*hgt/(r*600.)*(.5+q.w),1.,120.);
  o=smoothstep(.6,2.,r)*(1.-smoothstep(4.5,6.,r))*(.55+.45*sin(t*(.6+q.w*1.8)+ph));}`;
const PF = `precision mediump float;uniform vec4 c;uniform float str;varying float o;
void main(){vec2 p=gl_PointCoord*2.-1.;p.x*=str;float d=1.-smoothstep(0.,1.,length(p));gl_FragColor=vec4(c.rgb,c.a*o*d*d);}`;
// move x,y,z, wander | size | color | stretch | count
const MOTES = {
  dust:   { m: [.05, .02, .03, .5],  z: 34,  c: [1, .93, .8, .5],   n: 130 },
  pollen: { m: [.1, .04, .05, .7],   z: 44,  c: [1, .96, .7, .6],   n: 90 },
  mist:   { m: [.16, .02, .08, .5],  z: 900, c: [.9, .95, 1, .05],  n: 40 },
  sparks: { m: [.06, .5, .02, .6],   z: 40,  c: [1, .72, .32, .85], n: 110 },
  rain:   { m: [.6, -9, .3, 0],      z: 210, c: [.8, .88, 1, .3],   n: 220, str: 14 },
  stars:  { m: [0, 0, 0, .02],       z: 22,  c: [.85, .92, 1, .7],  n: 120 },
};
const FX = { fire: 1, sea: 2, river: 2 };

function matYawPitch(yaw, pitch) { // camera to world, columns, looking down -z
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy, 0, sy, -sy * sp, cp, cy * sp, -sy * cp, -sp, cy * cp];
}
function mul(a, b) { const r = []; for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; }
function matDevice(al, be, ga, sc) { // phone orientation to camera matrix
  const x = be * RAD, y = al * RAD, z = -ga * RAD;
  const Y = [Math.cos(y), 0, -Math.sin(y), 0, 1, 0, Math.sin(y), 0, Math.cos(y)];
  const X = [1, 0, 0, 0, Math.cos(x), Math.sin(x), 0, -Math.sin(x), Math.cos(x)];
  const Z = [Math.cos(z), Math.sin(z), 0, -Math.sin(z), Math.cos(z), 0, 0, 0, 1];
  const Q = [1, 0, 0, 0, 0, -1, 0, 1, 0], s = -sc * RAD, S = [Math.cos(s), Math.sin(s), 0, -Math.sin(s), Math.cos(s), 0, 0, 0, 1];
  return mul(mul(mul(mul(Y, X), Z), Q), S);
}

export class Viewer {
  constructor(canvas, onFrame, over) { // over: the layer of tap points, which can be dragged through
    this.c = canvas; this.over = over; this.onFrame = onFrame; this.yaw = this.pitch = 0; this.zoom = 1; this.vy = this.vp = 0;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.drift = 0; this.k = 1; this.run = false; this.token = 0;
    const g = this.g = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!g) throw new Error('no webgl');
    this.setup(); this.input();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); if (this.place) { const p = this.place; this.place = null; this.show(p, true); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.run) this.loop(); });
  }
  prog(v, f) {
    const g = this.g, p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); if (!g.getShaderParameter(o, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(o)); }
    g.bindAttribLocation(p, 0, v === VERT ? 'a' : 'q'); g.linkProgram(p); p.u = {};
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; p.u[n] = g.getUniformLocation(p, n); }
    return p;
  }
  setup() {
    const g = this.g; this.p = this.prog(VERT, FRAG); this.pp = this.prog(PV, PF);
    this.quad = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.quad); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    this.dots = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.dots); const a = new Float32Array(960); for (let i = 0; i < 960; i++) a[i] = Math.random() - (i % 4 === 3 ? 0 : .5); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    this.tex = [0, 1].map(() => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([8, 8, 9]));
      for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; });
    this.slot = 0; this.max = g.getParameter(g.MAX_TEXTURE_SIZE);
  }
  put(slot, img) { const g = this.g; g.bindTexture(g.TEXTURE_2D, this.tex[slot]); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img); }
  static img(src) { const i = new Image(); i.decoding = 'async'; i.src = src; return i.decode().then(() => i); }
  // Small picture first so you are inside at once, then the sharp one replaces it.
  async show(place, instant) {
    const id = ++this.token; let sharp = false;
    const small = Viewer.img(`/walk/p/${place.id}.webp`), big = this.max >= 3840 ? Viewer.img(`/walk/s/${place.id}.webp`) : null;
    const enter = img => {
      this.from = { m: this.matrix(), fx: this.fx || 0 }; const next = 1 - this.slot; this.put(next, img); this.slot = next; this.fx = FX[place.sound] || 0; this.place = place;
      this.yaw = (place.u - .5) * TAU; this.pitch = (place.tilt || 0) * RAD; this.vy = this.vp = 0; this.zoom = 1; this.base = null; this.turn = null; this.k = instant || this.still ? 1 : 0; this.t0 = performance.now(); this.touched = false;
    };
    big?.catch(() => 0);
    let img; try { img = await small; } catch { img = await big; sharp = true; }
    if (id !== this.token) return false; enter(img);
    if (big && !sharp) big.then(async b => {
      let bmp = b; try { if (id === this.token) bmp = await createImageBitmap(b); } catch {} // unpacked off the main thread, so the fade stays smooth
      while (id === this.token && this.k < 1 && this.run) await new Promise(r => setTimeout(r, 60));
      if (id === this.token && !this.lost) this.put(this.slot, bmp); bmp.close?.();
    }, () => 0);
    return true;
  }
  fov() { const a = this.c.clientWidth / Math.max(1, this.c.clientHeight); return Math.min(106, Math.max(28, (a < .8 ? 98 : a < 1.2 ? 82 : 78) * this.zoom)) * RAD; }
  matrix() {
    if (this.gyro && this.dev) { if (this.base == null) { const m = this.dev; this.base = this.yaw - Math.atan2(-m[6], m[8]); } return mul(matYawPitch(this.base, 0), this.dev); }
    return matYawPitch(this.yaw, this.pitch);
  }
  // where a point of the picture is on the screen now, or null when it is behind you
  project(x, y, m, w, h, f) { const lo = (x - .5) * TAU, la = (.5 - y) * Math.PI, d = [Math.sin(lo) * Math.cos(la), Math.sin(la), -Math.cos(lo) * Math.cos(la)];
    const c = [0, 3, 6].map(i => d[0] * m[i] + d[1] * m[i + 1] + d[2] * m[i + 2]); if (c[2] > -.12) return null; return [(c[0] / -c[2] / (f * w / h) + 1) / 2 * w, (1 - c[1] / -c[2] / f) / 2 * h]; }
  lookAt(x, y) { this.touched = true; if (this.gyro) return; let d = ((x - .5) * TAU - this.yaw) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; this.turn = { y0: this.yaw, p0: this.pitch, dy: d, dp: Math.max(-1.2, Math.min(1.2, (.5 - y) * Math.PI)) - this.pitch, t: performance.now() }; if (this.still) { this.yaw += d; this.pitch += this.turn.dp; this.turn = null; } }
  start() { if (!this.run) { this.run = true; this.last = 0; this.loop(); } }
  stop() { this.run = false; }
  loop() { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(t => { if (!this.run || document.hidden) return; this.frame(t); this.loop(); }); }
  frame(now) {
    if (this.lost) return; const g = this.g, c = this.c, dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now;
    let w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const r = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))); const W = Math.round(w * r), H = Math.round(h * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    if (this.turn) { const q = Math.min(1, (now - this.turn.t) / 900), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; this.yaw = this.turn.y0 + this.turn.dy * e; this.pitch = this.turn.p0 + this.turn.dp * e; if (q === 1) this.turn = null; }
    else if (!this.held) { this.yaw += this.vy * dt; this.pitch += this.vp * dt; const f = Math.exp(-dt * 4); this.vy *= f; this.vp *= f; if (!this.still && !this.gyro) { if (this.auto) this.yaw += .075 * dt; else if (!this.touched) this.yaw += .012 * dt; } }
    if (this.keys) { this.yaw += this.keys[0] * dt * 1.1; this.pitch += this.keys[1] * dt * .9; }
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch)); if (this.k < 1) this.k = Math.min(1, (now - this.t0) / 900);
    const m = this.matrix(), f = Math.tan(this.fov() / 2), sx = f * W / H, u = this.p.u, t = this.still ? 0 : (now / 1000) % 3600, fm = this.k < 1 && this.from ? this.from : { m, fx: 0 };
    g.viewport(0, 0, W, H); g.disable(g.BLEND); g.useProgram(this.p); g.bindBuffer(g.ARRAY_BUFFER, this.quad); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tex[1 - this.slot]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex[this.slot]);
    g.uniform1i(u.A, 1); g.uniform1i(u.B, 0); g.uniform2f(u.s, sx, f); g.uniformMatrix3fv(u.Ma, false, fm.m); g.uniformMatrix3fv(u.Mb, false, m); g.uniform1f(u.k, this.k * this.k * (3 - 2 * this.k)); g.uniform1f(u.t, t); g.uniform1f(u.fa, this.still ? 0 : fm.fx); g.uniform1f(u.fb, this.still ? 0 : this.fx || 0); g.drawArrays(g.TRIANGLES, 0, 3);
    const o = MOTES[this.place?.motes]; if (o && !this.still) {
      const q = this.pp.u; g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.useProgram(this.pp); g.bindBuffer(g.ARRAY_BUFFER, this.dots); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
      g.uniformMatrix3fv(q.M, false, m); g.uniform2f(q.s, sx, f); g.uniform4fv(q.m, o.m); g.uniform1f(q.t, t); g.uniform1f(q.z, o.z); g.uniform1f(q.hgt, H); g.uniform4f(q.c, o.c[0], o.c[1], o.c[2], o.c[3] * this.k); g.uniform1f(q.str, o.str || 1); g.drawArrays(g.POINTS, 0, o.n);
    }
    this.onFrame?.(p => this.project(p[0], p[1], m, w, h, f), Math.atan2(-m[6], m[8]), w, h);
  }
  input() {
    const c = this.c, pts = new Map(); let gap = 0;
    this.over?.addEventListener('pointerdown', d => { const x = d.clientX, y = d.clientY, o = this.over, end = () => { o.removeEventListener('pointermove', mv); o.removeEventListener('pointerup', end); o.removeEventListener('pointercancel', end); };
      const mv = e => { if (e.pointerId !== d.pointerId || Math.hypot(e.clientX - x, e.clientY - y) < 7) return; end(); grab(e); }; o.addEventListener('pointermove', mv); o.addEventListener('pointerup', end); o.addEventListener('pointercancel', end); });
    const grab = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); this.held = this.touched = true; this.turn = null; this.vy = this.vp = 0; this.lt = performance.now(); c.classList.add('drag'); }; c.addEventListener('pointerdown', grab);
    c.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoomBy(gap / d); gap = d; return; }
      const s = this.fov() / c.clientHeight, n = performance.now(), dt = Math.max(8, n - this.lt) / 1000; this.lt = n;
      if (this.gyro) { this.base = (this.base || 0) - dx * s; return; }
      this.yaw -= dx * s; this.pitch += dy * s; this.vy = this.vy * .5 - dx * s / dt * .5; this.vp = this.vp * .5 + dy * s / dt * .5; });
    const up = e => { pts.delete(e.pointerId); gap = 0; if (!pts.size) { this.held = false; c.classList.remove('drag'); if (performance.now() - this.lt > 90) this.vy = this.vp = 0; } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(Math.exp(e.deltaY * .0012)); }, { passive: false });
    this.orient = e => { if (e.alpha == null) return; this.dev = matDevice(e.alpha, e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0); };
  }
  zoomBy(f) { this.zoom = Math.max(.45, Math.min(1.25, this.zoom * f)); }
  // Returns true once the phone is really sending motion.
  async motion(on) {
    if (!on) { if (this.gyro) { const m = this.matrix(); this.yaw = Math.atan2(-m[6], m[8]); this.pitch = Math.asin(Math.max(-1, Math.min(1, -m[7]))); } this.gyro = false; removeEventListener('deviceorientation', this.orient); return false; }
    try { const D = window.DeviceOrientationEvent; if (!D) return false; if (D.requestPermission && await D.requestPermission() !== 'granted') return false; } catch { return false; }
    this.dev = null; addEventListener('deviceorientation', this.orient); for (let i = 0; i < 12 && !this.dev; i++) await new Promise(r => setTimeout(r, 80));
    if (!this.dev) { removeEventListener('deviceorientation', this.orient); return false; } this.base = null; return this.gyro = true;
  }
}
