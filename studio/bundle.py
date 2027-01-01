"""Packs the studio.

    python3 studio/bundle.py all       the texts, the pictures, then the page (after a new build of the site)
    python3 studio/bundle.py           only the code: faster after a change in the JS or the CSS
    python3 studio/bundle.py solo      one single file with every picture inside, to open without a server
    python3 studio/bundle.py partage   a folder with the compiled site and the studio together, ready to share
"""
from selections import scenes,chapters,copy,proof,closed
from pathlib import Path
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
import base64,hashlib,io,json,os,shutil,subprocess,sys
here=Path(__file__).resolve().parent
os.chdir(here)
repo=here.parent
out=here/'dist'
media=out/'media'
dist=repo/'dist'
def webp(file,w=1260,h=860,qual=85,crop=None):
 im=Image.open(file)
 if crop:im=im.crop(crop)
 im.thumbnail((w,h),Image.Resampling.LANCZOS)
 buf=io.BytesIO()
 im.save(buf,format='WEBP',quality=qual,method=4)
 return buf.getvalue()
def enc(binary,kind='image/webp'):
 return 'data:'+kind+';base64,'+base64.b64encode(binary).decode('ascii')
def keep(name,binary):
 """A file served next to the page. Its name follows its content, so a browser can cache it for good."""
 stem,ext=name.rsplit('.',1)
 name=f'{stem}-{hashlib.sha256(binary).hexdigest()[:8]}.{ext}'
 (media/name).write_bytes(binary)
 return 'media/'+name
def local(url):return out/url if url.startswith('media/') else dist/url[1:]
def width(t,least):
 """The site already makes each capture in two or three widths: take the first one large enough."""
 sizes=sorted((int(w[:-1]),u) for u,w in (x.split() for x in (t.get('srcset') or '').split(',') if x.strip()))
 return next((u for w,u in sizes if w>=least),sizes[-1][1] if sizes else t['src'])
def film(name,sources,graph,quality):
 """A short silent film, made once for given sources and settings: it takes half a minute, so dist/cache keeps it."""
 command=['ffmpeg','-v','error','-y',*(x for f in sources for x in (*f[1:],'-i',str(dist/f[0]))),'-an','-filter_complex',graph,
  '-c:v','libx264','-profile:v','high','-crf',str(quality),'-preset','slow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart']
 key=hashlib.sha256(repr((command,[(dist/f[0]).stat().st_size for f in sources])).encode()).hexdigest()[:12]
 cache=out/'cache';cache.mkdir(parents=True,exist_ok=True);target=cache/f'{key}.mp4'
 if not target.is_file():
  draft=cache/f'{key}.tmp.mp4'
  try:subprocess.run([*command,str(draft)],check=True)
  except (OSError,subprocess.CalledProcessError) as e:print('film absent :',name,e);return None
  draft.rename(target)
 return keep(name,target.read_bytes())
def loop():
 """A few silent seconds on the thread, above Meow York."""
 # One swing, a little slower; its last moments melt into the first ones, so it turns without a cut.
 return film('oiiai.mp4',[('media/projects/hang-on-kitty/city.mp4','-ss','5.35','-t','2.8')],
  '[0:v]setpts=1.6*(PTS-STARTPTS),scale=1280:-2,fps=30,split[a][b];[a]trim=0.6,setpts=PTS-STARTPTS[a1];[b]trim=0:0.6,setpts=PTS-STARTPTS[b1];[a1][b1]xfade=duration=0.6:offset=3.26',27)
def reel():
 """The whole trailer of The Landlord, light and silent. It starts where its logo is complete and still, the picture the
 monitor shows while it loads, and its last logo melts back into that first one."""
 return film('landlord.mp4',[('media/trailer/the-landlord-film/trailer.mp4',)],
  '[0:v]scale=1280:720,fps=30,split[a][b];[a]trim=3.7:88.6,setpts=PTS-STARTPTS[a1];[b]trim=3.1:3.7,setpts=PTS-STARTPTS[b1];[a1][b1]xfade=duration=0.6:offset=84.3',28)
