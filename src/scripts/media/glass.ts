// The lock screen's clock, in liquid glass: the digits are drawn once a minute into a mask, the mask is blurred into a
// height field, and a WebGL shader looks at the wallpaper's video through it: the image bends at the rims, splits a
// little into colours, catches the light on the edges that face it, and casts a soft shadow behind. The canvas covers
// only the clock and is transparent around the digits, over the <video> that fills the screen. Loaded with the lock
// screen only; without WebGL the page keeps its plain text clock.

const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D uV, uM, uH;
uniform vec2 uCanvas, uView, uCover, uStep;
uniform vec4 uRect;
uniform float uIn;
vec3 wall(vec2 p) { return texture2D(uV, (p - .5) * uCover + .5).rgb; }
float H(vec2 p) { return texture2D(uH, p).r; }
void main() {
  vec2 mv = vec2(v.x, 1. - v.y);
  vec2 css = uRect.xy + mv * uRect.zw;
  vec2 vu = vec2(css.x / uView.x, 1. - css.y / uView.y);
  float m = texture2D(uM, mv).a;
  float h = H(mv);
  // slope of the glass, pointing into the thick part (y up)
  vec2 s = vec2(H(mv + vec2(uStep.x, 0.)) - H(mv - vec2(uStep.x, 0.)), H(mv - vec2(0., uStep.y)) - H(mv + vec2(0., uStep.y)));
  float slope = length(s);
  vec2 dir = slope > 1e-4 ? s / slope : vec2(0.);
  float rim = smoothstep(.03, .2, slope) * (1. - smoothstep(.6, 1., h));
  // the wallpaper seen through the glass: pulled toward the thick part (it magnifies), a touch frosted, split at the rims
  vec2 k = s * .045 * uIn;
  vec2 f = vec2(.0028, .0045) * uIn;
  vec3 c = vec3(0.);
  c += vec3(wall(vu + k * 1.1 + f).r, wall(vu + k + f).g, wall(vu + k * .9 + f).b);
  c += vec3(wall(vu + k * 1.1 - f).r, wall(vu + k - f).g, wall(vu + k * .9 - f).b);
  c += vec3(wall(vu + k * 1.1 + f.yx * vec2(1., -1.)).r, wall(vu + k + f.yx * vec2(1., -1.)).g, wall(vu + k * .9 + f.yx * vec2(1., -1.)).b);
  c += vec3(wall(vu + k * 1.1 - f.yx * vec2(1., -1.)).r, wall(vu + k - f.yx * vec2(1., -1.)).g, wall(vu + k * .9 - f.yx * vec2(1., -1.)).b);
  c *= .25;
  float l = dot(c, vec3(.299, .587, .114));
  c = mix(vec3(l), c, 1.15);
  c = mix(c, vec3(1.), .4) + .035;
  // light from the top left on the rims that face it, a darker lip on the others
  float lit = max(dot(-dir, normalize(vec2(-.55, .83))), 0.);
  c += vec3(1.) * (pow(lit, 3.) * rim * .75 + rim * .06);
  c *= 1. - .16 * rim * max(dot(-dir, normalize(vec2(.4, -.9))), 0.);
  // a soft shadow behind the digits, a little lower, so they read on any wallpaper
  float sh = H(mv - vec2(0., uStep.y * 6.)) * (1. - m) * .32;
  float a = m * uIn;
  gl_FragColor = vec4(c * a, a + sh * uIn * (1. - a));
}`;

export interface GlassClock {
  /** Looks at this video, drawing on each of its new frames. */
  start: (video: HTMLVideoElement) => void;
  /** During a world transition: draws once through the transition's canvas (it fills the screen); null hands back to the video. */
  through: (canvas: HTMLCanvasElement | null, video?: HTMLVideoElement) => void;
  stop: () => void; resize: () => void; set: (text: string) => void; intro: (ms: number) => void; readonly ok: boolean;
}

/** Box blur of an 8-bit plane, `r` px, in place (3 passes give a near Gaussian). */
function blur(src: Uint8ClampedArray, w: number, h: number, r: number) {
  const tmp = new Float32Array(w * h);
  const a = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = src[i];
  const d = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / d;
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / d;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
  }
  const out = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = a[i];
  return out;
}

export function glassClock(canvas: HTMLCanvasElement, font: string): GlassClock {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  const none: GlassClock = { start: () => {}, through: () => {}, stop: () => {}, resize: () => {}, set: () => {}, intro: () => {}, ok: false };
  if (!gl) return none;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  } catch (e) { console.warn(e); return none; }
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = { V: U('uV'), M: U('uM'), H: U('uH'), canvas: U('uCanvas'), view: U('uView'), cover: U('uCover'), step: U('uStep'), rect: U('uRect'), in: U('uIn') };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const tex = () => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const tV = tex(), tM = tex(), tH = tex();
  const mask = document.createElement('canvas');
  const half = document.createElement('canvas');
  let text = '';
  let video: HTMLVideoElement | null = null;
  let raf = 0, vfc = 0, running = false;
  let outside = false;  // a transition is drawing the screen, and feeds the glass itself
  let k = 1;            // canvas pixels per CSS pixel
  let intro = 1, introFrom = 0, introMs = 0;

  const drawMask = () => {
    const w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    mask.width = w; mask.height = h;
    const x = mask.getContext('2d')!;
    x.clearRect(0, 0, w, h);
    const size = h / 1.12;
    x.font = `700 ${size}px ${font}`;
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff';
    const box = x.measureText('0');
    const cap = box.actualBoundingBoxAscent || size * 0.72;
    x.fillText(text, w / 2, (h + cap) / 2);
    // The height field: the same digits at half size, blurred, so the rims slope smoothly.
    const hw = Math.max(2, Math.round(w / 2)), hh = Math.max(2, Math.round(h / 2));
    half.width = hw; half.height = hh;
    const y = half.getContext('2d', { willReadFrequently: true })!;
    y.clearRect(0, 0, hw, hh);
    y.drawImage(mask, 0, 0, hw, hh);
    const px = y.getImageData(0, 0, hw, hh).data;
    const alpha = new Uint8ClampedArray(hw * hh);
    for (let i = 0; i < hw * hh; i++) alpha[i] = px[i * 4 + 3];
    const field = blur(alpha, hw, hh, Math.max(2, Math.round(size * 0.022 / 2)));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, tM);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    gl.bindTexture(gl.TEXTURE_2D, tH);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, hw, hh, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, field);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.useProgram(prog);
    gl.uniform2f(u.step, 1.5 / hw, 1.5 / hh);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const phone = matchMedia('(pointer: coarse)').matches;
    k = Math.min(devicePixelRatio || 1, phone ? 2 : 2);
    const cap = phone ? 1.2e6 : 2.4e6;
    if (r.width * r.height * k * k > cap) k = Math.sqrt(cap / (r.width * r.height));
    canvas.width = Math.max(2, Math.round(r.width * k));
    canvas.height = Math.max(2, Math.round(r.height * k));
    drawMask();
  };

  const draw = (now: number, through?: HTMLCanvasElement) => {
    if (!video || gl.isContextLost()) return;
    const r = canvas.getBoundingClientRect();
    if (introMs) intro = Math.min(1, (now - introFrom) / introMs);
    const e = intro * intro * (3 - 2 * intro);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const src: HTMLVideoElement | HTMLCanvasElement | null = through ?? (video.readyState >= 2 && video.videoWidth ? video : null);
    if (src) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tV);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); } catch (err) { console.warn(err); stop(); return; }
      if (through) gl.uniform2f(u.cover, 1, 1);
      else {
        const ca = innerWidth / innerHeight, ta = video.videoWidth / video.videoHeight;
        gl.uniform2f(u.cover, ca > ta ? 1 : ca / ta, ca > ta ? ta / ca : 1);
      }
    }
    gl.uniform1i(u.V, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tM); gl.uniform1i(u.M, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tH); gl.uniform1i(u.H, 2);
    gl.uniform2f(u.canvas, canvas.width, canvas.height);
    gl.uniform2f(u.view, innerWidth, innerHeight);
    gl.uniform4f(u.rect, r.left, r.top, r.width, r.height);
    gl.uniform1f(u.in, e);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // A frame for every new video frame (and every animation frame while the glass condenses).
  const loop = () => {
    if (!running || !video) return;
    const v = video as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number };
    const animating = intro < 1 || outside;
    if (v.requestVideoFrameCallback && !animating) vfc = v.requestVideoFrameCallback(() => { if (!outside) draw(performance.now()); loop(); });
    else raf = requestAnimationFrame((t) => { if (!outside) draw(t); loop(); });
  };

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    const v = video as (HTMLVideoElement & { cancelVideoFrameCallback?: (id: number) => void }) | null;
    if (v?.cancelVideoFrameCallback && vfc) v.cancelVideoFrameCallback(vfc);
    video = null;
  }

  return {
    ok: true,
    start(v) { stop(); video = v; outside = false; running = true; resize(); draw(performance.now()); loop(); },
    through(c, v) {
      if (!running) return;
      if (c) { outside = true; draw(performance.now(), c); return; }
      outside = false;
      if (v && v !== video) { const keep = intro, from = introFrom, ms = introMs; stop(); video = v; running = true; intro = keep; introFrom = from; introMs = ms; loop(); }
    },
    stop,
    resize,
    set(t) { if (t === text) return; text = t; drawMask(); if (video) draw(performance.now()); },
    /** Fades the glass in over `ms`; 0 shows it at once, a negative value hides it until the next call. */
    intro(ms) {
      if (ms < 0) { intro = 0; introMs = 0; return; }
      if (ms === 0) { intro = 1; introMs = 0; return; }
      intro = 0; introFrom = performance.now(); introMs = ms;
      if (running) { cancelAnimationFrame(raf); loop(); }
    },
  };
}
