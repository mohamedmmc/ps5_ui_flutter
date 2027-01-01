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
def skin(name,v,f,uvs,file,light,rough,base,p):
 """A curved surface with a picture on it."""
 mesh=geo(name,v,f)
 for q in mesh.polygons:q.use_smooth=True
 layer=mesh.uv_layers.new()
 for loop in mesh.loops:layer.data[loop.index].uv=uvs[loop.vertex_index]
 m=b.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
 tex=nt.nodes.new('ShaderNodeTexImage');tex.image=b.data.images.load(str(base_path(file)),check_existing=True)
 for k in ('Base Color','Emission Color'):nt.links.new(tex.outputs[0],bs.inputs[k])
 bs.inputs['Base Color'].default_value=(*rgb(base),1);bs.inputs['Emission Strength'].default_value=light;bs.inputs['Roughness'].default_value=rough
 return obj(name,mesh,(0,0,0),m,p)
def base_path(file):return base/(file+'.jpg')
def globe():
 # Guess the Flag: the Earth on its stand, with the yellow flag of the game planted on it. Tunis faces the room.
 p=group('Guess the Flag',(-1.18,.05,.018),.06);R=.415;up=.575
 brass=mat('d9a24c',.82,.24)
 cyl(p,(0,0,.035),.3,.07,mat('54301f',.1,.3),edge=.022,n=48);cyl(p,(0,0,.078),.255,.018,brass,edge=.006,n=48)
 cyl(p,(0,0,.115),.05,.09,brass,edge=.012)
 q=group('Axe',(0,0,up),0,p);q.rotation_euler=(.12,.41,0)
 wire(q,[((R+.052)*cos(a),0,(R+.052)*sin(a)) for a in [-pi/2+pi*k/14 for k in range(15)]],.0175,brass)
 for z in (-1,1):cyl(q,(0,0,z*(R+.03)),.03,.075,brass,edge=.009)
 n,k=64,32;v=[];uv=[]
 for j in range(k+1):
  lat=-pi/2+pi*j/k
  for i in range(n+1):
   lon=2*pi*i/n-pi;a=lon-.3
   v.append((R*cos(lat)*sin(a),-R*cos(lat)*cos(a),R*sin(lat)));uv.append((i/n,j/k))
 f=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(k) for i in range(n)]
 skin('Terre',v,f,uv,'earth',.2,.25,'3fa9f0',q)
 x,y=-.135,-.1;foot=up+(R*R-x*x-y*y)**.5-.02;top=1.57
 cyl(p,(x,y,(foot+top)/2),.0195,top-foot,mat('fffdf6',.05,.3,.35),edge=.008,n=20)
 orb(p,(x,y,top+.012),.034,brass)
 cols,rows,w,h=36,8,.56,.35;v=[];uv=[]
 for j in range(rows+1):
  for i in range(cols+1):
   t=i/cols;s1=t**.7
   v.append((x+.012+w*t,y-.085*sin(t*6.6)*s1,top-.045-h+h*j/rows+.034*sin(t*6.3+.35)*s1));uv.append((t,j/rows))
 f=[(j*(cols+1)+i,j*(cols+1)+i+1,(j+1)*(cols+1)+i+1,(j+1)*(cols+1)+i) for j in range(rows) for i in range(cols)]
 o=skin('Drapeau',v,f,uv,'question',.3,.55,'ffcf33',p)
 thick=o.modifiers.new('Tissu','SOLIDIFY');thick.thickness=.012
 lamp((-1.32,-.9,1.3),'ffe2c0',8,.41)
console();landlord();globe()
