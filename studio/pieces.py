def console():
 # PlayStation 5 by Unconid, CC BY 4.0, standard machine and base only.
 # Calibrated in metres relative to the 16" MacBook Pro.
 from mathutils import Matrix
 before=set(b.data.objects)
 b.ops.import_scene.gltf(filepath=str(base/'unconid.glb'))
 sceneParts=list(set(b.data.objects)-before)
 active=[o for o in sceneParts if o.type=='MESH' and o.name.startswith('PS5_standard')]
 body=next(o for o in active if o.name.startswith('PS5_standard_PS5_Standard'))
 bounds=[body.matrix_world@Vector(a) for a in body.bound_box]
 c=sum(bounds,Vector((0,0,0)))/8
 size=Vector(max(v[j] for v in bounds)-min(v[j] for v in bounds) for j in range(3))
 factor=Vector((.104,.26,.39))*6.125
 dims=Matrix.Diagonal([factor[j]/size[j] for j in range(3)]+[1])
 p=group('PS5 • Unconid',(-5.123,.384,.007),-.007)
 p['Source']='https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6'
 p['Licence']='Unconid · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · Édition standard, proportions et éclairage adaptés.'
 low=min((o.matrix_world@Vector(a)).z for o in active for a in o.bound_box)
 for o in active:
  matx=o.matrix_world.copy();o.parent=p
  if 'stand_' in o.name:
   anchor=sum((matx@Vector(a) for a in o.bound_box),Vector((0,0,0)))/8
   o.matrix_basis=Matrix.Diagonal([factor.z/size.z]*3+[1])@Matrix.Translation((-anchor.x,-anchor.y,-low))@matx
  else:o.matrix_basis=dims@Matrix.Translation((-c.x,-c.y,-low))@matx
  if 'ps5_light' in o.name:o.data.materials[0]=glowing('288eff',5.65)
 for o in sceneParts:
  if o not in active:b.data.objects.remove(o,do_unlink=True)
 for ma in list(b.data.materials):
  if ma.users==0 and ma.name in ('PS5_Digital','Mat.2','ps5_light'):b.data.materials.remove(ma)
 for im in list(b.data.images):
  if im.users==0 and im.source=='FILE':b.data.images.remove(im)
 lamp((-5.55,-1.04,2.291),'9bcaff',33,.85)
def landlord():
 p=group('The Landlord',(3.038,-.621,.011),-.27);p.scale=(.91,)*3
 box(p,(0,0,.101),(1.457,.533,.199),black,.064)
 box(p,(0,0,.215),(1.37,.467,.033),metal,.012)
 txt(p,'THE LANDLORD',(0,-.271,.099),1.043,glowing('c6fdf7',1.7))
 m=mat('1fcf9d',.32,.24,.57)
 pts=[(-.174,.279),(-.588,.279),(-.588,.875),(-.03,1.286),(.534,.875),(.534,.279),(.045,.279),(.045,.875),(.612,1.298)]
 for a,q in zip(pts,pts[1:]):
  beam(p,(a[0],0,a[1]),(q[0],0,q[1]),.089,.168,m,.018)
 for x,z in pts:cyl(p,(x,0,z),.0445,.169,m,'y',edge=.009,n=18)
 box(p,(.289,.025,.624),(.522,.065,.687),mat('1a4651',.36,.19),.029)
 cyl(p,(.414,-.056,.586),.04,.08,glowing('e7fff0',2),'y',edge=.01)
 lamp((3.09,-1.08,.925),'2fffea',3,.4)
def kitty():
 p=group('Oiiai',(-1.145,.127,.018),.146)
 darkfur=mat('151529',.12,.61)
 orb(p,(0,0,.367),(.308,.259,.358),darkfur)
 orb(p,(0,-.172,.368),(.202,.146,.292),ivory)
 wire(p,[(.09,.127,.248),(.45,.073,.166),(.51,.043,.533),(.619,.055,.522)],.065,darkfur)
 orb(p,(.619,.055,.522),.066,darkfur)
 for a in (-1,1):
  orb(p,(a*.19,-.172,.102),(.139,.192,.107),ivory)
  orb(p,(a*.095,-.302,.498),(.131,.08,.086),red)
  v=[(a*x,y,z) for x,y,z in [(.213,-.219,1.002),(.437,-.063,.923),(.168,.115,1.019),(.421,-.08,1.264)]]
  bevel(obj('oreille',geo('oreille',v,[(0,2,1),(0,3,2),(0,1,3),(1,2,3)]),(0,0,0),darkfur,p),.038)
  obj('oreille',geo('rose',[(a*x,y,z)for x,y,z in [(.255,-.191,1.047),(.405,-.1,1.001),(.399,-.1,1.203)]],[(0,1,2)]),(0,0,0),'df7965',p)
 orb(p,(0,0,.848),(.453,.373,.373),darkfur)
 for a in (-1,1):
  orb(p,(a*.174,-.33,.876),(.109,.048,.127),glowing('ffb927',1.6))
  orb(p,(a*.168,-.366,.877),(.061,.021,.105),black)
  orb(p,(a*.17-.031,-.388,.926),.021,glowing('f7fcff'))
  orb(p,(a*.062,-.344,.717),(.104,.069,.072),ivory)
 orb(p,(0,-.411,.759),(.042,.029,.033),'ff7664')
 lamp((-1.23,-.683,1.362),'e6bbff',7,.41)
console();landlord();kitty()
