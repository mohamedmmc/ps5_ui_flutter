from bundle import *
from concurrent.futures import ThreadPoolExecutor
import subprocess
data=json.loads((out/'assets.json').read_text())
site=(out/'MMC-Studio.html').read_text()
assert all(k not in site for k in ('@@','Wylder','wylder','ObliqueShoe7902','intro=0#console','sketchfab-viewer'))
assert len(data['items'])==29 and all(i['gallery'] and i['chapters'] for i in data['items'])
files=[]
for idx,item in enumerate(data['items']):
 assert all(ch['shot']<len(item['gallery']) for ch in item['chapters'])
 assert all((dist/g['full'][1:]).is_file() for g in item['gallery'])
 for v in item['video']:files.append(dist/v['url'][1:])
def check(video):
 command=['ffprobe','-v','error','-select_streams','v:0','-show_entries','format=duration:stream=codec_name,width,height','-of','json',str(video)]
 v=json.loads(subprocess.check_output(command))
 assert float(v['format']['duration'])>0 and v['streams'][0]['height']>0
 return v['streams'][0]['codec_name']
with ThreadPoolExecutor(4) as pool:codec=list(pool.map(check,files))
print(len(files),'clips',len(set(files)),'unique',set(codec))
print(sum(len(x['chapters']) for x in data['items']),'chapitres')
print(sum(x['film'] for p in data['items'] for x in p['video']),'trailers')
