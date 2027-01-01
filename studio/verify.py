"""Checks the packed page: the texts, the pictures it needs, and what it weighs."""
import json,re
from bundle import out,local,here
from PIL import Image
page=(out/'MMC-Studio.html').read_text()
assert not re.search('développeur flutter (&|&amp;) node',page,re.I)
assert not re.search('@@[a-z]+@@',page)
d=json.loads((out/'assets.json').read_text())
assert len(d['items'])==29
def size(url):
 with Image.open(local(url)) as im:im.load();return im.size
for k in ('signature','desktop','catlogo','hero'):size(d[k])
for u in d['maps']:size(u)
assert local(d['geo']).stat().st_size>500000 and local(d['fonts']).is_file()
captures=0
for p in d['items']:
 for u in p['art']:size(u)
 assert p['tiny'] and all(u.startswith('data:') and len(u)<20000 for u in p['tiny']),p['n']
 assert p['metric'],p['n']
 assert p['site'] or p['closed'],p['n']
 for g in p['gallery']:
  for k in ('full','mid','small'):
   w,h=size(g[k]);assert abs(w/h-g['ar'])<.02,(p['n'],g['title'],k,w/h,g['ar'])
  captures+=1
 for v in p['video']:size(v['poster']);size(v['card'])
# The galleries stay out of the page: it must open fast.
weight=len(page.encode())
assert weight<900000,weight
print('Captures valides',captures,'· page',weight//1024,'Ko')
print(sum(p['year']==2026 for p in d['items']),'projets de 2026 ·',d['me']['title'])
