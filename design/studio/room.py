import bpy,os,math,random,json,sys
from mathutils import Vector
from math import pi,cos,sin
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view
root=Path(__file__).resolve().parent
random.seed(615)
b=bpy
s=b.context.scene
b.ops.wm.read_factory_settings(use_empty=True);s=b.context.scene
s.render.engine='CYCLES';s.cycles.use_denoising=True;s.cycles.max_bounces=5
s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=3;s.cycles.sample_clamp_indirect=5
s.render.image_settings.file_format='PNG';s.render.resolution_percentage=100;s.render.film_transparent=False
s.world=b.data.worlds.new('Ciel');s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.095,.115,.22,1)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
mats={}
def rgb(h):
 if not isinstance(h,str):return h
 return tuple((int(h[k:k+2],16)/255.)**2.2 for k in (0,2,4))
def mat(col,met=0,rough=.38,emit=0):
 if not isinstance(col,str):return col
 name='%s-%s-%s-%s'%(col,met,rough,emit)
 if name in mats:return mats[name]
 m=b.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*rgb(col),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=met
 if emit:p.inputs['Emission Color'].default_value=(*rgb(col),1);p.inputs['Emission Strength'].default_value=emit
 mats[name]=m
 return m
def glowing(c,e=2):return mat(c,.1,.29,e)
def obj(name,mesh,xyz,material=None,parent=None):
 o=b.data.objects.new(name,mesh);s.collection.objects.link(o);o.parent=parent;o.location=xyz
 if material:o.data.materials.append(mat(material))
 return o
def geo(name,v,f):
 m=b.data.meshes.new(name);m.from_pydata(v,[],f);m.update();return m
def group(name,xyz,rot=0,p=None):
 g=obj(name,None,xyz,None,p);g.rotation_euler.z=rot;return g
def bevel(o,width,steps=4):
 if width>0:
  m=o.modifiers.new('Arrondi','BEVEL');m.width=width;m.segments=steps;m.harden_normals=True
  n=o.modifiers.new('Normales','WEIGHTED_NORMAL');n.keep_sharp=True
 return o
def box(p,xyz,size,m,r=.0,angle=0,name='Forme'):
 x,y,z=[a/2 for a in size]
 mesh=geo(name,[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(1,2,6,5),(0,4,7,3)])
 o=obj(name,mesh,xyz,m,p)
 if isinstance(angle,tuple):o.rotation_euler=angle
 else:o.rotation_euler.z=angle
 return bevel(o,r)
def cyl(p,xyz,r,h,m,axis='z',edge=.008,n=36):
 v=[(r*cos(2*pi*i/n),r*sin(2*pi*i/n),z) for z in (-h/2,h/2) for i in range(n)]
 f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[list(range(n))[::-1],list(range(n,n*2))]
 mesh=geo('Rond',v,f)
 for q in list(mesh.polygons)[:n]:q.use_smooth=True
 o=obj('Rond',mesh,xyz,m,p)
 if axis=='y':o.rotation_euler.x=pi/2
 if axis=='x':o.rotation_euler.y=pi/2
 return bevel(o,edge,3)
def orb(p,xyz,size,m):
 b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1)
 o=b.context.object;o.parent=p;o.location=xyz;o.data.materials.append(mat(m));o.scale=size if type(size)==tuple else (size,size,size)
 for q in o.data.polygons:q.use_smooth=True
 return o
