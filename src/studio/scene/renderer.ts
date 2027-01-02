// Draws the desk. Four renders made in Blender are projected on its mesh, each from the camera that took it: turning
// around the desk shows the real light of the scene. They are taken at night, with the lamps; what the window alone gives
// was rendered apart, and is added in the colour of the hour. The screens, the pictures on the wall and the view are live.
import type { Pose, Quad } from '../types';
import { area } from '../core/dom';
import { clamp, matrix, project, type Point } from '../core/math';
import { daylight, moment } from './daylight';
import { SKY, eyeOf } from './sky';

export type Glow = [number, number, number, number];
export interface Driver {
  /** Without a graphics card: the front render, with the same live screens. */
  flat: boolean;
  /** Takes what a screen has just drawn. */
  screen(i: number): void;
  /** `turn`: how far the camera is from the first view. `lit`: the screen or the picture under the pointer and how much it
   *  is lit, then the same for the one it has just left. */
  paint(m: Float32Array, seconds: number, lit: Glow, calm: boolean, turn: number): void;
}
export interface Scene { desk: string; cams: Pose[]; planes: Quad[] }

const VERTEX = `#version 300 es
layout(location=0) in vec3 xyz;
layout(location=1) in vec4 info;
uniform mat4 vp;
out vec3 world;
out vec3 color;
flat out int kind;
void main(){
 world=xyz/2500.;
 color=info.rgb/255.;
 kind=int(info.w+.01);
 gl_Position=vp*vec4(world,1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 world;
in vec3 color;
flat in int kind;
out vec4 outColor;
uniform mat4 pose[4];
uniform sampler2D tex0,tex1,tex2,tex3,z0,z1,z2,z3,display0,display1,display2,display3,display4,inlet;
uniform vec3 entering;
uniform float uTime;
uniform float motion;
uniform vec4 hovers;
float glow(float id){return (abs(hovers.x-id)<.1?hovers.y:0.)+(abs(hovers.z-id)<.1?hovers.w:0.);}
uniform float calm;
${SKY}
vec3 lit(vec3 c,vec3 l){c=pow(c,vec3(2.2))*night.w;return pow(1.-(1.-c)*exp(-l*entering*1.6),vec3(1./2.2));}
vec4 look(sampler2D pic,sampler2D zmap,mat4 ref,vec2 corner){
 vec4 q=ref*vec4(world,1.);
 vec3 p=q.xyz/q.w*.5+.5;
 float diff=abs(texture(zmap,p.xy).x-p.z)*q.w*q.w*.975;
 float vis=(1.-smoothstep(.006,.026,diff))*step(max(abs(p.x-.5),abs(p.y-.5)),.499);
 if(motion>.003&&vis>.01){
  float nearZ=min(min(textureOffset(zmap,p.xy,ivec2(1,0)).r,textureOffset(zmap,p.xy,ivec2(-1,0)).r),min(textureOffset(zmap,p.xy,ivec2(0,-1)).r,textureOffset(zmap,p.xy,ivec2(0,1)).r));
  vis*=1.-motion*.97*smoothstep(.018,.18,(p.z-nearZ)*q.w*q.w);
 }
 return vec4(lit(textureLod(pic,p.xy,0.).rgb,pow(textureLod(inlet,corner+p.xy*.5,0.).rgb,vec3(2.2))),vis);
}
void main(){
 vec3 c;
 if(kind>0&&kind<4){
  vec2 uv=color.xy;
  if(kind==1)c=texture(display0,uv).rgb;
  else if(kind==2)c=texture(display1,uv).rgb;
  else c=texture(display2,uv).rgb;
  c=c*.953+vec3(.016,.023,.046);
  c+=.023*smoothstep(.2,.81,uv.y-uv.x*.55);
  c+=.016*pow(1.-uv.y,9.);
  c+=.037*glow(float(kind));
  // The pictures on the wall are paper: no light of their own, the brass lamp above them, a little shade from the frame.
 }else if(kind>7){
  vec2 uv=color.xy;
  c=kind==8?texture(display3,uv).rgb:texture(display4,uv).rgb;
  vec2 edge=smoothstep(vec2(0.),vec2(.018,.03),uv)*smoothstep(vec2(0.),vec2(.018,.05),1.-uv);
  c=(c*.9+.025)*mix(vec3(.74,.69,.76),vec3(1.17,1.06,.92),smoothstep(-.1,1.,uv.y-.5*abs(uv.x-.5)))*(.55+.45*edge.x*edge.y);
  c+=.05*glow(float(kind+4));
 }else if(kind==4)c=outside(world,uTime*calm);
 else{
  vec4 a=look(tex0,z0,pose[0],vec2(0.,.5));
  c=a.rgb;
  if(a.a<.999){
   vec4 b=look(tex1,z1,pose[1],vec2(.5)),d=look(tex2,z2,pose[2],vec2(0.)),e=look(tex3,z3,pose[3],vec2(.5,0.));
   float w=b.a+d.a+e.a;
   vec3 f=lit(vec3(.042,.024,.057)+color*vec3(.43,.353,.422),color*.06);
   vec3 other=mix(f,(b.rgb*b.a+d.rgb*d.a+e.rgb*e.a)/max(.0001,w),min(1.,w));
   c=mix(other,c,a.a);
  }
  if(kind==5){
   float blink=smoothstep(.013,.071,abs(fract(uTime/5.6)-.62)*5.6);
   c=mix(mix(vec3(.76,.337,.169),c,blink),c,1.-calm);
  }
  if(kind==7)c+=calm*.18*max(0.,sin(uTime*2.5+world.x*6.))*vec3(1.,.44,.11);
 }
 if(kind!=4)c+=glare(world)*(kind>0&&kind<4?.3:1.);
 outColor=vec4(c,1.);
}`;

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [kind, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const sh = gl.createShader(kind)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
    gl.attachShader(program, sh);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'program');
  return program;
}

