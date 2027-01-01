// The world transitions of the Media tab, in WebGL. This module is loaded only when the page has a moment to spare
// (or when the first transition is asked for), never with reduced motion. Each effect is one fragment shader that
// mixes two textures: the frame of the world that leaves (uA) and the frame of the world that arrives (uB).
// Every effect shows exactly uA at p = 0 and exactly uB at p = 1, so the canvas can take over from the <video> of the
// first world and hand over to the <video> of the next one without a visible step.
import type { Fx } from './worlds';

type GlFx = Exclude<Fx, 'fade'>;

const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';

const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D uA, uB;
uniform vec2 uRes, uSA, uSB, uO;
uniform float uP, uT;
float asp() { return uRes.x / uRes.y; }
vec3 TA(vec2 p) { return texture2D(uA, (p - .5) * uSA + .5).rgb; }
vec3 TB(vec2 p) { return texture2D(uB, (p - .5) * uSB + .5).rgb; }
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1., 0.)), f.x), mix(h12(i + vec2(0., 1.)), h12(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float ease(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
`;

// Graphite: graphite glass rods slide in along diagonal lanes with the next world refracted inside, then widen
// until they fuse into one pane, which clears.
const GLASS = `
const float L = .14;
void lane(float j, vec2 q, inout float bd, inout vec2 bn) {
  float h = h11(j * 7.13 + 1.7);
  float dl = h * .3;
  float e1 = ease((uP - dl) / .5);
  float e2 = ease((uP - .3 - dl * .3) / .6);
  float dir = h11(j * 3.71 + .3) > .5 ? 1. : -1.;
  float cx = dir * mix(-1.3, 0., e1) + (h - .5) * .3 * (1. - e2);
  float hl = mix(.1 + .25 * h, 2.4, e2);
  float r = L * mix(.3, .66, e2);
  float x = q.x - cx;
  vec2 dv = vec2(sign(x) * max(abs(x) - hl, 0.), q.y - (j + .5) * L);
  float d = length(dv) - r;
  if (d < bd) { bd = d; bn = dv / r; }
}
vec3 fx() {
  float a = asp();
  vec2 c = (v - .5) * vec2(a, 1.);
  float cs = cos(-.5236), sn = sin(-.5236);
  vec2 q = vec2(cs * c.x - sn * c.y, sn * c.x + cs * c.y);
  float j = floor(q.y / L);
  float bd = 1e3; vec2 bn = vec2(0.);
  lane(j - 1., q, bd, bn); lane(j, q, bd, bn); lane(j + 1., q, bd, bn);
  float fade = 1. - ease((uP - .7) / .3);
  float px = 1.5 / uRes.y;
  float m = smoothstep(px, -px, bd);
  float z = sqrt(max(1. - dot(bn, bn), 0.));
  vec2 o = -bn * (1. - z) * .07 * fade;
  o = vec2(cs * o.x + sn * o.y, -sn * o.x + cs * o.y) / vec2(a, 1.);
  vec3 b = vec3(TB(v + o * .85).r, TB(v + o).g, TB(v + o * 1.15).b);
  b *= mix(1., mix(.62, 1.05, z), fade);
  float rim = pow(1. - z, 3.);
  float light = .55 + .45 * sin(q.x * 2.4 - uT * 1.6 + j * 1.7);
  float spec = smoothstep(.4, .75, bn.y) * smoothstep(.98, .78, bn.y);
  b += vec3(.86, .9, 1.) * (rim * .55 + spec * .55 * light) * fade;
  vec3 A = TA(v) * (1. - .3 * ease(uP));
  float sh = (1. - smoothstep(0., .045, bd)) * step(0., bd);
  A *= 1. - .5 * sh * fade;
  return mix(A, b, m);
}`;

// Shinjuku Neon: rain starts to land on the glass (each drop shows the world upside down, like a real drop), then
// water runs down from the top, rivulets racing ahead with a bead at their tip, and washes the image: behind its
// front, the next world, wobbling under the film of water.
const RAIN = `
float front(float x) {
  float n = vn(vec2(x * 7., .5)) * .6 + vn(vec2(x * 26., 3.5)) * .4;
  return uP * 1.65 - .35 + (n - .5) * .3 * (1. - uP);
}
vec3 fx() {
  float a = asp();
  float x = v.x * a, top = 1. - v.y;
  float sd = top - front(x);
  const float CW = .055;
  float ci = floor(x / CW);
  for (int k = -1; k <= 1; k++) {
    float c = ci + float(k);
    float hh = h11(c * 3.17 + 1.3);
    float xc = (c + .3 + .4 * h11(c * 5.1 + 2.)) * CW;
    float r = CW * (.1 + .12 * h11(c * 7.3 + .4));
    float L = front(xc) + (.08 + .55 * hh * hh) * 4. * uP * (1. - uP) * step(.35, hh);
    float dx = abs(x - xc);
    float stem = top < L ? dx - r : 1e3;
    float bead = length(vec2(dx, top - L)) - r * 1.45;
    sd = min(sd, min(stem, bead));
  }
  float fade = 1. - ease((uP - .72) / .28);
  float wet = smoothstep(.002, -.002, sd);
  float st = vn(vec2(x * 60., top * 3. - uT * 2.2));
  vec2 o = vec2(sin(top * 70. + x * 30. + uT * 5.) * .002 + (st - .5) * .008, (st - .5) * .004) * fade;
  float lip = smoothstep(.03, 0., -sd) * wet;
  o.y += lip * .02 * fade;
  vec3 b = TB(v + o);
  b += b * smoothstep(.55, .9, st) * .35 * fade + vec3(.8, .9, 1.) * pow(lip, 4.) * .8 * fade;
  vec2 g = vec2(x, top) * 19.;
  vec2 id = floor(g), f = fract(g) - .5;
  vec2 dp = (vec2(h12(id + 3.1), h12(id + 7.7)) - .5) * .45;
  float rad = .1 + .16 * h12(id + 1.3);
  float on = step(h12(id) * .55 + .02, uP) * step(.35, h12(id + 9.2));
  vec2 k = f - dp;
  float dd = length(k);
  float drop = smoothstep(rad, rad * .75, dd) * on;
  vec2 dof = -k / 19. * 6. * drop;
  vec3 A = TA(v + vec2(dof.x / a, -dof.y));
  A *= 1. - .35 * smoothstep(rad * .55, rad, dd) * drop;
  A += vec3(.9, .95, 1.) * smoothstep(rad * .35, 0., length(k + vec2(.35, .4) * rad)) * drop * .6;
  return mix(A, b, wet);
}`;

// Matrix: the world breaks into cells, each cell becomes a glyph of its own colour, then columns of rain fall and
// rebuild the next world glyph by glyph.
const CODE = `
uniform sampler2D uG;
uniform vec2 uGrid, uCell;
uniform float uN;
uniform vec3 uTint;
vec3 fx() {
  vec2 px = vec2(v.x * uRes.x, (1. - v.y) * uRes.y);
  vec2 cid = floor(px / uCell), cf = fract(px / uCell);
  float yy = (cid.y + .5) * uCell.y / uRes.y;
  float dl = h11(cid.x * 1.37 + 3.1) * .42;
  float sp = 1. + h11(cid.x * 7.13 + .7) * .7;
  float head = (uP - dl) / .58 * 2.15 * sp - .25;
  float s = head - yy;
  vec2 cu = (cid + .5) * uCell / uRes; cu.y = 1. - cu.y;
  vec3 ac = TA(cu), bc = TB(cu);
  float rate = 3. + 9. * h12(cid + 5.3) + 14. * smoothstep(.2, 0., abs(s));
  float gi = mod(floor(h12(cid) * uN + uT * rate), uN);
  vec2 gp = vec2(mod(gi, uGrid.x), floor(gi / uGrid.x));
  float gm = texture2D(uG, (gp + cf) / uGrid).r;
  vec3 col;
  if (s < 0.) {
    float pre = smoothstep(-.2, 0., s);
    vec3 m = mix(TA(v), ac, smoothstep(0., .5, pre));
    vec3 gl = ac * gm * 1.7 + uTint * gm * .25;
    col = mix(m, gl, smoothstep(.35, 1., pre));
  } else {
    float k = clamp(s / .45, 0., 1.);
    col = mix(uTint * 1.25, bc * 1.9 + uTint * .1, k) * gm;
    col += vec3(.8, 1., .85) * gm * smoothstep(.04, 0., s) * 1.5;
    col = mix(col, TB(v), smoothstep(.45, .78, s));
  }
  return col;
}`;

// The portal (a click on the image or a thumbnail): a ring of light opens where you clicked, the next world shows
// through it, magnified as behind a lens, then the camera dives in while the current world rushes past.
const PORTAL = `
vec3 fx() {
  float a = asp();
  vec2 d = (v - uO) * vec2(a, 1.);
  float r = length(d);
  float maxR = length(vec2(max(uO.x, 1. - uO.x) * a, max(uO.y, 1. - uO.y)));
  float open = ease(uP / .28);
  float dive = pow(ease((uP - .3) / .7), 2.);
  float ang = atan(d.y, d.x + 1e-5);
  float wob = (fbm(vec2(cos(ang), sin(ang)) * 1.6 + vec2(uT * .6, uT * .4)) - .5) * .05 * open * (1. - dive);
  float R = .12 * open * (1. + .05 * sin(uT * 7.)) + dive * maxR * 1.3 + wob;
  float e = r - R;
  vec2 dir = v - uO;
  float z = 1. + 2.2 * dive;
  vec3 A = vec3(0.);
  for (int i = 0; i < 7; i++) {
    float fi = float(i) / 6.;
    A += TA(uO + dir / (z * (1. + fi * (.12 * dive + .012 * open))));
  }
  A /= 7.;
  A *= 1. - .55 * dive * smoothstep(0., 1., r);
  float sB = mix(.5, 1., ease(uP));
  float rr = r / max(R, 1e-4);
  vec2 bv = uO + dir * sB * (1. - .25 * (1. - min(rr * rr, 1.)) * (1. - dive));
  vec3 B = TB(bv) * (1. + .35 * (1. - dive));
  float m = smoothstep(.005, -.005, e);
  vec3 col = mix(A, B, m);
  float halo = .4 * exp(-abs(e) * 16.);
  vec3 ring = vec3(exp(-abs(e - .006) * 110.), exp(-abs(e) * 110.), exp(-abs(e + .006) * 110.)) + halo;
  float sp = pow(vn(vec2(ang * 9. + uT * 5., r * 24. - uT * 9.)), 5.) * exp(-abs(e) * 30.) * 4.;
  vec3 tint = mix(vec3(.7, .85, 1.), TB(uO), .45);
  col += (ring * 1.4 + sp) * tint * open * (1. - ease((uP - .8) / .2));
  return col;
}`;

// Liurnia: the world burns away from the bottom up like a page, a gold then ember line along the front, golden
// sparks rising, and the next world behind the burn.
const EMBERS = `
vec3 fx() {
  float a = asp();
  vec2 c = vec2(v.x * a, v.y);
  float n = fbm(c * 2.4 + vec2(0., -uT * .05));
  float field = n * .62 + v.y * .38;
  float th = -.14 + 1.26 * uP;
  float e = field - th;
  float fade = 1. - ease((uP - .8) / .2);
  float heat = smoothstep(.12, 0., e) * step(0., e);
  vec2 hz = (vec2(vn(c * 28. + vec2(0., uT * 3.)), vn(c * 28. - vec2(0., uT * 3.) + 5.)) - .5) * .01 * heat;
  vec3 A = TA(v + hz);
  A = mix(A, A * vec3(.42, .24, .12) * .35, smoothstep(.07, 0., e));
  vec3 col = mix(A, TB(v), smoothstep(.002, -.002, e));
  float core = exp(-abs(e) * 260.);
  float glow = exp(-abs(e - .008) * 45.);
  col += (vec3(1., .82, .45) * core * 1.6 + vec3(1., .45, .1) * glow * .45) * fade;
  float sparks = 0.;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float s = 16. + fi * 10.;
    vec2 g = c * s - vec2(0., uT * (1.4 + fi * .9) * s * .1);
    vec2 id = floor(g), f = fract(g) - .5;
    float hh = h12(id + fi * 13.);
    vec2 o = (vec2(hh, h12(id + 4.2 + fi)) - .5) * .6;
    o.x += sin(uT * 2.3 + hh * 6.28) * .15;
    float sz = .05 + .07 * h12(id + 2.7);
    float dd = length(f - o);
    sparks += (smoothstep(sz, 0., dd) + .35 * smoothstep(sz * 3., 0., dd)) * step(.6, h12(id + 8.1 + fi)) * (.6 + .4 * sin(uT * 9. + hh * 40.));
  }
  sparks *= smoothstep(.3, 0., abs(e + .06)) * ease(uP / .15);
  col += vec3(1., .7, .28) * sparks * 1.8 * fade;
  return col;
}`;
const SRC: Record<GlFx, string> = { glass: GLASS, rain: RAIN, code: CODE, portal: PORTAL, embers: EMBERS };
/** How long each effect lasts, in ms. */
export const DURATION: Record<GlFx, number> = { glass: 1700, rain: 2000, code: 2500, portal: 1600, embers: 2000 };

// The code of the Matrix wallpaper (Rain.metal): half-width katakana, drawn mirrored, then digits and a few symbols.
const KANA = Array.from({ length: 0xff9d - 0xff66 + 1 }, (_, i) => String.fromCharCode(0xff66 + i));
const PLAIN = '0123456789Z:."=*+-<>¦|'.split('');
const GLYPH_FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP",monospace';
const GREEN: [number, number, number] = [0.35, 1, 0.45];

/** A frame to draw from: a playing video, or the world's poster while its video is not ready. */
export interface Frame { el: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement; w: number; h: number }
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

const coarse = () => matchMedia('(pointer: coarse)').matches || innerWidth < 760;

export class Renderer {
  gl: WebGLRenderingContext | null;
  private progs: Partial<Record<GlFx, Prog>> = {};
  private tex: WebGLTexture[] = [];
  private quad: WebGLBuffer | null = null;
  private atlasH = 0;
  private atlasW = 0;
  private glyphs = 0;
  private readonly t0 = performance.now();

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    this.gl = gl;
    if (!gl) return;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; });
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    for (let k = 0; k < 3; k++) {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.tex.push(t);
    }
  }

  get ok() { return !!this.gl && !this.gl.isContextLost(); }

  private program(name: GlFx): Prog {
    const cached = this.progs[name];
    if (cached) return cached;
    const gl = this.gl!;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, `${HEAD}${SRC[name]}\nvoid main(){gl_FragColor=vec4(fx(),1.);}`));
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u: Prog['u'] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let k = 0; k < n; k++) { const info = gl.getActiveUniform(p, k); if (info) u[info.name] = gl.getUniformLocation(p, info.name); }
    return (this.progs[name] = { p, u });
  }

  /** Compiles the effects ahead of time, one per idle slot, so that no transition starts with a stutter. */
  warm(names: GlFx[]) {
    const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 200));
    const next = () => {
      const n = names.shift();
      if (!n || !this.ok) return;
      try { this.program(n); } catch (e) { console.warn(e); }
      idle(next);
    };
    idle(next);
  }

  /** The canvas resolution: lower on phones, and capped in pixels. Returns the scale from CSS pixels. */
  private size() {
    const r = this.canvas.getBoundingClientRect();
    const phone = coarse();
    let k = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5) * (phone ? 0.6 : 1);
    const cap = phone ? 1.1e6 : 2.6e6;
    if (r.width * r.height * k * k > cap) k = Math.sqrt(cap / (r.width * r.height));
    const w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    return { w, h, k };
  }

  /** Draws the glyph sheet at the very cell size the effect uses, so every glyph lands pixel for pixel. */
  private atlas(cellH: number) {
    if (this.atlasH === cellH) return;
    const gl = this.gl!;
    const cw = Math.max(6, Math.round(cellH * 0.72)), cols = 10, rows = 8;
    const glyphs: [string, boolean][] = [...KANA.map((g): [string, boolean] => [g, true]), ...PLAIN.map((g): [string, boolean] => [g, false])];
    const cv = document.createElement('canvas');
    cv.width = cw * cols; cv.height = cellH * rows;
    const x = cv.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, cv.width, cv.height);
    x.font = `${Math.round(cellH * 0.78)}px ${GLYPH_FONT}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    x.shadowColor = 'rgba(255,255,255,.9)';
    x.shadowBlur = cellH * 0.22;
    glyphs.forEach(([g, mirrored], i) => {
      x.save();
      x.translate(((i % cols) + 0.5) * cw, (Math.floor(i / cols) + 0.5) * cellH);
      if (mirrored) x.scale(-1, 1);
      x.fillText(g, 0, 0);
      x.restore();
    });
    gl.bindTexture(gl.TEXTURE_2D, this.tex[2]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, cv);
    this.atlasH = cellH; this.atlasW = cw; this.glyphs = glyphs.length;
  }

  /**
   * Plays one transition. `a` and `b` give the current frame of each world (asked again on every animation frame,
   * since both videos keep playing). `origin` is where the portal opens, in fractions of the stage from its top left.
   * `onFirst` runs once the first frame is on the canvas, the moment to show it. Resolves false if WebGL gave up
   * (context lost, or a video it may not read), so the caller can fall back to a cross-fade.
   */
  run(fx: GlFx, a: () => Frame | null, b: () => Frame | null, { origin, ms, onFirst, onDraw }: { origin: [number, number]; ms: number; onFirst: () => void; onDraw?: () => void }): Promise<boolean> {
    const gl = this.gl;
    if (!gl || !this.ok) return Promise.resolve(false);
    let prog: Prog;
    try { prog = this.program(fx); } catch (e) { console.warn(e); return Promise.resolve(false); }
    const { u } = prog;
    const { w, h, k } = this.size();
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[0]); gl.uniform1i(u.uA, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[1]); gl.uniform1i(u.uB, 1);
    if (fx === 'code') {
      gl.activeTexture(gl.TEXTURE2);
      this.atlas(Math.max(9, Math.round(15 * k)));
      gl.bindTexture(gl.TEXTURE_2D, this.tex[2]);
      gl.uniform1i(u.uG, 2);
      gl.uniform2f(u.uGrid, 10, 8);
      gl.uniform2f(u.uCell, this.atlasW, this.atlasH);
      gl.uniform1f(u.uN, this.glyphs);
      gl.uniform3f(u.uTint, ...GREEN);
    }
    gl.uniform2f(u.uRes, w, h);
    gl.uniform2f(u.uO, origin[0], 1 - origin[1]);
    // object-fit: cover, in the shader: the part of the frame the canvas shows.
    const cover = (f: Frame) => { const ca = w / h, ta = f.w / f.h; return ca > ta ? [1, ta / ca] : [ca / ta, 1]; };
    const last = [NaN, NaN];
    const feed = (slot: 0 | 1, get: () => Frame | null) => {
      const f = get();
      if (!f) return;
      const stamp = f.el instanceof HTMLVideoElement ? f.el.currentTime : -1;
      if (stamp === last[slot]) return;
      last[slot] = stamp;
      gl.activeTexture(slot ? gl.TEXTURE1 : gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f.el);
      const c = cover(f);
      gl.uniform2f(slot ? u.uSB : u.uSA, c[0], c[1]);
    };
    return new Promise((done) => {
      const t0 = performance.now();
      let shown = false;
      const frame = (now: number) => {
        if (!this.ok) { done(false); return; }
        const p = Math.min(1, (now - t0) / ms);
        try { feed(0, a); feed(1, b); } catch (e) { console.warn(e); this.gl = null; done(false); return; }
        gl.uniform1f(u.uP, p);
        gl.uniform1f(u.uT, (now - this.t0) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!shown) { shown = true; onFirst(); }
        onDraw?.();
        if (p < 1) requestAnimationFrame(frame);
        else requestAnimationFrame(() => done(true));
      };
      requestAnimationFrame(frame);
    });
  }
}
