# the last picture before and the first two after every cut
import subprocess
from montage import *
fr = [x for c in CUTS[1:] for x in (round(c[0] * 60) - 1, round(c[0] * 60), round(c[0] * 60) + 1)]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{F}/film.mp4', '-vf', "select='" + '+'.join(f'eq(n,{n})' for n in fr) + f"',scale=300:-1,tile=9x{(len(fr) + 8) // 9}", '-fps_mode', 'vfr', '-frames:v', '1', f'{F}/coupes.jpg'], check=True)
