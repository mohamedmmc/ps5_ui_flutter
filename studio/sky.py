from PIL import Image, ImageDraw, ImageFilter,ImageEnhance
import numpy as np, random, math
a=Image.open('bay.jpg')
# Deep blue hour, warm band of light across the hills
data=np.asarray(a,dtype=float)
y=np.arange(1100)[:,None,None]
tint=np.array([[.08,.11,.35],[.11,.18,.5],[.55,.27,.71],[1,.63,.54],[1,.8,.48],[.67,.47,.61],[.28,.32,.56],[.26,.25,.55]])
mult=np.stack([np.interp(np.arange(1100),[0,130,250,380,499,565,730,1100],tint[:,k]) for k in range(3)],axis=1)
pic=data*mult[:,None,:]
pic[(data[:,:,0]>250)&(data[:,:,1]>222)]=[255,238,173]
mask=((data[:,:,0]>238)&(data[:,:,1]>156)&(y[:,:,0]>576))
pic[mask]=data[mask]
r=random.Random(99)
b=Image.fromarray(np.clip(pic,0,255).astype('uint8'))
d=ImageDraw.Draw(b)
for i in range(170):
 x=r.randint(0,1899);yc=r.randint(20,300);rad=r.random()*1.5;d.ellipse((x-rad,yc-rad,x+rad,yc+rad), fill=r.choice(['#8f97cf','#f0e2fa','#c7b6da']))
for i in range(60):
 x=r.randint(400,1460);yc=r.randint(570,750);rad=r.randrange(3,26)
 d.line((x-rad,yc,x+rad,yc),fill='#fd8780' if 610<x<840 else '#998bd9',width=1)
b.save('gold.jpg',quality=97)
