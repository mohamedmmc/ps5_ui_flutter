// What one sees through the window of the desk: the gulf of Tunis, drawn live and truly far away. The window slides over
// it when the camera moves, as a real one does. Its colours come from daylight.ts.
export const SKY = `
uniform vec3 eye;
uniform vec3 hue[14];
uniform vec4 sun;
uniform vec4 night;
const float FAR=16.5,SEA=.3;
const vec2 MOON=vec2(1.95,.98);
// A point of the window, as a place outside. The horizon follows the eye, a little less than a real one: the sun stays in
// the window when one looks from above. near: 0 for the sky, more for what is closer.
vec2 away(vec3 w,float near){vec3 d=w-eye;return d.xz/max(d.y,.1)*FAR+vec2(eye.x*near,(eye.z-3.91)*(.42+near));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
// Light adds up like light: it never goes past white.
vec3 shine(vec3 c,vec3 l){return 1.-(1.-min(c,1.))*(1.-clamp(l,0.,1.));}
vec3 air(float h){
 return mix(mix(mix(mix(hue[0],hue[1],smoothstep(0.,.34,h)),hue[2],smoothstep(.22,.82,h)),hue[3],smoothstep(.6,1.45,h)),hue[4],smoothstep(1.2,2.5,h));}
vec3 sunlight(vec2 p){
 float r=length((p-sun.xy)*vec2(.72,1.)),m=length(p-MOON);
 return sun.z*(hue[5]*.42*exp(-r*1.25)+hue[6]*.62*exp(-r*3.1)+vec3(1.,.9,.7)*.85*exp(-r*r*17.))
  +night.z*vec3(.66,.76,1.)*(.34*exp(-m*5.)+.14*exp(-m*1.5));}
vec3 heaven(vec2 p,float t){
 float h=p.y-SEA,r=length(p-sun.xy);vec3 c=air(max(h,0.));
 // Thin clouds seen from below: they tighten towards the horizon, and take the light on the side of the sun.
 float k=1./(max(h,0.)+.42);
 vec2 u=vec2(p.x*k*.62+t*.0035,k*2.15),v=u*vec2(1.,1.9)+fbm(u*1.3)*.9;
 float n=fbm(v),side=fbm(v+vec2(-.05*sign(p.x-sun.x),.13));
 float cloud=smoothstep(.4,.7,n)*smoothstep(.04,.34,h);
 c=mix(c,mix(hue[7],hue[8],clamp(clamp((n-side)*3.4+.5,0.,1.)*.72+exp(-r*.72)*.5-.12,0.,1.)),cloud*(.86-.26*night.z));
 vec2 g=p*13.,id=floor(g);float q=hash(id+7.);vec2 o=fract(g)-vec2(hash(id+3.),hash(id+11.))*.7-.15;
 c+=night.y*smoothstep(.84,1.,q)*exp(-80.*dot(o,o))*smoothstep(.2,.9,h)*(1.-cloud)*(.65+.35*sin(t*1.3+q*900.))*vec3(.9,.93,1.);
 c=shine(c,sunlight(p));
 c=mix(c,vec3(1.,.97,.87),sun.z*smoothstep(.18,.13,r));
 float m=length(p-MOON);
 c=shine(c,vec3(.97,.97,.93)*(.88+.12*noise(p*21.))*night.z*night.z*smoothstep(.12,.09,m));
 return c;}
float ridge(float x,float seed){return .5*noise(vec2(x*.9,seed))+.28*noise(vec2(x*2.3,seed+4.))+.1*noise(vec2(x*5.6,seed+9.))+.04*noise(vec2(x*13.,seed));}
float horns(float x){return .3*exp(-abs(x-2.4)*3.4)+.42*exp(-abs(x-3.2)*3.1)+.3*exp(-pow((x-2.85)*.98,2.))+.14*exp(-pow((x-4.5)*.8,2.));}
vec3 outside(vec3 w,float t){
 vec2 p=away(w,0.),a=away(w,.035);
 vec3 glow=hue[6]*sun.w,haze=shine(air(.1),glow*.26*exp(-abs(p.x-sun.x)*.7)),c=heaven(p,t);
 // Far hills, then the Boukornine and its two horns over the gulf.
 float top=SEA+.05+.3*ridge(a.x+3.,2.)*smoothstep(-1.4,2.2,a.x)+.34*ridge(a.x,5.)*smoothstep(-1.1,-4.,a.x);
 c=mix(c,mix(hue[9],haze,.52-.3*smoothstep(0.,.4,a.y-SEA)),smoothstep(.012,-.012,a.y-top));
 a=away(w,.075);
 top=SEA-.02+horns(a.x)*(.9+.16*noise(vec2(a.x*9.,1.)))+.05*noise(vec2(a.x*4.,3.))*smoothstep(1.,2.2,a.x)-.06*smoothstep(1.9,1.,a.x);
 float slope=(noise(a*vec2(7.,4.)+a.y*3.)-.5)*.16;
 c=mix(c,mix(haze,hue[10]*(1.+slope),.58+.36*smoothstep(-.02,.42,a.y-SEA)),smoothstep(.012,-.012,a.y-top));
 // The sea gives the sky back; the sun, or the moon, draws a path on it.
 if(p.y<SEA){
  float d=SEA-p.y,z=1./(d+.045);
  vec3 sea=mix(air(d*2.2),hue[11],.45+.4*smoothstep(0.,.35,d));
  float wave=noise(vec2(p.x*z*1.1,z*7.+t*.35))*.6+noise(vec2(p.x*z*2.7+t*.2,z*17.-t*.5))*.4,lit=smoothstep(.42,.8,wave)*.95+.16;
  sea+=(wave-.5)*.24*vec3(.95,.85,.95);
  sea=shine(sea,glow*lit*exp(-pow((p.x-sun.x)/(.13+d*.55),2.))+vec3(.66,.76,1.)*.6*night.z*lit*exp(-pow((p.x-MOON.x)/(.11+d*.5),2.)));
  c=mix(haze*.94,sea,smoothstep(0.,.03,d)*.7+.3);
 }
 // Two sails crossing the gulf.
 for(int i=0;i<2;i++){
  float fi=float(i);a=away(w,.05+.02*fi);
  float x=(a.x-(fi<.5?.62:-2.55)-.16*sin(t*(.011+.004*fi)+fi))*(fi<.5?1.:-1.),y=a.y-SEA+.045+.03*fi,z=.105+.03*fi;
  float sail=smoothstep(.01,-.006,max(max(x-.3*(z-y),-x-.05*(z-y)/z),max(y-z,.012-y))),hull=smoothstep(.009,-.005,max(abs(x-.012)-.045,abs(y)-.009));
  c=mix(mix(c,hue[13],sail*.85),hue[10]*.7,hull*.9);
 }
 // The lights of the coast, out of focus: the eye is on the desk.
 a=away(w,.11);
 for(int i=0;i<2;i++){
  float fi=float(i);vec2 g=vec2(a.x*(7.-2.2*fi)+fi*3.7,(a.y-SEA+.03+fi*.13)*(7.-2.2*fi)),id=vec2(floor(g.x),0.);
  float q=hash(id+fi*17.+2.),side=smoothstep(.5,2.6,abs(a.x-.1));
  if(abs(g.y)<1.2&&q>.34-.2*side){
   vec2 o=vec2(fract(g.x)-.5-(q-.6)*.5,g.y-(hash(id+5.)-.5)*.6);float r=.11+.13*hash(id+9.);
   float disc=smoothstep(r+.05,r-.03,length(o))*(.72+.28*smoothstep(r*.3,r,length(o)));
   c=shine(c,mix(vec3(1.,.66,.33),vec3(1.,.87,.68),hash(id+21.))*disc*side*night.x*.72*(.86+.14*sin(t*(.7+q)+q*50.)));
  }
 }
 // The town in front: white houses with flat roofs, a dome here and there, and cypresses.
 a=away(w,.2);
 float town=-9.,tree=-9.,tone=0.;
 for(int i=0;i<2;i++){
  float fi=float(i),x=a.x*(3.1-fi*.9)+fi*.37+.5,cell=floor(x),q=hash(vec2(cell,4.+fi)),u=fract(x)-.5;
  float base=SEA-.46-.05*fi+.5*smoothstep(1.9,4.7,abs(a.x+.1)),dome=q>.74?.12*sqrt(max(0.,1.-u*u*22.)):0.,house=base+.26*hash(vec2(cell,6.+fi))+dome;
  if(house>town){town=house;tone=.62*hash(vec2(cell,9.+fi))+.38*smoothstep(.1,.5,u);}
  if(q<.2)tree=max(tree,base+.1+.34*sqrt(max(0.,1.-pow((u-.12)/.1,2.))));
 }
 float day=1.-night.x;
 c=mix(c,mix(hue[10]*.55,vec3(.13,.25,.21),day),smoothstep(.03,-.03,a.y-tree));
 c=mix(c,hue[12]*(1.-vec3(.34,.26,.17)*tone*(.35+.65*day))+.1*haze*night.x*smoothstep(-.4,.1,a.y-town),smoothstep(.018,-.018,a.y-town));
 if(a.y<town-.06){
  vec2 g=a*vec2(8.,7.),id=floor(g);float q=hash(id+31.);vec2 o=fract(g)-.5-vec2(hash(id+3.)-.5,hash(id+8.)-.5)*.5;
  float on=step(.7,q)*smoothstep(.2+.08*q,.06,length(o));
  c=mix(c,vec3(.16,.42,.68),on*day*.8);
  c+=on*vec3(1.,.67,.34)*night.x*.85*(.9+.1*sin(t*.6+q*70.));
 }
 // The glass: darker at the frame, and a very faint reflection of the room.
 vec2 b=vec2(4.79-abs(w.x),min(6.45-w.z,w.z-1.47));
 c*=(.72+.28*smoothstep(0.,.42,b.x)*smoothstep(0.,.5,b.y))*(.86+.14*smoothstep(.04,.2,abs(abs(w.x)-3.64)));
 vec2 v=w.xz+(w.xz-eye.xz)*-.42;float s=fract((v.x*.34+v.y*.5)*.55);
 return c+smoothstep(.0,.5,s)*smoothstep(1.,.62,s)*.022*vec3(1.,.82,.75);}
// The glare of the sun over what stands in front of it.
vec3 glare(vec3 w){vec2 p=away(w,0.);float r=length((p-sun.xy)*vec2(.72,1.));
 return hue[6]*sun.z*(.2*exp(-r*2.9)+.07*exp(-r*.95))+night.z*vec3(.04,.045,.06)*exp(-length(p-MOON)*2.3);}
`;

/** Where the camera stands, from its matrix: the one point that has no place in the picture. */
export function eyeOf(m: Float32Array): [number, number, number] {
  const row = (i: number) => [m[i], m[i + 4], m[i + 8], m[i + 12]], [a, b, c] = [row(0), row(1), row(3)];
  const det = (i: number, j: number, k: number) => a[i] * (b[j] * c[k] - b[k] * c[j]) - a[j] * (b[i] * c[k] - b[k] * c[i]) + a[k] * (b[i] * c[j] - b[j] * c[i]);
  const all = det(0, 1, 2);
  return [-det(3, 1, 2) / all, -det(0, 3, 2) / all, -det(0, 1, 3) / all];
}
