from pathlib import Path
base=Path(__file__).resolve().parent
src=(base/'room.py').read_text()
def chunk(a,z):return src[src.index(a):src.index(z,src.index(a))]
exec(src[:src.index('def desk():')].replace("str(root/(file+'.jpg'))","str(root/(file+'.jpg') if (root/(file+'.jpg')).exists() else root.parent/'studio'/(file+'.jpg'))").replace('segments=24,ring_count=12','segments=18,ring_count=10').replace('width,steps=4','width,steps=3'))
src=src.replace('1.574,glowing','.883,glowing').replace('1.323,glowing','.681,glowing').replace('.332,\'fb9671\'','.189,\'fb9671\'')
exec(chunk('def robot','robot(-.119')+chunk('def plant','plant(None')+chunk('def cans():','\ncans()').replace("(3.88,.32,.023),-.34)","(3.13,-.27,.023),-.17);p.scale=(.565,)*3")+chr(10)+chunk('def house():','\nhouse()').replace('(-2.789,-1.141,.005),.227);p.scale=(.95,.95,.95)','(-4.757,-.183,.005),.34);p.scale=(.442,)*3'))
coal=mat('20202c',.62,.31);titan=mat('767480',.7,.36);graph=mat('42434b',.52,.29);brick=mat('b83030',.31,.4);signal=glowing('68ffd6',2)
def beam(p,a,b,w,h,m,bev=.02):
 v=Vector(b)-Vector(a);o=box(p,(Vector(a)+Vector(b))/2,(w,h,v.length),m,bev)
 o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def framed_print(x,name,file,slot):
 """A framed picture standing on its ledge: the frame holds the mat, the mat holds the picture, each set back from the other."""
 w,h=1.36,1.02;W,H=w+.25,h+.25
 p=group(name,(x,2.322,2.757),.05 if x<0 else -.05);p.rotation_euler.x=-.085
 q=group(name+' cadre',(0,0,H/2),0,p)
 oak=mat('3a211c',.05,.42);inner=mat('c08a4c',.75,.3)
 box(q,(0,.012,0),(W-.04,.03,H-.04),mat('efe7da',0,.93),0)
 for side in (-1,1):
  box(q,(side*(W/2-.028),-.012,0),(.056,.088,H),oak,.01);box(q,(0,-.012,side*(H/2-.028)),(W,.088,.056),oak,.01)
  box(q,(side*(w/2+.006),-.006,0),(.012,.014,h+.024),inner,.003);box(q,(0,-.006,side*(h/2+.006)),(w+.024,.014,.012),inner,.003)
 o=image(q,(0,-.009,0),w,h,file,.42);o.name='display'+str(slot)
 # A small brass lamp above each picture.
 box(q,(0,-.03,H/2+.07),(.05,.05,.12),inner,.012);wire(q,[(0,-.03,H/2+.12),(0,-.12,H/2+.17),(0,-.23,H/2+.13)],.014,inner)
 cyl(q,(0,-.245,H/2+.115),.036,.62,inner,'x',edge=.01);box(q,(0,-.245,H/2+.082),(.56,.03,.012),glowing('ffd9a3',5),.004)
 lamp((x,1.92,4.14),'ffc88e',11,.3,(x,2.36,3.35))