def wire(p,pts,r,m):
 c=b.data.curves.new('Cable','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3
 sp=c.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for x,v in zip(sp.bezier_points,pts):x.co=v;x.handle_left_type='AUTO';x.handle_right_type='AUTO'
 return obj('Cable',c,(0,0,0),m,p)
def image(p,xyz,w,h,file,light=1):
 m=b.data.materials.new(file);m.use_nodes=True
 nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');tex=nt.nodes.new('ShaderNodeTexImage')
 tex.image=b.data.images.load(str(root/(file+'.jpg')),check_existing=True)
 nt.links.new(tex.outputs[0],bs.inputs['Base Color']);nt.links.new(tex.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=light;bs.inputs['Roughness'].default_value=.45
 mesh=geo(file,[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)])
 uv=mesh.uv_layers.new()
 for i,a in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=a
 return obj(file,mesh,xyz,m,p)
bold=b.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Black.ttf')
def txt(p,msg,xyz,width,m,depth=.003):
 d=b.data.curves.new(msg,'FONT');d.body=msg;d.align_x='CENTER';d.align_y='CENTER';d.font=bold;d.extrude=depth;d.bevel_depth=depth*.4;d.bevel_resolution=2
 o=obj(msg,d,xyz,m,p);o.rotation_euler.x=pi/2;b.context.view_layer.update();sc=width/o.dimensions.x;o.scale=(sc,sc,sc);return o
def lamp(xyz,color,w,size=1,at=None):
 d=b.data.lights.new('Studio','AREA' if at else 'POINT');d.energy=w;d.color=rgb(color)
 if at:d.shape='DISK';d.size=size
 else:d.shadow_soft_size=size
 o=obj('Studio',d,xyz)
 if at:o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
dark=mat('1c1b2c',.33,.33);black=mat('101324',.2,.25);metal=mat('a7b8bf',.7,.26);gold=mat('d68540',.45,.29)
ivory='fce7ba';red=mat('ef3926',.12,.24);sunny=glowing('ff9c38',3.6);blue=glowing('8cefff',3.6)
wood=mat('895134',.08,.36)
t=wood.node_tree;bs=t.nodes.get('Principled BSDF');tex=t.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=3.8;tex.inputs['Detail'].default_value=4.5
v=t.nodes.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=(.5,46,7)
t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Generated'],v.inputs[0]);t.links.new(v.outputs[0],tex.inputs['Vector'])
ramp=t.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*rgb('492138'),1);ramp.color_ramp.elements[1].color=(*rgb('d5814a'),1)
t.links.new(tex.outputs[0],ramp.inputs[0]);t.links.new(ramp.outputs[0],bs.inputs['Base Color'])
def desk():
 box(None,(0,.25,-.13),(15,4.96,.26),wood,.076)
 box(None,(0,0,-.53),(14.8,4.27,.69),'352634',.09)
 for x in range(-5,6,2):
  box(None,(x,-2.169,-.56),(1.96,.12,.48),wood,.05)
  box(None,(x,-2.25,-.53),(.61,.12,.062),gold,.013)
 box(None,(0,2.86,3),(19,.15,9),'254368')
 image(None,(-.29,2.68,3.34),7.21,4.23,'bay',1.21)
 for x in (-4.04,3.44):
  box(None,(x,2.62,3.25),(.28,.46,6.5),wood,.048)
  box(None,(x+(.16 if x<0 else -.16),2.42,3.25),(.03,.18,6.5),gold,.01)
 for x in [-3.35,2.55]:
  box(None,(x,2.54,3.15),(.098,.16,5.1),dark,.01)
 for z in [1.24,4.73]:box(None,(-.3,2.45,z),(7.5,.41,.16),wood,.04)
 for i in range(5):box(None,(-.3,2.39,4.61+i*.15),(7.3,.36,.05),dark,.016,(.23,0,0))
 for i in range(27):box(None,(-3.88+i*.28,2.59,.6),(.24,.26,1.18),wood,.02)
 for x in [-4.1,3.6]:
  for i in range(8):box(None,(x+(-1 if x<0 else 1)*.14*i,2.29,3.6),(.2,.36,6.2),mat('3e426a'),.089)
 for i,(x,z,a,w,h) in enumerate([(-5.06,3.51,'crimson-keep_night',1.7,1.03),(-5.18,2.02,'hang-on-kitty',1.6,.94),(4.96,3.5,'grandpa-is-fine',1.67,1.06),(5.11,2,'cyber-cv',1.64,1)]):
  box(None,(x,1.965,z),(w+.225,.15,h+.23),dark,.03);box(None,(x,1.866,z),(w+.102,.077,h+.09),ivory,.009);image(None,(x,1.818,z),w,h,a,.52)
 for x in (-3.85,3.24):box(None,(x,2.13,2.56),(.042,.048,4.5),sunny,.015)
 box(None,(-.08,-.65,.032),(4.25,2.26,.064),'1a1c37',.031)
 box(None,(-.08,-.65,.061),(4.21,2.21,.025),mat('2d2c42'),.012)