/** The graphics card, or nothing. Without one the processor would draw the desk by hand, seconds for each picture, and the
 *  page would freeze: the front render is shown instead. The robots that read the page for the search engines are in that case. */
export const card = (canvas: HTMLCanvasElement) => (window.DecompressionStream
  ? canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true })
  : null);

/** The mesh: two counts, then 10 bytes a vertex (place in 1/2500, colour or place in the screen, kind), then the triangles. */
export async function solid(scene: Scene, gl: WebGL2RenderingContext, renders: HTMLImageElement[], inlet: HTMLImageElement, screens: HTMLCanvasElement[]): Promise<Driver> {
  const { canvas } = gl;
  const packed = await fetch(scene.desk);
  if (!packed.ok || !packed.body) throw new Error('Maillage absent');
  const bytes = await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const head = new DataView(bytes), vertices = head.getUint32(0, true), indices = head.getUint32(4, true);
  const buffer = (target: number, data: Uint8Array<ArrayBuffer>) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, data, gl.STATIC_DRAW); };
  gl.bindVertexArray(gl.createVertexArray());
  buffer(gl.ARRAY_BUFFER, new Uint8Array(bytes, 8, 10 * vertices));
  buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bytes, 8 + 10 * vertices));
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, 10, 0);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 10, 6);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const poses = scene.cams.map((pose, i) => matrix(pose, renders[i].naturalWidth / renders[i].naturalHeight));
  const shader = compile(gl, VERTEX, FRAGMENT), depth = compile(gl, VERTEX, '#version 300 es\nprecision highp float; void main(){}');
  const at = (name: string) => gl.getUniformLocation(shader, name);
  function texture(i: number, sharp = false) {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, made);
    const set = (k: number, v: number) => gl.texParameteri(gl.TEXTURE_2D, k, v);
    set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    set(gl.TEXTURE_MAG_FILTER, sharp ? gl.NEAREST : gl.LINEAR);
    set(gl.TEXTURE_MIN_FILTER, sharp ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
    return made;
  }
  function fill(i: number, image: TexImageSource) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  const draw = () => { gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, indices, gl.UNSIGNED_INT, 0); };

  // What each camera of Blender could see: its depth, drawn once.
  gl.useProgram(depth);
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  poses.forEach((pose, i) => {
    const w = renders[i].naturalWidth, h = renders[i].naturalHeight;
    texture(i);
    fill(i, renders[i]);
    const zmap = texture(i + 4, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, zmap, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Profondeur non disponible');
    gl.viewport(0, 0, w, h);
    gl.uniformMatrix4fv(gl.getUniformLocation(depth, 'vp'), false, pose);
    draw();
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  gl.useProgram(shader);
  gl.uniformMatrix4fv(at('pose[0]'), false, new Float32Array(poses.flatMap((m) => [...m])));
  screens.forEach((s, i) => { texture(8 + i); fill(8 + i, s); });
  texture(13); fill(13, inlet);
  ['tex0', 'tex1', 'tex2', 'tex3', 'z0', 'z1', 'z2', 'z3', 'display0', 'display1', 'display2', 'display3', 'display4', 'inlet'].forEach((name, i) => gl.uniform1i(at(name), i));
  gl.clearColor(0.041, 0.034, 0.063, 1);
  const motion = at('motion'), vp = at('vp'), time = at('uTime'), hover = at('hovers'), life = at('calm'), stand = at('eye');
  const hues = at('hue[0]'), sun = at('sun'), dark = at('night'), entering = at('entering');
  let seen = -1;
  /** The light of the hour, looked at again every ten seconds. */
  function hour(seconds: number) {
    const now = Math.floor(seconds / 10);
    if (now === seen) return;
    seen = now;
    const light = daylight(moment());
    gl.uniform3fv(hues, light.hues);
    gl.uniform4f(sun, ...light.sun);
    gl.uniform4f(dark, ...light.night);
    gl.uniform3f(entering, ...light.room);
    area.style.setProperty('--day', light.day.toFixed(2));
  }
  return {
    flat: false,
    screen: (i) => fill(8 + i, screens[i]),
    paint(m, seconds, lit, calm, turn) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniformMatrix4fv(vp, false, m);
      hour(seconds);
      gl.uniform1f(time, seconds);
      gl.uniform3f(stand, ...eyeOf(m));
      gl.uniform1f(motion, clamp(turn));
      gl.uniform4f(hover, ...lit);
      gl.uniform1f(life, calm ? 0 : 1);
      draw();
    },
  };
}

/** For computers without a graphics card: the same live screens over the front render. */
export function flat(scene: Scene, canvas: HTMLCanvasElement, front: HTMLImageElement, screens: HTMLCanvasElement[]): Driver {
  const c = canvas.getContext('2d')!;
  return {
    flat: true,
    screen() {},
    paint(m) {
      const w = canvas.width, h = canvas.height, ratio = front.width / front.height;
      const corners = (i: number) => scene.planes[i].map((p) => project(m, p)).map(([x, y]) => [x * w, y * h] as Point);
      c.drawImage(front, 0, (h - w / ratio) / 2, w, w / ratio);
      scene.planes.forEach((_, i) => {
        const [low, lowEnd, highEnd, high] = corners(i), pic = screens[i];
        c.save();
        // The MacBook hides a corner of the left monitor.
        if (!i) {
          c.beginPath();
          c.rect(0, 0, w, h);
          corners(2).forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p)));
          c.closePath();
          c.clip('evenodd');
        }
        const mix = (a: Point, b: Point, k: number) => a.map((x, j) => x * (1 - k) + b[j] * k) as Point;
        for (let k = 0; k < 48; k++) {
          const l = mix(high, highEnd, k / 48), r = mix(high, highEnd, (k + 1) / 48), u = mix(low, lowEnd, k / 48);
          c.save();
          c.transform(r[0] - l[0], r[1] - l[1], u[0] - l[0], u[1] - l[1], l[0], l[1]);
          c.drawImage(pic, (k * pic.width) / 48, 0, pic.width / 48, pic.height, 0, 0, 1.15, 1);
          c.restore();
        }
        c.restore();
      });
    },
  };
}
