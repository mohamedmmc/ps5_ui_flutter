import subprocess, sys, numpy as np
f=sys.argv[1]; W,H=32,18
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}:flags=area,format=gray','-f','rawvideo','-'],capture_output=True).stdout,np.uint8).reshape(-1,H,W)/255.
L=x**2.2; T=len(L); E=np.zeros((T,H,W)); ref=L[0].copy(); d=np.zeros((H,W),int)
for i in range(1,T):
    v=L[i]; dark=np.minimum(ref,v)<.8; u=(d<=0)&(v-ref>.1)&dark; w=(d>=0)&(ref-v>.1)&dark
    E[i]=u|w; ref=np.where(u|w|((d>=0)&(v>ref))|((d<=0)&(v<ref)),v,ref); d=np.where(u,1,np.where(w,-1,d))
c=np.concatenate([np.zeros((1,H,W)),E.cumsum(0)]); r=[(round(float(((c[t+60]-c[t])/2>3).mean()*100)),round(t/60,1)) for t in range(0,T-60,6)]; r.sort(reverse=True)
print("part de l'image au-dessus de 3 flashs par seconde (limite 25 %) :",r[:8])