# The MacBook shows the four wallpapers of « Médias » in this order, `stay` seconds each.
order,stay=('matrix','nokron','shinjuku-neon','graphite'),7
def veille():
 """The four wallpapers, one after the other, in one small film. The page plays the switch between them."""
 graph=[f'[{k}:v]trim=0:{stay},setpts=PTS-STARTPTS,scale=960:602,fps=30,settb=AVTB[w{k}]' for k in range(len(order))]
 graph.append(''.join(f'[w{k}]' for k in range(len(order)))+f'concat=n={len(order)}:v=1')
 return film('veille.mp4',[(f'media/wallpapers/{w}.mp4',) for w in order],';'.join(graph),28)
def wallpapers():
 """Their texts, their downloads and how to install them: the very words of the « Médias » page of the site."""
 code="import {wallpapers as w,mediaUi as u,downloadUrl as d} from '"+(repo/'src/data/media.ts').as_uri()+"';console.log(JSON.stringify({w:w.map(x=>({...x,zip:d(x.download.file)})),how:u.fr.dl}))"
 said=json.loads(subprocess.run(['node','--no-warnings','--experimental-strip-types','--input-type=module','-e',code],check=True,capture_output=True,text=True).stdout)
 byid={w['id']:w for w in said['w']};worlds=[]
 for k in order:
  w=byid[k]
  worlds.append(dict(id=k,fx=w['fx'],name=w['title']['fr'],text=w['description']['fr'],note=w.get('note',{}).get('fr'),credit=(w.get('credits') or {}).get('note',{}).get('fr'),
   links=[dict(t=x['title']+' · '+x['author'],url=x['url']) for x in (w.get('credits') or {}).get('items',[])],
   video=w['video'],small=w['videoSmall'],poster=w['poster'],tiny=enc(webp(local(w['poster']),320,200,70)),zip=w['zip'],mb=w['download']['mb']))
 how=said['how']
 return worlds,{k:how[k] for k in ('kicker','title','lead','needs','time','get','started','steps','good','goodItems','notMac','copy','copied')}
