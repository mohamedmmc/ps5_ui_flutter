from PIL import Image
import re,json,io,base64
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent/'dist')
txt=Path('MMC-Studio.html').read_text()
assert not re.search('développeur flutter (&|&amp;) node',txt,re.I)
assert not re.search('@@[a-z]+@@',txt)
obj=json.loads(Path('assets.json').read_text())
assert len(obj['items'])==29
num=0
for p in obj['items']:
 for t in p['gallery']:
  im=Image.open(io.BytesIO(base64.b64decode(t['url'].split(',')[1])))
  im.load()
  assert abs(im.width/im.height-t['ar'])<.013,(p['n'],t['ar'],im.size)
  num+=1
print('Nombre de captures valides',num)
print([t['title'] for t in obj['items'] if t['type'] in ['kitty','pop','atlas']])
print(obj['me']['title'])