desk()
def monitor():
 p=group('MMC',(-.51,1.18,0))
 box(p,(0,0,.075),(1.42,.8,.15),dark,.07)
 box(p,(0,.12,.6),(.25,.2,1.24),metal,.045)
 box(p,(0,0,1.52),(3.55,.21,2.04),black,.088)
 box(p,(0,-.092,1.52),(3.49,.06,1.97),'27253d',.025)
 image(p,(0,-.126,1.52),3.416,1.91,'mmc',1.6)
 box(p,(0,-.112,.526),(.16,.04,.016),blue,.005)
 box(p,(0,-.02,2.57),(.38,.19,.134),dark,.06)
 cyl(p,(0,-.12,2.57),.056,.08,black,'y');orb(p,(0,-.17,2.57),.027,'495679')
 for x in [-1.55,1.55]:
  box(p,(x,-.08,.234),(.375,.43,.465),dark,.077)
  for r,y,c in [(.142,-.31,black),(.117,-.325,'534853'),(.075,-.346,black)]:cyl(p,(x,y,.25),r,.04,c,'y')
 for x in (0,.7,-.6):wire(p,[(x,.19,1.36),(x+.1,.42,.45),(x+.6,.62,.09),(x+.76,1.1,.085)],.026,black)
 k=group('clavier',(-.22,-1.13,.086),-.07)
 box(k,(0,0,.077),(2.43,.9,.156),'e7d2b5',.069)
 box(k,(0,0,.139),(2.35,.835,.076),dark,.032)
 for j in range(5):
  for i in range(14):
   if j==0 and i in range(4,10):continue
   w=.149 if (j,i)!=(0,3) else 1.1
   color='ef8950' if (j,i) in [(4,0),(2,13),(0,11)] else '76669b' if i in (0,13) or not j else 'fff3c4'
   box(k,((i-6.5)*.162+(.48 if w>1 else 0),.158*(j-2),.206), (w,.143,.108),color,.021)
 orb(None,(1.54,-1.09,.126),(.236,.389,.166),ivory)
 cyl(None,(1.54,-.936,.264),.058,.046,dark,'x')
 wire(None,[(1.54,-.75,.124),(1.64,-.41,.102),(1.39,.064,.073),(.64,1,.068)],.02,ivory)
monitor()
def retro():
 p=group('PC',(-3.91,1.02,.27),.33)
 box(p,(0,.04,-.13),(2.055,1.492,.253),'cdc09e',.035)
 for j in range(15):box(p,(-.815+.076*j,-.708,-.13),(.04,.025,.135),'635259',.005)
 box(p,(0,0,.21),(2.04,1.48,.42),'dad2ad',.065)
 box(p,(-.29,-.753,.207),(1.17,.035,.075),dark,.016)
 box(p,(.617,-.748,.21),(.22,.09,.125),'999286',.017)
 orb(p,(.856,-.741,.225),.035,glowing('b9ff67',3))
 for i in range(12):box(p,(1.022,.14+.043*i,.21),(.01,.024,.17),'5c4a46',.005)
 box(p,(0,.13,1.37),(1.69,1.2,1.57),'cfc8b7',.18)
 box(p,(0,-.46,1.409),(2.05,.795,1.886),'eadcbc',.165)
 box(p,(0,-.804,1.475),(1.84,.226,1.524),'a99580',.089)
 box(p,(0,-.863,1.475),(1.75,.22,1.4),dark,.097)
 image(p,(0,-.979,1.47),1.585,1.19,'classic',1.18)
 txt(p,'M M C',(-.672,-.87,.618),.242,'604f4d')
 for i in range(4):box(p,(.53+.094*i,-.858,.63),(.072,.048,.06),dark,.009)
 for i in range(9):box(p,(.846,-.021+i*.077,1.56),(.013,.043,.615),dark,.005)
 for j,(col,width) in enumerate([('23456f',1.36),('a94521',1.14),('366a79',1.23)]):
  q=group('Livre',(.14,0,2.426+j*.133),random.uniform(-.1,.15),p)
  box(q,(0,0,0),(width,.91,.13),col,.014);box(q,(.025,-.005,0),(width-.1,.917,.089),'f9dc98',.005)
retro()
def robot(x,y,z,sc,ang):
 p=group('Bip',(x,y,z),ang);p.scale=(sc,sc,sc)
 peach=mat('ff8052',.12,.31)
 for i in (-1,1):
  for k in [.185,.433]:box(p,(k*i,0,.129),(.115,.24,.32),peach,.035)
  box(p,(.67*i,0,.54),(.15,.25,.23),peach,.036)
 box(p,(0,0,.652),(1.22,.794,.74),peach,.116)
 for i in [-1,1]:box(p,(i*.285,-.404,.681),(.064,.025,.177),black,.012)
