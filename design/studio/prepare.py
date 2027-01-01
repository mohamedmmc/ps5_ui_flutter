"""Makes what the page of the studio loads, from the Blender renders, the pictures of this folder and the site's own
videos: everything goes to src/assets/studio/, in small WebP and MP4 files.

    python3 design/studio/prepare.py          everything (about a minute: the three films are encoded again)
    python3 design/studio/prepare.py images   the pictures only

The mesh, the cameras and the corners of the screens come from m3.py and planes.py. Needs Pillow and ffmpeg.
"""
from pathlib import Path
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
import subprocess, sys

here = Path(__file__).resolve().parent
repo = here.parent.parent
public = repo / 'public'
out = repo / 'src/assets/studio'


def webp(name, file, w, h, quality, crop=None):
    im = Image.open(file)
    if crop:
        im = im.crop(crop)
    im.thumbnail((w, h), Image.Resampling.LANCZOS)
    im.save(out / f'{name}.webp', quality=quality, method=6)


def images():
    for j in range(4):  # the four renders the desk is made of; the first one is what people look at
        webp(f'room{j}', here / f'beauty{j}.png', 2800, 1900, 92 if j == 0 else 86)
    # What the window alone gives, from the same four points of view, in one picture
    sheet = Image.new('RGB', (2464, 1630))
    for j in range(4):
        sheet.paste(Image.open(here / f'window{j}.png').convert('RGB'), (j % 2 * 1232, j // 2 * 815))
    sheet.save(out / 'inlet.webp', quality=84, method=6)
    for k in ('night', 'kitty'):  # the pictures on the wall
        webp(f'wall-{k}', here / f'frame-{k}.jpg', 1040, 780, 90)
    # The left monitor: the logo of The Landlord, Hang On, Kitty! with and without its title, Nightreign
    webp('landlord-logo', here / 'glass-landlord.jpg', 1440, 810, 93)
    for lang in ('fr', 'en'):
        webp(f'kitty-{lang}', here / f'glass0-{lang}.jpg', 1440, 810, 91)
        webp(f'kitty-title-{lang}', here / f'glass0-title-{lang}.png', 1440, 810, 90)
    webp('nightreign', here / 'nightreign.png', 1280, 720, 91)
    # Behind the cards, and the logo of Hang On, Kitty!
    webp('nightreign-back', here / 'nightreign.png', 1280, 720, 91, crop=(0, 172, 1280, 720))
    webp('landlord-hero', repo / 'src/assets/projects/the-landlord/web-franchise.webp', 1240, 720, 92, crop=(445, 86, 1518, 675))
    webp('kitty-logo', here / 'hangon.png', 890, 700, 93)


def film(name, sources, graph, quality):
    """A silent film for a screen of the desk."""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *(x for f in sources for x in (*f[1:], '-i', str(public / f[0]))), '-an', '-filter_complex', graph,
                    '-c:v', 'libx264', '-profile:v', 'high', '-crf', str(quality), '-preset', 'slow', '-pix_fmt', 'yuv420p',
                    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', str(out / f'{name}.mp4')], check=True)


def kitty():
    """One swing on the thread, a little slower; its last moments melt into the first ones, so it turns without a cut."""
    film('kitty', [('media/projects/hang-on-kitty/city.mp4', '-ss', '5.35', '-t', '2.8')],
         '[0:v]setpts=1.6*(PTS-STARTPTS),scale=1280:-2,fps=30,split[a][b];[a]trim=0.6,setpts=PTS-STARTPTS[a1];[b]trim=0:0.6,setpts=PTS-STARTPTS[b1];[a1][b1]xfade=duration=0.6:offset=3.26', 27)


def landlord():
    """The whole trailer of The Landlord, light and silent. It starts where its logo is complete and still, the picture
    the monitor shows while it loads, and its last logo melts back into that first one."""
    film('landlord', [('media/trailer/the-landlord-film/trailer.mp4',)],
         '[0:v]scale=1280:720,fps=30,split[a][b];[a]trim=3.7:88.6,setpts=PTS-STARTPTS[a1];[b]trim=3.1:3.7,setpts=PTS-STARTPTS[b1];[a1][b1]xfade=duration=0.6:offset=84.3', 28)


# The MacBook shows these wallpapers of « Médias » in this order, `stay` seconds each: ON_MAC and STAY in
# src/data/studio.ts say the same thing to the page. The page itself plays the switch between them.
order, stay = ('matrix', 'nokron', 'shinjuku-neon', 'graphite'), 7


def wallpapers():
    graph = [f'[{k}:v]trim=0:{stay},setpts=PTS-STARTPTS,scale=960:602,fps=30,settb=AVTB[w{k}]' for k in range(len(order))]
    graph.append(''.join(f'[w{k}]' for k in range(len(order))) + f'concat=n={len(order)}:v=1')
    film('wallpapers', [(f'media/wallpapers/{w}.mp4',) for w in order], ';'.join(graph), 28)


if __name__ == '__main__':
    images()
    if 'images' not in sys.argv:
        with ThreadPoolExecutor(3) as pool:
            for done in [pool.submit(f) for f in (kitty, landlord, wallpapers)]:
                done.result()
    print(sum(f.stat().st_size for f in out.iterdir()) // 1024, 'Ko dans', out.relative_to(repo))
