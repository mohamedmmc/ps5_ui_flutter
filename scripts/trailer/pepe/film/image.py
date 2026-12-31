# Joins the shots: 1920x1080, 60 pictures a second, one encode.
import subprocess, sys
from montage import *
LATE = dict(cash=3, eyes=2, scale=2, hands=2, zombies=2, bride=2, kid=2, mom=2)  # a bubble of the moment before lingers on these first pictures
I, V = [], []; nx = [c[0] for c in CUTS[1:]] + [END]; tag = 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709'
for k, ((t, clip, into, *_), z) in enumerate(zip(CUTS, nx)):
    n = round(z * 60) - round(t * 60); a = round(into * 60); I += ['-i', f'{F}/prises/{clip}.mp4']
    h = LATE.get(clip, 0); V.append(f"[{k}:v]trim=start_frame={a + h}:end_frame={a + n},setpts=PTS-STARTPTS{',eq=gamma=1.28:saturation=1.06' if clip == 'guard' else ''},settb=1/60,fps=60{f',loop=loop={h}:size=1:start=0,setpts=N' if h else ''}[v{k}]")
j = ''.join(f'[v{k}]' for k in range(len(CUTS))); V.append(f"{j}concat=n={len(CUTS)}:v=1:a=0,fade=t=out:st={END - .45}:d=0.45,{tag},format=yuv420p[v]")
out = sys.argv[1] if len(sys.argv) > 1 else f'{F}/film.mp4'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *I, '-i', f'{F}/son.wav', '-filter_complex', ';'.join(V), '-map', '[v]', '-map', f'{len(CUTS)}:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-r', '60', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(END), out], check=True)
