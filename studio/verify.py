"""Checks the packed page: the texts, the pictures it needs, and what it weighs."""
import json,re
from bundle import out,local,here,parts
from PIL import Image
page=(out/'MMC-Studio.html').read_text()
assert not re.search('développeur flutter (&|&amp;) node',page,re.I)
assert not re.search('@@[a-z]+@@',page)
d=json.loads((out/'assets.json').read_text())
assert len(d['items'])==29
def size(url):
 with Image.open(local(url)) as im:im.load();return im.size
for k in ('signature','catlogo','hero'):size(d[k])
for u in (*d['maps'],*d['walls']):size(u)
# The films of the desk: The Landlord's trailer, the swing of Hang On, Kitty!, the four wallpapers of the MacBook.
for u in (d['items'][0]['loop'],d['items'][24]['loop'],d['veille']):assert local(u).stat().st_size<8000000,u
assert len(d['worlds'])==4 and len(d['planes'])==5
for w in d['worlds']:
 size(w['poster']);assert local(w['video']).is_file() and local(w['small']).is_file() and w['zip'].endswith('.zip') and w['mb']>1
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

# The scripts share one scope: a name used by two files would stop the page, or replace a function without a word.
import subprocess,tempfile
from pathlib import Path
page=(out/'MMC-Studio.html').read_text();start=page.index("<script>\n'use strict'")+8;script=page[start:page.index('</script>',start)]
with tempfile.NamedTemporaryFile('w',suffix='.js') as f:
 f.write(script);f.flush();subprocess.run(['node','--check',f.name],check=True)
names=re.findall(r'^(?:async )?function\*? (\w+)',''.join(Path(k).read_text()+'\n' for k in parts if k.endswith('.js')),re.M)
twice={n for n in names if names.count(n)>1};assert not twice,f'one name, two functions: {twice}'