robot(-.119,-.075,.078,.8,-.16)
def plant(p,x,y,z,scale):
 a=group('Plante',(x,y,z),random.random(),p);a.scale=(scale,)*3
 cyl(a,(0,0,.25),.3,.5,'b14e39',edge=.033);cyl(a,(0,0,.489),.33,.105,'ed9162',edge=.033);cyl(a,(0,0,.54),.29,.034,'261625')
 for i in range(16):
  f=i*2.4;ang=.19+i*.075;length=random.uniform(.24,.51)
  leaf=orb(a,(cos(f)*length*sin(ang),sin(f)*length*sin(ang),.51+length*cos(ang)),(.084,.161,length),random.choice(['267465','3d9358','6a904e','45816b']))
  leaf.rotation_euler=(0,ang,f)
plant(None,-5.07,-.7,.023,1.41);plant(None,5.25,.43,0,1.7);plant(None,-2.48,2.04,1.32,.64)
def cans():
 p=group('TEMPORA!',(3.88,.32,.023),-.34)
 for i in (-1,1):
  for j in (-1,1):box(p,(.771*i,.45*j,.1),(.233,.243,.2),black,.046)
 box(p,(0,0,1.606),(2.07,1.344,2.956),red,.182)
 box(p,(0,-.632,1.627),(2.043,.173,2.85),'c1141b',.076)
 box(p,(0,-.72,1.628),(2,.125,2.845),red,.059)
 box(p,(0,-.787,2.687),(1.799,.047,.426),dark,.02)
 txt(p,'TEMPORA!',(0,-.821,2.69),1.574,glowing('ffdf83',2.7))
 for x in [-.61,.61]:
  for radius,y,color in [(.339,-.426,red),(.26,-.571,'29183d'),(.225,-.635,glowing('fff5cd',.75)),(.149,-.705,'f6a92c'),(.119,-.728,black)]:cyl(p,(x,y,3.08),radius,.162,color,'y',.03)
  orb(p,(x-.035,-.825,3.14),.036,glowing('ffffff'))
 box(p,(0,-.778,1.795),(1.837,.109,1.212),dark,.054)
 box(p,(0,-.842,1.8),(1.737,.048,1.127),glowing('ffdb9d',1.52),.021)
 for j in range(2):
  z=2.07-.532*j
  for i in range(6):
   x=(i-2.5)*.283
   cyl(p,(x,-.977,z),.121,.35,['e7ac35','734279','fd8750','53aaa6','ffaf4e','bd384d'][i],edge=.012)
   for dz in [-.18,.18]:cyl(p,(x,-.98,z+dz),.107,.023,metal,edge=.006)
   image(p,(x,-1.1,z),.19,.26,'can%d'%(i+j*6),.61)
  box(p,(0,-.948,z-.22),(1.77,.37,.078),dark,.023)
  box(p,(0,-1.139,z-.22),(1.69,.012,.032),sunny,.005)
 for i in range(7):
  cyl(p,(-.707+i*.163,-.818,1.004),.057,.072,black,'y')
  cyl(p,(-.707+i*.163,-.858,1.004),.044,.031,sunny if i==2 else 'e4c9c3','y')
 box(p,(.663,-.808,.855),(.402,.174,.531),dark,.057);box(p,(.663,-.909,.855),(.263,.055,.394),'ed981e',.024)
 box(p,(.663,-.943,.879),(.054,.03,.23),black,.014)
 box(p,(-.218,-.824,.559),(1.147,.175,.375),black,.085)
 box(p,(-.218,-.912,.527),(1.011,.068,.225),'46172a',.033)
 txt(p,'PUSH',(-.211,-.954,.536),.332,'fb9671')
 for i in range(9):box(p,(-1.035,-.025+i*.051,.849),(.023,.026,.622),'631829',.007)
