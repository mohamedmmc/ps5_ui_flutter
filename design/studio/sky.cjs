// The view from the window, apart from the desk: draws src/studio/scene/sky.ts in a page of its own.
//
//     node design/studio/sky.cjs     then open http://127.0.0.1:8140/
//
// « / » shows it at ten hours of the day, to judge the colours at a glance. « /?save » writes night.jpg, the night that
// m3.py hangs behind the window for the page without WebGL, and stops.
const http = require('http'), fs = require('fs'), path = require('path');
const { build } = require('rolldown');
const scene = path.resolve(__dirname, '../../src/studio/scene'), entry = '\0sky';
const code = async () => (await build({
  input: entry, write: false, output: { format: 'iife', name: 'S' },
  plugins: [{ name: 'sky', resolveId: (id) => (id === entry ? id : null), load: (id) => (id === entry ? `export * from '${scene}/sky.ts'; export * from '${scene}/daylight.ts';` : null) }],
})).output[0].code;

function page() {
  const eye = [0, -13.98, 3.91], box = document.body, save = location.search === '?save';
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true }), program = gl.createProgram();
  const add = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); };
  add(gl.VERTEX_SHADER, '#version 300 es\nuniform vec4 part;out vec3 w;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);w=vec3(mix(part.x,part.y,p.x),2.499,mix(part.z,part.w,p.y));gl_Position=vec4(p*2.-1.,0.,1.);}');
  add(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;in vec3 w;out vec4 o;${S.SKY}void main(){o=vec4(outside(w,60.),1.);}`);
  gl.linkProgram(program);
  gl.useProgram(program);
  const at = (n) => gl.getUniformLocation(program, n);
  function draw(date, part, W, H) {
    canvas.width = W; canvas.height = H;
    gl.viewport(0, 0, W, H);
    const l = S.daylight(date);
    gl.uniform4f(at('part'), ...part);
    gl.uniform3f(at('eye'), ...eye);
    gl.uniform3fv(at('hue[0]'), l.hues);
    gl.uniform4f(at('sun'), ...l.sun);
    gl.uniform4f(at('night'), ...l.night);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const day = (h) => new Date(Date.UTC(2027, 0, 1) + (h - 1) * 36e5);
  if (save) {
    draw(day(23), [-4.79, 4.79, 1.481, 6.641], 1900, 1023);
    canvas.toBlob((b) => fetch('/night.jpg', { method: 'POST', body: b }).then(() => (box.textContent = 'night.jpg')), 'image/jpeg', 0.96);
  } else for (const h of [6.4, 7, 7.7, 8.5, 12, 16, 16.9, 17.4, 17.9, 23]) {
    draw(day(h), [-4.79, 4.79, 4, 5.9], 770, 153);
    const o = document.createElement('canvas'), c = o.getContext('2d');
    o.width = 770; o.height = 153;
    c.drawImage(canvas, 0, 0);
    c.fillStyle = '#fff'; c.font = '16px sans-serif'; c.fillText(h + ' h', 10, 22);
    box.append(o);
  }
}
http.createServer(async (q, r) => {
  if (q.method === 'POST') {
    const parts = [];
    q.on('data', (d) => parts.push(d)).on('end', () => { fs.writeFileSync(path.join(__dirname, 'night.jpg'), Buffer.concat(parts)); r.end(); console.log('night.jpg'); setTimeout(() => process.exit(), 200); });
  } else r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`<!doctype html><body style="margin:0;background:#111;color:#fff;display:flex;flex-wrap:wrap;gap:6px"><script>${await code()};(${page})()</script>`);
}).listen(8140, '127.0.0.1', () => console.log('http://127.0.0.1:8140/'));