def writeData():
 shutil.rmtree(media,ignore_errors=True);media.mkdir(parents=True)
 ds=json.loads((dist/'os/fr.json').read_text())
 existing=json.loads((here/'content.json').read_text())['items']
 byname={p['name']:p for p in ds['projects']}
 base='https://mohamedmelekchtourou.com'
 with ThreadPoolExecutor(3) as pool:swing,trailer,saver=[f.result() for f in [pool.submit(f) for f in (loop,reel,veille)]]
 accents={1:'#88e9ce',2:'#79f5cb',3:'#6be1bf',4:'#72e8ce',5:'#7cf1dd',6:'#ff737d',7:'#ff7782',8:'#b4a1ff',9:'#ffd173',10:'#ff6772',11:'#89c5ff',12:'#f0bc89',13:'#ffab87',15:'#8aafff',19:'#82eaf5',20:'#ff8471',21:'#91caff',22:'#ffdc5b',23:'#ff9379',24:'#ffce67',25:'#ff7669',27:'#b0c9ff',28:'#ff766a',0:'#6cebc1'}
 items=[]
 for i,a in enumerate(existing):
  p=byname[a['n']];slug=p['slug']
  a['slug']=slug
  a['cat']=next(k for k,sh in enumerate(ds['shelves']) if slug in sh['slugs'])
  a['shelf']=ds['shelves'][a['cat']]['title']
  a['icon']=enc(webp(local(p['iconLarge']),148,148,88))
  a['href']=base+p['href']
  a['role']=p['role'];a['genre']=p['genre'];a['state']=p['state']
  a['metric']=proof.get(i) or p['metric']
  a['closed']=closed.get(i)
  a['site']=next((x['url'] for x in p['links'] if x['kind']=='website'),None)
  a['source']=next((x['url'] for x in p['links'] if x['kind']=='github'),None)
  a['mobile']=any(q in ('Android','iOS','Android TV','macOS') for q in p['platforms'])
  a['web']='Web' in p['platforms']
  a['platforms']=p['platforms']
  a['archived']=p['archived']
  a['game']=i in [6,20,22,23,24,25,26]
  a['play']=p['playable']
  a['title']={24:'Oiiai',27:'Elden Ring Nightreign'}.get(i,a['n'])
  a['desc']=copy.get(i,a['desc'])
  a['layout']='film' if i in (6,22,23,24,25,27) else 'mobiles' if i in (1,4,8,9,10,11,12,17,26) else 'combo' if i in (0,18,20,21,28) else 'tools' if i==15 else 'desktop'
  a['accent']=accents.get(i,p['accent'])
  a['chapters']=[dict(**f,shot=j) for f,j in zip(p['features'],chapters[i])]
  a['gallery']=[]
  for scene in scenes[i].split('|'):
   num,label=scene.split(' ',1)
   t=p['gallery'][int(num)-1]
   w,h=Image.open(local(t['src'])).size
   a['gallery'].append(dict(ar=round(w/h,5),title=label,full=t['src'],mid=width(t,480 if h>w else 960),small=width(t,240 if h>w else 480)))
  a['video']=[]
  for v in sorted(p['videos'],key=lambda v:0 if '/trailer/' in v['src'] else 1):
   card=v['poster'].replace('.webp','-card.webp')
   a['video'].append(dict(url=v['src'],title=v['title'],poster=v['poster'],card=card if local(card).is_file() else v['poster'],film='/trailer/' in v['src']))
  # What the left monitor shows: a sharp picture beside the page, and a tiny one inside it, for the time it loads.
  g=a['gallery'];phone=a['layout']=='mobiles'
  art=[g[0]['full'] if a['layout']=='film' else g[0]['mid']]+([g[1]['mid']] if a['layout'] in ('mobiles','tools','combo') else [])
  if i==0:art=[keep('landlord-logo.webp',webp(here/'glass-landlord.jpg',1440,810,93))]
  if i==22:art=[p['cover']]
  if i==24:art=[keep('oiiai.webp',webp(here/'glass0.jpg',1440,810,91))]
  if i==27:
   art=[keep('nightreign.webp',webp(here/'nightreign.png',1280,720,91))]
   a['back']=keep('nightreign-back.webp',webp(here/'nightreign.png',1280,720,91,crop=(0,172,1280,720)))
  a['art']=art
  a['tiny']=[enc(webp(local(u),200 if phone else 320,320,55)) for u in art]
  if i==0:a['loop']=trailer
  if i==24:a['loop']=swing;a['over']=keep('oiiai-title.webp',webp(here/'glass0-title.png',1440,810,90))
  items.append(a)
 me=ds['person']
 info=dict(name=me['name'],email=me['email'],github=me['github'],linkedin=me['linkedin'],cv=base+me['cv'],title='Développeur full-stack & game dev',photo=keep('melek.webp',webp(repo/'src/assets/me/melek.jpg',500,640)))
 worlds,how=wallpapers()
 d=dict(signature=keep('signature.webp',webp(here/'glass1.jpg',1440,810,93)),catlogo=keep('hangon.webp',webp(here/'hangon.png',890,700,93)),
  hero=keep('landlord.webp',webp(repo/'src/assets/projects/the-landlord/web-franchise.webp',1240,720,92,crop=(445,86,1518,675))),
  veille=saver,stay=stay,worlds=worlds,how=how,
  walls=[keep(f'mur-{k}.webp',webp(here/f'frame-{k}.jpg',1040,780,90)) for k in ('work','kitty','night')],
  fonts=keep('outfit.woff2',(repo/'node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2').read_bytes()),
  geo=keep('desk.bin',(here/'mesh.gz').read_bytes()),
  maps=[keep(f'room{j}.webp',webp(here/f'beauty{j}.png',2800,1900,92 if j==0 else 86)) for j in range(4)],
  planes=json.loads(Path('planes.json').read_text()),cams=json.loads(Path('cams.json').read_text()),items=items,me=info)
 (out/'assets.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
 print(len(items),'projets,',sum(len(p['video']) for p in items),'vidéos,',sum(len(p['gallery']) for p in items),'images,',len(list(media.iterdir())),'fichiers à côté de la page,',sum(f.stat().st_size for f in media.iterdir())//1024,'Ko')
parts=['look.css','cinema.css','hdmi.css','worlds.css','renderer.js','route.js','site.js','lens.js','beat.js','cinema.js','worlds.js','hdmi.js']
def shared():
 """The modules of the site that the page uses as they are."""
 return subprocess.run(['node','shared.mjs'],check=True,capture_output=True,text=True).stdout
def ahead(d):
 """What the desk needs at once: the browser asks for it while it is still reading the page."""
 need=[(d['fonts'],'font" type="font/woff2" crossorigin="anonymous'),(d['geo'],'fetch" crossorigin="anonymous'),*((u,'image') for u in (*d['maps'],d['signature'],*d['items'][0]['art'],*d['walls'][:2]))]
 return '\n'.join(f'<link rel="preload" href="{u}" as="{kind}">' for u,kind in need if not u.startswith('data:'))
def make(data,name):
 html=Path('page.html').read_text()
 for k in parts:html=html.replace('@@'+k+'@@',Path(k).read_text())
 html=html.replace('@@shared.js@@',shared().replace('</','<\\/'))
 html=html.replace('@@asset@@',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
 html=html.replace('@@ahead@@',ahead(data))
 html=html.replace('@@licence@@',(repo/'node_modules/@fontsource-variable/outfit/LICENSE').read_text())
 path=out/name;path.write_text(html);print(path,path.stat().st_size//1024,'Ko')
def solo(d):
 """Every picture inside the page. The videos and the console still come from the site. The trailer stays out (6 MB): its logo is enough."""
 d['items'][0].pop('loop',None)
 kinds={'webp':'image/webp','woff2':'font/woff2','bin':'application/octet-stream','mp4':'video/mp4'}
 inline=lambda url:enc(local(url).read_bytes(),kinds[url.rsplit('.',1)[1]])
 for k in ('signature','catlogo','hero','fonts','geo','veille'):d[k]=inline(d[k])
 d['walls']=[inline(u) for u in d['walls']]
 d['maps']=[inline(u) for u in d['maps']];d['me']['photo']=inline(d['me']['photo'])
 for p in d['items']:
  p['art']=[inline(u) for u in p['art']]
  for k in ('back','loop','over'):
   if p.get(k):p[k]=inline(p[k])
  for g in p['gallery']:g['url']=enc(webp(local(g['full']),1280,1150,82))
  for v in p['video']:v['card']=enc(webp(local(v['poster']),390,278,77))
 return d
def partage():
 """The console of the PS5 is the compiled site: whoever gets the studio gets both, at the same address."""
 folder=out/'partage';shutil.rmtree(folder,ignore_errors=True)
 subprocess.run(['cp','-Rc' if sys.platform=='darwin' else '-R',str(dist),str(folder)],check=True)
 shutil.rmtree(folder/'studio',ignore_errors=True);(folder/'studio').mkdir()
 shutil.copy(out/'MMC-Studio.html',folder/'studio/index.html');shutil.copytree(media,folder/'studio/media')
 shutil.copy(here/'Lancer-Studio.command',folder/'Lancer-Studio.command')
 print(folder)
if __name__=='__main__':
 if 'all' in sys.argv or not (out/'assets.json').is_file() or not media.is_dir():writeData()
 data=json.loads((out/'assets.json').read_text())
 make(data,'MMC-Studio.html')
 if 'solo' in sys.argv:make(solo(data),'MMC-Studio-complet.html')
 if 'partage' in sys.argv:partage()
