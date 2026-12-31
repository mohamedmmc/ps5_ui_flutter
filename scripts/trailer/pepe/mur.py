# mur.py out.jpg cols file… : a labelled wall of pictures
import sys
from PIL import Image, ImageDraw, ImageFont
o,c,*F=sys.argv[1:]; c=int(c); W=2000//c; Hh=W*9//16; n=(len(F)+c-1)//c; I=Image.new('RGB',(W*c,Hh*n)); f=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',22)
for i,p in enumerate(F):
    a=Image.open(p).convert('RGB').resize((W,Hh)); d=ImageDraw.Draw(a); t=p.split('/')[-1].rsplit('.',1)[0]; d.rectangle((0,Hh-28,d.textlength(t,font=f)+10,Hh),fill=0); d.text((5,Hh-27),t,font=f,fill='white'); I.paste(a,((i%c)*W,(i//c)*Hh))
I.save(o,quality=85)