cans()
def printer():
 p=group('Dar3D',(1.93,.525,.02),-.152)
 box(p,(0,0,.161),(1.427,1.149,.322),dark,.066)
 txt(p,'Dar3D',(-.305,-.582,.156),.483,glowing('ffabce',2))
 box(p,(.39,-.589,.175),(.304,.047,.114),blue,.018)
 for i in (-1,1):
  box(p,(i*.604,.131,1.103),(.118,.215,1.834),black,.024)
  box(p,(i*.604,.018,1.064),(.044,.023,1.525),metal,.006)
  cyl(p,(i*.5,.09,1.17),.024,1.59,metal)
 box(p,(0,.131,2.01),(1.439,.25,.192),dark,.029)
 box(p,(0,.186,2.26),(.075,.114,.5),metal,.009)
 for y in [.18,.46]:cyl(p,(.072,y,2.461),.446,.063,black,'y')
 cyl(p,(.072,.32,2.461),.398,.29,'fa6854','y');cyl(p,(.072,.134,2.461),.353,.04,'fa8c5b','y');cyl(p,(.072,.096,2.461),.159,.065,black,'y')
 wire(p,[(.465,.275,2.502),(.569,-.079,2.26),(.049,-.164,2.123),(0,-.177,1.658)],.022,'ff804a')
 box(p,(0,0,1.7),(1.321,.163,.104),metal,.015)
 box(p,(0,-.162,1.65),(.393,.32,.349),'282439',.045)
 box(p,(0,-.343,1.65),(.264,.043,.161),'ff725d',.018)
 cyl(p,(0,-.164,1.393),.065,.168,gold)
 box(p,(0,-.087,.396),(1.249,.982,.092),metal,.018)
 box(p,(0,-.087,.444),(1.257,.979,.02),glowing('fc4a80',2.4),.006)
 m=mat('ff673b',.062,.28,.28)
 box(p,(0,-.157,.515),(.878,.64,.109),m,.017)
 for x in [-.252,.252]:
  box(p,(x,-.158,.786),(.298,.499,.479),m,.016)
  cyl(p,(x,-.417,.866),.055,.04,'ad3a1d','y')
 box(p,(0,-.162,.946),(.797,.49,.126),m,.021)
 for x in [-.37,.37]:box(p,(x,-.376,1.053),(.09,.084,.106),m,.009)
 orb(p,(0,-.18,1.024),(.199,.188,.194),m);cyl(p,(0,-.172,1.239),.018,.102,gold)
printer()
def house():
 p=group('The Landlord',(-2.789,-1.141,.005),.227);p.scale=(.95,.95,.95)
 box(p,(0,0,.146),(2.612,1.704,.285),'143045',.084)
 box(p,(0,0,.256),(2.612,1.694,.038),gold,.015)
 txt(p,'THE LANDLORD',(0,-.864,.141),1.323,glowing('ffe6b6',1.22))
 box(p,(0,0,.311),(2.513,1.594,.109),ivory,.047)
 pool=mat('00ccd8',.36,.145,.44)
 box(p,(.201,-.464,.373),(1.388,.515,.048),'20739b',.019)
 box(p,(.201,-.464,.396),(1.327,.457,.023),pool,.01)
 for i in range(3):box(p,(.71+i*.061,-.456,.411),(.025,.391,.012),'82edec',.003)
 stone='ffdba1';plaster='fff3dc';m=glowing('ffaf3d',2.36)
 def wing(x,y,z,w,d,h):
  box(p,(x,y,z+h/2),(w,d,h),plaster,.025)
  box(p,(x,y,z+h),(w+.082,d+.072,.08),stone,.019)
  box(p,(x,y,z+h+.039),(w+.083,d+.077,.022),plaster,.008)
 wing(-.545,.188,.353,1.03,.832,.64);wing(.412,.314,.354,.978,.719,.536)
 wing(-.593,.237,1.024,.91,.66,.463)
 orb(p,(-.763,.254,1.487),(.246,.249,.273),'1e70ad')
 for x,y,z,h in [(-.841,-.237,.36,.45),(-.546,-.237,.36,.45),(-.252,-.237,.36,.45),(-.812,-.104,1.022,.28),(-.505,-.104,1.022,.28),(.145,-.057,.36,.354),(.43,-.057,.36,.354),(.711,-.057,.36,.354)]:
  for a,of,ma in [(.12,0,'09538b'),(.081,-.017,m)]:
   zz=z+h-.073
   box(p,(x,y+of,(z+zz)/2),(a*2,.028,zz-z),ma,.003);cyl(p,(x,y+of,zz),a,.029,ma,'y',.003,24)
  box(p,(x,y-.042,z+h*.4),(.016,.016,h*.8),'265274',.002)
 for x in [.002,.85]:cyl(p,(x,-.082,1.123),.018,.371,wood)
 for i in range(7):box(p,(.002+.141*i,.206,1.315),(.072,.733,.047),wood,.006)
 for i in range(5):
  box(p,(.954,.377-i*.146,.412+.103*i),(.251,.194,.11+.1*i),ivory,.012)
 for x,y,z in [(-1.095,-.362,.5),(1.1,-.493,.37),(-.89,-.6,.277)]:
  cyl(p,(x,y,.492),.09,.273,'c55729')
  orb(p,(x,y,.636+z*.39),(.094,.11,z*.56),'166456')
 for i in range(7):box(p,(-.43+.082*i,-.494,.422),(.008,.284,.009),'88ffff',.002)
