// Projection of the studio and its four lighting references.
const clamp=(x,a=0,b=1)=>Math.min(Math.max(x,a),b);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=v=>v.map(x=>x/Math.hypot(...v));
function matrix(eye,at,focal,aspect) {
 const fw=norm(at.map((x,i)=>x-eye[i])),rt=norm([fw[1],-fw[0],0]);
 const up=[-rt[1]*fw[2],rt[0]*fw[2],rt[1]*fw[0]-rt[0]*fw[1]].map(x=>-x);
 const x=rt.map(k=>k*focal/18),y=up.map(k=>k*focal*aspect/18),z=fw.map(k=>k*41/39);
 return new Float32Array([x[0],y[0],z[0],fw[0],x[1],y[1],z[1],fw[1],x[2],y[2],z[2],fw[2],-dot(x,eye),-dot(y,eye),-dot(z,eye)-80/39,-dot(fw,eye)])
}
function project(m,[x,y,z]){
 const a=i=>m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12];
 return [.5+.5*a(0)/a(3),.5-.5*a(1)/a(3)]
}
const vs=`#version 300 es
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
const fs=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 world;
in vec3 color;
flat in int kind;
out vec4 outColor;
uniform mat4 pose[4];
uniform sampler2D tex0,tex1,tex2,tex3,z0,z1,z2,z3,display0,display1,display2,display3,display4;
uniform float uTime;
uniform float motion;
uniform float hoverID;
uniform float calm;
vec4 look(sampler2D pic,sampler2D zmap,mat4 ref){
 vec4 q=ref*vec4(world,1.);
 vec3 p=q.xyz/q.w*.5+.5;
 float diff=abs(texture(zmap,p.xy).x-p.z)*q.w*q.w*.975;
 float vis=(1.-smoothstep(.006,.026,diff))*step(max(abs(p.x-.5),abs(p.y-.5)),.499);
 if(motion>.003&&vis>.01){
  float nearZ=min(min(textureOffset(zmap,p.xy,ivec2(1,0)).r,textureOffset(zmap,p.xy,ivec2(-1,0)).r),min(textureOffset(zmap,p.xy,ivec2(0,-1)).r,textureOffset(zmap,p.xy,ivec2(0,1)).r));
  vis*=1.-motion*.97*smoothstep(.018,.18,(p.z-nearZ)*q.w*q.w);
 }
 return vec4(textureLod(pic,p.xy,0.).rgb,vis);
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
  if(abs(hoverID-float(kind))<.1)c+=.037;
  // The pictures on the wall are paper: no light of their own, the brass lamp above them, a little shade from the frame.
 }else if(kind>7){
  vec2 uv=color.xy;
  c=kind==8?texture(display3,uv).rgb:texture(display4,uv).rgb;
  vec2 edge=smoothstep(vec2(0.),vec2(.018,.03),uv)*smoothstep(vec2(0.),vec2(.018,.05),1.-uv);
  c=(c*.9+.025)*mix(vec3(.74,.69,.76),vec3(1.17,1.06,.92),smoothstep(-.1,1.,uv.y-.5*abs(uv.x-.5)))*(.55+.45*edge.x*edge.y);
  if(abs(hoverID-float(kind+4))<.1)c+=.05;
 }else{
  vec4 a=look(tex0,z0,pose[0]);
  c=a.rgb;
  if(a.a<.999){
   vec4 b=look(tex1,z1,pose[1]),d=look(tex2,z2,pose[2]),e=look(tex3,z3,pose[3]);
   float w=b.a+d.a+e.a;
   vec3 f=vec3(.042,.024,.057)+color*vec3(.43,.353,.422);
   vec3 other=mix(f,(b.rgb*b.a+d.rgb*d.a+e.rgb*e.a)/max(.0001,w),min(1.,w));
   c=mix(other,c,a.a);
  }
  if(kind==4){
   vec2 star=world.xz*vec2(43.,36.);vec2 ip=floor(star);
   float n=fract(sin(dot(ip,vec2(51.6,127.31)))*16742.63);
   c+=calm*smoothstep(3.94,4.96,world.z)*smoothstep(.979,1.,n)*max(0.,1.-length(fract(star)-.5)*4.)*(.4+.4*sin(n*1197.+uTime*1.66));
   c+=calm*vec3(1.,.5,.2)*exp(-2.65*distance(world.xz,vec2(-.93,3.762)))*(.04+.04*sin(uTime*.62));
  }
  if(kind==5){
   float blink=smoothstep(.013,.071,abs(fract(uTime/5.6)-.62)*5.6);
   c=mix(mix(vec3(.76,.337,.169),c,blink),c,1.-calm);
  }
  if(kind==7)c+=calm*.18*max(0.,sin(uTime*2.5+world.x*6.))*vec3(1.,.44,.11);
 }
 outColor=vec4(c,1.);
}`;
function compile(gl,vertex,fragment) {
 const program=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const sh=gl.createShader(kind); gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 return program
}
async function setupGL(scene,canv,photos,screens) {
 const gl=canv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 if(!gl||!window.DecompressionStream)throw new Error('Mode léger');
 const packed=await fetch(at(scene.geo));
 if(!packed.ok)throw new Error('Maillage absent');
 const bytes=await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const dat=new DataView(bytes),nc=dat.getUint32(0,true),ni=dat.getUint32(4,true);
 const buffer=(target,bytes)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,bytes,gl.STATIC_DRAW)};
 gl.bindVertexArray(gl.createVertexArray());
 buffer(gl.ARRAY_BUFFER,new Uint8Array(bytes,8,10*nc));buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,8+10*nc));
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
 gl.vertexAttribPointer(0,3,gl.SHORT,false,10,0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,false,10,6);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 const ref=scene.cams.map((r,i)=>matrix(...r,photos[i].naturalWidth/photos[i].naturalHeight));
 const shader=compile(gl,vs,fs),depthProgram=compile(gl,vs,'#version 300 es\nprecision highp float; void main(){}');
 const loc=k=>gl.getUniformLocation(shader,k);
 function tex(i,depth=false){
  gl.activeTexture(gl.TEXTURE0+i);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  const param=(k,x)=>gl.texParameteri(gl.TEXTURE_2D,k,x);
  param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  param(gl.TEXTURE_MAG_FILTER,depth?gl.NEAREST:gl.LINEAR);param(gl.TEXTURE_MIN_FILTER,depth?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR);
  return gl.getParameter(gl.TEXTURE_BINDING_2D)
 }
 function fill(i,image){
  gl.activeTexture(gl.TEXTURE0+i);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D)
 }
 const paint=()=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_INT,0)};
 gl.useProgram(depthProgram);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 ref.forEach((refM,i)=>{
  const w=photos[i].naturalWidth,h=photos[i].naturalHeight;
  tex(i);fill(i,photos[i]);const zt=tex(i+4,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,zt,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Profondeur non disponible');
  gl.viewport(0,0,w,h);gl.uniformMatrix4fv(gl.getUniformLocation(depthProgram,'vp'),false,refM);paint()
 });
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.useProgram(shader);gl.uniformMatrix4fv(loc('pose[0]'),false,new Float32Array(ref.flatMap(m=>Array.from(m))));
 screens.forEach((s,i)=>{tex(8+i);fill(8+i,s)});
 ['tex0','tex1','tex2','tex3','z0','z1','z2','z3','display0','display1','display2','display3','display4'].forEach((name,i)=>gl.uniform1i(loc(name),i));
 gl.clearColor(.041,.034,.063,1);
 const motion=loc('motion'),vp=loc('vp'),time=loc('uTime'),hover=loc('hoverID'),calm=loc('calm');
 return {screen:i=>fill(8+i,screens[i]),paint(m,t,active,reduce){
  gl.viewport(0,0,canv.width,canv.height);gl.uniformMatrix4fv(vp,false,m);gl.uniform1f(time,t);gl.uniform1f(motion,clamp(Math.abs(view.x)*2+Math.abs(view.z)*4+view.zoom));gl.uniform1f(hover,active);gl.uniform1f(calm,reduce?0:1);paint()
 }}
}
// For browsers without WebGL, maintain the same interactive monitors over the front render.
function flatView(data,canv,photo,screens){
 const ctx=canv.getContext('2d');
 function render(m){
  const w=canv.width,h=canv.height,ratio=photo.width/photo.height;
  ctx.drawImage(photo,0,(h-w/ratio)/2,w,w/ratio);
  for(let i=0;i<data.planes.length;i++){
   const [d,c,b,a]=data.planes[i].map(p=>project(m,p)).map(([x,y])=>[x*w,y*h]);
   const pic=screens[i];
   ctx.save();
   if(!i){
    const r=data.planes[2].map(p=>project(m,p)).map(([x,y])=>[x*w,y*h]);ctx.beginPath();ctx.rect(0,0,w,h);
    r.forEach((p,k)=>k?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.clip('evenodd')
   }
   const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
   for(let k=0;k<48;k++){
    const l=mix(a,b,k/48),r=mix(a,b,(k+1)/48),u=mix(d,c,k/48);
    ctx.save();ctx.transform(r[0]-l[0],r[1]-l[1],u[0]-l[0],u[1]-l[1],l[0],l[1]);
    ctx.drawImage(pic,k*pic.width/48,0,pic.width/48,pic.height,0,0,1.15,1);ctx.restore()
   }
   ctx.restore()
  }
 }
 return {flat:true,screen(){},paint:render}
}
