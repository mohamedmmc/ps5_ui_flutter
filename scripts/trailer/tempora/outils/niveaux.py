import sys, subprocess, numpy as np
f=sys.argv[1]; bar=240/132
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar','44100','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
lead=float(sys.argv[2]) if len(sys.argv)>2 else 0
x=x[int(lead*44100):]
r=[]
for i in range(int(len(x)/44100/(bar/2))):
    a=int(i*bar/2*44100); b=int((i+1)*bar/2*44100); r.append(20*np.log10(np.sqrt((x[a:b]**2).mean())+1e-6))
for i in range(0,len(r),8): print(f'mes {i//2:2d}', ' '.join(f'{v:6.1f}' for v in r[i:i+8]))
h=int(.02*44100); w=int(.25*44100); c=np.concatenate([[0],np.cumsum((x**2).sum(1)/2)]); a=np.arange(0,len(x)-w,h); L=10*np.log10((c[a+w]-c[a])/w+1e-9)
print('trous sous -34 dB:', [round(float(a[i]/44100),2) for i in range(1,len(a)) if L[i]<-34 and L[i-1]>=-34])