house()
def clutter():
 p=group('Café',(2.51,-1.39,.01),-.46)
 cyl(p,(0,0,.045),.408,.082,mat('184d68',.12,.29),edge=.035)
 cyl(p,(0,0,.318),.273,.5,'ffb44f',edge=.039)
 cyl(p,(0,0,.573),.249,.018,'ffedd1');cyl(p,(0,0,.584),.217,.012,'381917')
 wire(p,[(.214,0,.44),(.43,0,.484),(.443,0,.309),(.258,0,.208)],.043,'ffa63c')
 txt(p,'</>',(0,-.278,.334),.265,dark)
 for i,matl in enumerate(['c5392b','5e53a1','f9ab45']):
  q=group('Disquette',(-4.45,-1.523,.072+i*.088),.34-i*.25)
  box(q,(0,0,0),(.809,.794,.082),matl,.031)
  box(q,(0,-.102,.046),(.64,.336,.023),'fff2c1',.006)
  box(q,(0,.262,.046),(.352,.263,.026),metal,.006)
clutter()
lamp((-2.1,1.995,3.81),'ff8248',372,3.7,(0,-1,1.25))
lamp((-.31,-3.39,5.66),'ffd3b4',181,4.5,(0,0,.6))
lamp((4.55,-2.34,4.566),'7868ff',162,3.6,(1,0,.8))
lamp((-4.72,-1.93,3.11),'6592ff',158,3.7,(-3,0,.43))
lamp((0,1.711,1.73),'3974ff',53,.77)
lamp((-1.1,.41,1.6),'3885ff',29,.72)
lamp((3.578,-1,1.88),'ff762b',15,.73)
lamp((2.04,.24,1.253),'ff4072',8,.36)
lamp((-3.71,.245,2.89),'ffa02a',26,.67)
lamp((-2.49,-1.564,.629),'00bbff',1.1,.27)
cam=b.data.cameras.new('Caméra');s.camera=obj('Caméra',cam,(0,-11,4))
views={
'room':((0,-10.5,4.18),(0,.12,1.51),35,1.89),
'villa':((-2.12,-5.1,3.12),(-2.8,-1.095,.809),47,1.36),
'arcade':((1.33,-4.82,2.563),(3.71,.087,1.735),43,1.15),
'atelier':((3.12,-4.761,2.53),(2.041,.211,1.35),48,1.27),
'pc':((-5.389,-3.881,2.819),(-3.923,.421,1.90),48,1.31),
'bip':((.91,-2.494,1.56),(-.115,-.23,.56),47,1.39)}
focus={'villa':(-2.755,-1.16,.875),'arcade':(3.58,-.436,1.74),'atelier':(1.93,.218,1.209),'pc':(-3.599,.105,1.89),'bip':(-.1,-.37,.54)}
def render(view='room',width=900,samples=5):
 loc,target,lens,ratio=views[view];s.camera.location=loc;v=Vector(target)-Vector(loc)
 s.camera.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
 s.render.resolution_x=width;s.render.resolution_y=round(width/ratio)
 cam.lens=lens;cam.dof.use_dof=view!='room';cam.dof.focus_distance=v.length;cam.dof.aperture_fstop=.53 if view!='room' else 1.65
 s.cycles.samples=samples
 b.context.view_layer.update()
 if view=='room':
  for n,pt in focus.items():
   t=world_to_camera_view(s,s.camera,Vector(pt));print(n,round(t.x*100,1),round(100-t.y*100,1))
 s.render.filepath=str(root/(view+'.png'));b.ops.render.render(write_still=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['room:980:5']
for a in args:
 name,w,samp=a.split(':');render(name,int(w),int(samp))
