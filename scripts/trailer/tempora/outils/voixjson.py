"""Publishes the narration of the ad: clips, texts in both languages, and the time of every word on the film (subtitles lit word by word)."""
import json, os, re, shutil, subprocess, hashlib, glob
S='/private/tmp/claude-502/s/196979251503/scratchpad/'; WT="/Users/macbook/Desktop/a envoyer/ps5_ui_flutter/.claude/worktrees/tempora/"
V=json.loads(subprocess.run(['node','-e',"require('./plan.js');console.log(JSON.stringify(PLAN.voix))"],capture_output=True,text=True,cwd=S).stdout)
spans=json.load(open(S+'spans.json'))
T=[('In a world… full of buttons…','Dans un monde… rempli de boutons…'),('…you get ONE!','…tu en as UN !'),('And you’re still gonna miss it.','Et tu vas quand même le rater.'),('Fifty mini-games!','Cinquante mini-jeux !'),('All of them…','Tous…'),('completely normal.','parfaitement normaux.'),
   ('Play with a friend…','Joue avec un ami…'),('…or against them.','…ou contre lui.'),('They can send you the cat.','Il peut t’envoyer le chat.'),None,('One button.','Un bouton.'),('And it’s free!','Et c’est gratuit !'),('Go on… press it.','Vas-y… appuie.')]
def mots(clip):
    a=json.load(open(S+f'v2/{clip}.json')); t=''.join(a['characters']); t2=re.sub(r'\[[^\]]*\]',lambda m:' '*len(m[0]),t); s=a['character_start_times_seconds']; e=a['character_end_times_seconds']
    return [(m[0],s[m.start()],e[m.end()-1]) for m in re.finditer(r'\S+',t2)]
nb=lambda x: x.replace(' !','\u00a0!')
cues=[]; rang={}
for (clip,a,z,at),(c2,s0,s1),txt in zip(V,spans,T):
    assert clip==c2
    w=(txt[0] if txt else 'TEMPORA!').split(); i=rang.get(clip,0); M=mots(clip)[i:i+len(w)]; rang[clip]=i+len(w)
    assert [re.sub('[^a-z]','',x.lower()) for x in w]==[re.sub('[^a-z]','',m[0].lower()) for m in M],(w,M)
    if not txt: continue  # the title is on the picture
    en,fr=txt
    t=[max(at+m[1]-a,s0) for m in M]; e=s1; f=nb(fr).split(' ')
    g=[t[0]+(e-t[0])*sum(len(x)+1 for x in f[:i])/sum(len(x)+1 for x in f) for i in range(len(f))]
    cues.append({'t0':round(t[0]-.05,2),'t1':round(e+.35,2),'en':en,'fr':nb(fr),'at':{'en':[round(x,2) for x in t],'fr':[round(x,2) for x in g]}})
for x,y in zip(cues,cues[1:]): x['t1']=min(x['t1'],round(y['t0']-.02,2))
O=WT+'public/media/voice/en/tempora'; A=WT+'scripts/trailer/tempora/voice'
for d in (O,A):  # the first cut's lines (mine) leave
    shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
FULL={'liam':(' '.join(t[0] for t in T[:9]),' '.join(t[1] for t in T[:9])),'titre':('TEMPORA! One button. And it’s free!','TEMPORA! Un bouton. Et c’est gratuit !'),'appuie':T[12]}
seg=[]
for c,(en,fr) in FULL.items():
    for d in (O,A): shutil.copy(S+f'v2/{c}.mp3',d)
    shutil.copy(S+f'v2/{c}.json',A); d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',S+f'v2/{c}.mp3'],capture_output=True,text=True).stdout)
    seg.append({'scene':c,'text':en,'fr':nb(fr),'audio':f'{c}.mp3','hash':hashlib.sha1(en.encode()).hexdigest()[:12],'duration':round(d,3),'starts':[]})
P='/media/trailer/tempora/'; D=49.483
json.dump({'lang':'en','slug':'tempora','model':'eleven_v3','voice':'Liam','credit':'elevenlabs.io','segments':seg,'trailer':{'video':P+'trailer.mp4','videoSd':P+'trailer-sd.mp4','poster':P+'poster.webp','duration':D,'cues':cues,
 'cards':[{'t0':46.75,'t1':D,'kind':'sign','low':True,'big':{'en':'Fifty mini-games. One button.','fr':'Cinquante mini-jeux. Un seul bouton.'},'small':{'en':'Play free in your browser','fr':'Gratuit, dans le navigateur'}}],
 'credits':{'en':'Voice: elevenlabs.io · Music: made with GarageBand','fr':'Voix : elevenlabs.io · Musique : faite avec GarageBand'}}},open(WT+'public/media/voice/en/tempora.json','w'),ensure_ascii=False)
json.dump([[c['t0'],c['t1'],c['en']] for c in cues],open(S+'jeu/mots.json','w'))  # burned into the version to post
for c in cues: print(c['t0'],c['t1'],c['en'],'|',c['fr'])