def outdoors(file):
 """The view from the window, for the page without WebGL: it shines by itself and no lamp of the room falls on it. With
 WebGL, the page draws its own sky in its place (src/studio/scene/sky.ts)."""
 o=image(None,(0,2.499,4.061),9.58,5.16,file);o.name='sky';t=o.data.materials[0].node_tree
 e=t.nodes.new('ShaderNodeEmission');t.links.new(next(n for n in t.nodes if n.type=='TEX_IMAGE').outputs[0],e.inputs[0])
 t.links.new(e.outputs[0],next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
def environment():
 box(None,(0,.065,-.14),(18,5.9,.28),wood,.071)
 box(None,(0,.08,-1.675),(16,.26,3.2),'272540',.018)
 for x in [-6.6,-4.5,4.5,6.6]:
  box(None,(x,0,-1.52),(2.1,4.71,2.89),'46333d',.061)
  for j in range(4):
   box(None,(x,-2.357,-.621-j*.799),(2.07,.133,.763),wood,.045)
   box(None,(x,-2.457,-.53-j*.799),(.64,.152,.072),coal,.021)
 for i in range(55):
  box(None,(-7.7+i*.28,2.732,3.5),(.266,.35,8.2),'26213e' if 14<=i<=41 else wood,.038)
 box(None,(0,2.916,3.25),(21,.22,11),'182039')
 # Opening to the bay
 outdoors('night')
 for x in (-4.91,4.91):
  box(None,(x,2.53,3.14),(.255,.54,6.6),dark,.043)
  box(None,(x*.97,2.258,3.36),(.044,.045,6.12),sunny,.012)
 for x in (-3.64,3.64):box(None,(x,2.408,3.95),(.082,.153,5.32),coal,.016)
 for z in [1.38,6.56]:box(None,(0,2.292,z),(9.86,.61,.176),wood,.036)
 for x in (-4.5,4.49):
  for i in range(3):
   box(None,(x+i*.12-.12,2.191,4.67),(.203,.44,6.6),'453551',.1)
 for x in (-5.84,5.84):
  box(None,(x*1.018,2.33,2.712),(1.76,.47,.082),wood,.02)
  box(None,(x*1.018,2.125,2.656),(1.62,.03,.03),sunny,.009)
 framed_print(-5.945,'Elden Ring Nightreign','frame-night',3)
 framed_print(5.945,'Hang On, Kitty!','frame-kitty',4)
 box(None,(0,-.844,.033),(4.141,2.53,.066),mat('122036',.19,.62),.031)
 box(None,(0,-.844,.065),(4.095,2.482,.024),mat('1e2238',.07,.67),.011)
 # glow strip at the back of the desk
 box(None,(0,2.113,.039),(11,.04,.068),glowing('ff6036',2.13),.016)
environment()
def screen(p,xyz,w,h,slot):
 o=image(p,xyz,w,h,('glass-landlord','glass1','glass-veille')[slot],1.03)
 o.name='display'+str(slot)
def monitors():
 p=group('Double support',(0,.769,.001))
 for sign in (-1,1):
  beam(p,(0,.278,.104),(1.314*sign,-.469,.046),.191,.116,coal,.022)
  beam(p,(0,.314,.084),(.59*sign,.81,.053),.144,.126,coal,.03)
 box(p,(0,.531,1.078),(.401,.349,2.22),coal,.069)
 box(p,(0,.057,.588),(.11,.057,.311),brick,.028);box(p,(0,.023,.59),(.072,.03,.25),black,.015)
 box(p,(0,.55,2.33),(4.617,.199,.207),dark,.051)
 for sign in (-1,1):
  k=group('Écran',(2.018*sign,1.032,2.905),-.091*sign);k.scale=(1.05,)*3
  box(k,(0,0,0),(3.841,.152,2.24),graph,.044)
  box(k,(0,-.056,.019),(3.837,.073,2.171),black,.035)
  # A true border all around: the picture stops well before the edge, and sits a hair below it.
  for side in (-1,1):box(k,(side*1.873,-.094,.04),(.07,.018,2.13),black,.006)
  box(k,(0,-.094,1.083),(3.81,.018,.046),black,.006)
  box(k,(0,-.092,-1.063),(3.8,.042,.109),coal,.011)
  screen(k,(0,-.0945,.034),3.666,2.062,0 if sign<0 else 1)
  for j in range(4):orb(k,(1.482+.077*j,-.114,-1.066),.009,'8b8991')
  orb(k,(1.812,-.119,-1.066),.012,signal)
  wire(p,[(sign*1.682,.431,2.117),(sign*.279,.568,2.11),(sign*.22,.568,.17),(sign*.357,1.57,.048)],.026,black)
 # Red cushioned headphones, earcups rotate around the headband
 q=group('Casque',(0,-.015,.052),-.06,p)
 for radius,dep,ma in [(.534,.043,black),(.49,.026,brick)]:
  wire(q,[(radius*cos(a*pi/16),.033,.414+radius*sin(a*pi/16)) for a in range(17)],dep,ma)
 for sign in (-1,1):
  z=group('Oreillette',(sign*.45,-.063,.332),sign*.44,q)
  z.rotation_euler.y=sign*.23
  for x,r,d,c in [(0,.229,.122,graph),(-.086,.231,.11,red),(-.168,.233,.083,brick),(.086,.184,.088,black),(.13,.104,.021,brick),(.15,.081,.02,coal)]:
   cyl(z,(sign*x,0,0),r,d,c,'x',edge=.022)
  box(q,(sign*.528,0,.503),(.061,.143,.21),metal,.02)
monitors()
def mac():
 p=group('MacBook Pro M3',(-2.62,-1.2,.051),.25)
 box(p,(0,0,.033),(2.217,1.492,.088),titan,.044)
 box(p,(0,0,.069),(2.215,1.491,.039),graph,.019)
 box(p,(0,-.746,.065),(.454,.026,.023),dark,.011)
 box(p,(0,.254,.095),(1.933,.812,.037),black,.016)
 box(p,(0,-.446,.089),(.938,.501,.013),mat('64636f',.54,.35),.008)
 for j in range(6):
  for i in range(15):
   if j==0 and 4<i<10:continue
   w=.116 if (j,i)!=(0,4) else .747
   box(p,((i-7)*.125+(.31 if w>.6 else 0),.129*(j-2.5)+.255,.115),(w,.116,.024),mat('1a1921',.1,.5),.01)
 for sign in [-1,1]:
  for k in range(6):box(p,(sign*(.986+.014*k),.252,.091),(.005,.713,.005),dark)
 q=group('Retina',(0,.708,.085),0,p);q.rotation_euler.x=-.206
 box(q,(0,0,.721),(2.223,.052,1.451),titan,.026)
 box(q,(0,-.011,.721),(2.197,.044,1.422),black,.022)
 screen(q,(0,-.037,.729),2.102,1.31,2)
 box(q,(0,-.049,1.379),(.244,.026,.072),black,.01)
 cyl(q,(0,-.063,1.385),.014,.008,graph,'y',edge=.002)
 for i in range(2):
  wire(p,[(1.108,.517-.164*i,.051),(1.21,.516-.164*i,.051),(1.287,.841,.052),(1.242+i*.12,1.616,.05)],.018,dark)
mac()
exec("def kbd():\n"+chunk(" k=group('clavier'","\nmonitor()").replace("(-.22,-1.13,.086),-.07","(-.209,-1.368,.081),.013").replace("'e7d2b5'","'363343'").replace("'76669b'","'424052'").replace("'fff3c4'","'262639'").replace("1.54,-1.09","1.478,-1.31").replace("1.54,-.936","1.48,-1.147").replace("(1.54,-.75","(1.49,-.95"))
kbd()
robot(-1.03,-.1,.106,.711,.2)
cans()
exec(chunk('def clutter():',' for i,matl').replace("2.51,-1.39","3.7,-1.58"))
clutter()
exec((base/'pieces.py').read_text())
# The lamps of the room. What comes in by the window is rendered apart, in white: see daylight().
lamp((0,-3.211,5.393),'ffc6b1',136,4.3,(0,0,.6))
lamp((4.54,-2.34,4.566),'786cff',191,3.357,(1,0,.85))
lamp((-4.72,-1.93,3.11),'6592ff',126,3.7,(-3,0,.43))
lamp((.1,1.811,1.6),'576aff',42,.77)
lamp((-.985,.31,1.41),'655aff',21,.72)
lamp((1.617,.19,1.61),'46abff',25,.72)
lamp((2.2,-.92,1.394),'ff7036',16,.73)
lamp((-4.23,.135,2.521),'ff922e',8,.513)
lamp((4.3,-.83,.494),'00bbff',1,.27)
lamp((-.132,.01,.463),'ff5538',5,.23)
for x in (-5.6,5.6):lamp((x,1.551,2.314),'ffb363',12,.43)
cam=b.data.cameras.new('Caméra');s.camera=obj('Caméra',cam,(0,-11,4))
views=[((0,-13.98,3.91),(0,.2,1.99),42),((-3.2,-13.13,3.81),(-.46,0,1.85),36),((3.2,-13.13,3.81),(.46,0,1.85),36),((.4,-12.08,6.31),(0,0,1.59),34)]
def position(i):
 loc,target,lens=views[i];s.camera.location=loc
 s.camera.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
 cam.lens=lens;cam.sensor_fit='HORIZONTAL';cam.sensor_width=36
 b.context.view_layer.update()
def render(i,width,samples,name,ratio=1.58):
 position(i);s.render.resolution_x=width;s.render.resolution_y=int(width/ratio)
 s.cycles.samples=samples;s.render.filepath=str(base/(name+'.png'));b.ops.render.render(write_still=True)
def daylight():
 """Only what the window gives: every lamp and every screen is off. The page adds it to the other render, in the colour of
 the hour."""
 for o in list(s.objects):
  if o.type=='LIGHT' or o.name=='sky':b.data.objects.remove(o,do_unlink=True)
 for m in b.data.materials:
  bs=m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
  if bs:
   for l in list(bs.inputs['Emission Color'].links):m.node_tree.links.remove(l)
   bs.inputs['Emission Strength'].default_value=0
 s.world.node_tree.nodes.get('Background').inputs[1].default_value=0
 lamp((-2.44,1.92,4.327),'ffffff',900,3.372,(0,-1,.8))
 o=lamp((0,2.2,4.3),'ffffff',620,1,(0,-3,2.2));o.data.shape='RECTANGLE';o.data.size,o.data.size_y=8.6,4.4
 s.view_settings.view_transform='Standard';s.view_settings.look='None'
task=sys.argv[-1]
if task=='test':render(0,1280,5,'draft',1.51)
elif task=='test-window':daylight();render(0,1280,8,'draft-window',1.51)
elif task=='globe':
 s.render.use_border=s.render.use_crop_to_border=True
 s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.5,.72,.2,.55
 render(0,2496,13,'draft',1.51)
elif task=='full':
 for i in range(4):render(i,2496 if i==0 else 1232,13 if i==0 else 6,'beauty'+str(i),1.51)
elif task=='window':
 daylight()
 for i in range(4):render(i,1232,24,'window'+str(i),1.51)
if task in ('pack','mesh'):
 import struct,gzip
 verts=bytearray();indices=bytearray();count=0
 dg=b.context.evaluated_depsgraph_get();b.context.view_layer.update()
 for o in list(s.objects):
  if o.type not in ('FONT','MESH','CURVE'):continue
  obj2=o.evaluated_get(dg);me=obj2.to_mesh()
  if not me or not len(me.vertices):continue
  me.calc_loop_triangles()
  tag=0
  # 1 to 3: the two monitors and the MacBook. 8 and 9: the pictures on the wall.
  if o.name.startswith('display'):tag=(1,2,3,8,9)[int(o.name[-1])]
  if o.name=='sky':tag=4
  if o.parent and o.parent.name=='Bip':
   tag=5 if o.location.y<-.4 else 6
  if o.parent and o.parent.name=='TEMPORA!' and o.location.y<-.855 and abs(o.location.z-1.004)<.02:tag=7
  color=(49,39,64)
  if len(me.materials) and me.materials[0]:
   bs=me.materials[0].node_tree.nodes.get('Principled BSDF')
   if bs:color=tuple(int(245*min(1,i**.45)) for i in bs.inputs['Base Color'].default_value[:3])
  start=count
  for k,v in enumerate(me.vertices):
   p=obj2.matrix_world@v.co
   R,G,B=color if tag not in (1,2,3,8,9) else [(0,0,0),(255,0,0),(255,255,0),(0,255,0)][k]
   verts.extend(struct.pack('<hhhBBBB',*[round(x*2500) for x in p],R,G,B,tag));count+=1
  for t in me.loop_triangles:indices.extend(struct.pack('<III',*[start+i for i in t.vertices]))
  obj2.to_mesh_clear()
 print('vertices',count,'indices',len(indices)//4)
 site=base.parent.parent/'src/assets/studio'  # what the page loads
 with gzip.open(site/'desk.bin','wb',compresslevel=6) as g:g.write(struct.pack('<II',count,len(indices)//4)+verts+indices)
 (site/'cams.json').write_text(json.dumps(views))
 position(0);s.render.resolution_x=2240;s.render.resolution_y=1260;s.cycles.samples=40
 s.render.filepath='//renders/Studio'
 b.ops.object.select_all(action='DESELECT')
 for o in s.objects:
  if o.type=='FONT':b.context.view_layer.objects.active=o;o.select_set(True)
 b.ops.object.convert(target='MESH')
 b.ops.object.select_all(action='DESELECT')
 for f in list(b.data.fonts):
  if f.filepath and f.filepath!='<builtin>':b.data.fonts.remove(f,do_unlink=True)
 b.ops.file.pack_all()
 for pic in b.data.images:
  if pic.source=='FILE' and pic.users>0:assert pic.packed_file;pic.filepath='//textures/'+Path(pic.filepath).name
 for ar in b.context.screen.areas:
  if ar.type=='VIEW_3D':
   a=ar.spaces.active;a.region_3d.view_perspective='CAMERA';a.overlay.show_overlays=False;a.region_3d.view_camera_zoom=9;a.shading.color_type='MATERIAL'
 for m in b.data.materials:
  if m.use_nodes:
   bs=m.node_tree.nodes.get('Principled BSDF')
   if bs:m.diffuse_color=bs.inputs['Base Color'].default_value
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(base/'Studio-Melek-M3.blend'),compress=True,relative_remap=False)
