from selections import scenes,chapters,copy
from pathlib import Path
from PIL import Image, ImageOps
import json,base64,io,os,re
here=Path(__file__).resolve().parent
os.chdir(here)
repo=here.parent
out=here/'dist'
out.mkdir(exist_ok=True)
dist=repo/'dist'
ds=json.loads((dist/'os/fr.json').read_text())
existing=json.loads((here/'content.json').read_text())['items']
byname={p['name']:p for p in ds['projects']}
def enc(binary,kind='image/webp'):
 return 'data:'+kind+';base64,'+base64.b64encode(binary).decode('ascii')
def img(file,w=1260,h=860,qual=85,crop=None):
 im=Image.open(file)
 if crop:im=im.crop(crop)
 im.thumbnail((w,h), Image.Resampling.LANCZOS)
 out=io.BytesIO()
 im.save(out,format='WEBP',quality=qual,method=4)
 return enc(out.getvalue())
def get(path,**kw):return img(dist/path[1:],**kw)
def writeData():
 base='https://mohamedmelekchtourou.com'
 items=[]
 for i,a in enumerate(existing):
  p=byname[a['n']]
  slug=p['slug']
  a['cat']=next(k for k,sh in enumerate(ds['shelves']) if slug in sh['slugs'])
  a['icon']=get(p['iconLarge'],w=176,h=176,qual=90)

  a['href']=base+p['href']
  a['role']=p['role'];a['genre']=p['genre'];a['slug']=slug
  a['metric']=p['metric']
  a['accent']={24:'#ffb340',22:'#ffd440',27:'#eac689',0:'#6cebc1'}.get(i,p['accent'])
  a['site']=next((x['url'] for x in p['links'] if x['kind']=='website'),None)
  a['source']=next((x['url'] for x in p['links'] if x['kind']=='github'),None)
  a['mobile']=any(q in ('Android','iOS','Android TV','macOS') for q in p['platforms'])
  a['web']='Web' in p['platforms']
  a['platforms']=p['platforms']
  a['archived']=p['archived']
  a['game']=i in [6,20,22,23,24,25,26]
  a['play']=p['playable']
  a['title']={24:'Oiiai',27:'Elden Ring Nightreign'}.get(i,a['n'])
  a['type']={24:'kitty',27:'atlas',22:'pop',0:'villa',2:'tv',13:'bot',16:'shell',15:'mouse',20:'arcade',18:'store'}.get(i,'phone' if p['gallery'][0]['h']>p['gallery'][0]['w'] or i in (9,12) else 'arcade' if a['game'] else 'web')
  a['desc']=copy.get(i,a['desc'])
  a['facts']=p['facts'];a['state']=p['state'];a['summary']=p['summary']
  a['chapters']=[dict(**f,shot=j) for f,j in zip(p['features'],chapters[i])]
  a['gallery']=[]
  for scene in scenes[i].split('|'):
   num,label=scene.split(' ',1)
   t=p['gallery'][int(num)-1]
   w,h=Image.open(dist/t['src'][1:]).size
   first=len(a['gallery'])==0
   a['gallery'].append(dict(url=get(t['src'],w=1640 if first else 1280,h=1320 if first else 1150,qual=88 if first else 82),ar=round(w/h,5),title=label,full=t['src']))
  a['video']=[]
  for v in sorted(p['videos'],key=lambda v:0 if '/trailer/' in v['src'] else 1):
   a['video'].append(dict(url=v['src'],title=v['title'],poster=get(v['poster'],w=390,h=278,qual=77),film='/trailer/' in v['src']))
  if i==22:a['key']=get(p['cover'],w=1600,h=980,qual=93)
  if i==27:a['key']=img(here/'nightreign.png',1280,720,95);a['back']=img(here/'nightreign.png',1280,720,95,crop=(0,172,1280,720))
  if i==24:a['key']=img(here/'glass0.jpg',1440,810,93)
  a['layout']='film' if i in (6,22,23,24,25,27) else 'mobiles' if i in (1,4,8,9,10,11,12,17,26) else 'combo' if i in (0,18,20,21,28) else 'desktop'
  if i==15:a['layout']='tools'
  a['accent']={1:'#88e9ce',2:'#79f5cb',3:'#6be1bf',4:'#72e8ce',5:'#7cf1dd',6:'#ff737d',7:'#ff7782',8:'#b4a1ff',9:'#ffd173',10:'#ff6772',11:'#89c5ff',12:'#f0bc89',13:'#ffab87',15:'#8aafff',19:'#82eaf5',20:'#ff8471',21:'#91caff',22:'#ffdc5b',23:'#ff9379',24:'#ffce67',25:'#ff7669',27:'#b0c9ff',28:'#ff766a'}.get(i,a['accent'])
  items.append(a)
 me=ds['person']
 info=dict(name=me['name'],email=me['email'],github=me['github'],linkedin=me['linkedin'],cv=base+me['cv'],title='Développeur full-stack & game dev',photo=img(repo/'src/assets/me/melek.jpg',500,640))
 d=dict(signature=img(here/'glass1.jpg',1440,810,95),desktop=img(here/'glass2.jpg',1120,700,94),catlogo=img(here/'hangon.png',890,700,95),planes=json.loads(Path('planes.json').read_text()),items=items,me=info,
   hero=img(repo/'src/assets/projects/the-landlord/web-franchise.webp',1240,720,95,crop=(445,86,1518,675)),

   fonts=enc((repo/'node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2').read_bytes(),'font/woff2'),
   geo=base64.b64encode((here/'mesh.gz').read_bytes()).decode(),
   cams=json.loads((here/'cams.json').read_text()),
   maps=[img(here/('beauty%d.png'%j),2800,1900,94 if j==0 else 86) for j in range(4)])
 (out/'assets.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
 print([(k,len(str(v)))for k,v in d.items()]);print(sum(len(p['video']) for p in items),'vidéos,',sum(len(p['gallery']) for p in items),'images')
def make():
 files=['look.css','renderer.js','site.js','cinema.js','cinema.css','hdmi.js','hdmi.css']
 html=Path('page.html').read_text()
 for k in files:html=html.replace('@@'+k+'@@',Path(k).read_text())
 html=html.replace('@@asset@@',(out/'assets.json').read_text().replace('</','<\\/'))
 html=html.replace('@@licence@@',(repo/'node_modules/@fontsource-variable/outfit/LICENSE').read_text())
 path=out/'MMC-Studio.html';path.write_text(html);print(path,path.stat().st_size)
if __name__=='__main__':
 import sys
 if not (out/'assets.json').is_file() or 'all' in sys.argv:writeData()
 if Path('page.html').exists() and 'data' not in sys.argv:make()
