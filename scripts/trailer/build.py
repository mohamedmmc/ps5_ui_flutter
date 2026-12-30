#!/usr/bin/env python3
"""Renders a game trailer (the « Nouvelle partie » cinematic) from an edit file: scripts/trailer/<slug>.json.

Picture: every shot is cut from footage (previews/footage/<take>.mp4, git-ignored, or any video of the project with
« file »), a still (« image ») with a slow camera move, phones floating over a blurred backdrop (« phones »), or the
logo card (« logo »); shots are framed, pushed in and graded, then joined at 30 fps with cuts or cross-dissolves
(« xfade »). Sound: the music edited on its bars, the narration placed line by line (lightly compressed, a touch of
presence), the music level ridden smoothly with ramps (no ducking), one measured gain to -17 LUFS and a transparent
peak limiter. Out: public/media/trailer/<slug>/trailer.mp4 (1600x900), trailer-sd.mp4 (960x540) and poster.webp, and
the subtitles and on-screen cards in the narration manifest (public/media/voice/en/<slug>.json, field « trailer »).

Usage (from the project root):
  python3 scripts/trailer/build.py hang-on-kitty           the trailer, published into public/
  python3 scripts/trailer/build.py the-landlord --preview  a draft in previews/ only (works without music)
  python3 scripts/trailer/build.py the-landlord --preview --sound  the same pictures as the last draft, only the sound again
Needs ffmpeg, Pillow, the footage, the narration (scripts/voice/generate.mjs) and the score.
"""
import json, os, shutil, subprocess, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
PREVIEW = '--preview' in sys.argv
SOUND = PREVIEW and '--sound' in sys.argv
slug = ARGS[0] if ARGS else 'hang-on-kitty'
E = json.load(open(os.path.join(ROOT, 'scripts/trailer', f'{slug}.json')))
# 60 fps out: 60 fps footage plays as filmed; 30 fps recordings keep their own cadence (no invented frames).
FPS = int(E.get('fps', 60))
W, H = E['size']
DUR = E['duration']
FOOT = os.path.join(ROOT, 'previews/footage')
WORK = os.path.join(ROOT, 'previews/trailer-build', slug)
OUT = os.path.join(ROOT, 'public/media/trailer', slug)
VOICE = os.path.join(ROOT, 'public/media/voice/en', slug)
MANIFEST = os.path.join(ROOT, 'public/media/voice/en', f'{slug}.json')
# « voiceFrom »: a voice kept out of public/ until the film is ready (a folder with its clips and voice.json); publishing
# the trailer copies it into public/.
PUBLIC_VOICE, PUBLIC_MANIFEST = VOICE, MANIFEST
if E.get('voiceFrom'):
    VOICE = os.path.join(ROOT, E['voiceFrom'])
    MANIFEST = os.path.join(VOICE, 'voice.json')
os.makedirs(WORK, exist_ok=True)


def ff(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], check=True)


def probe(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                        '-of', 'csv=p=0', path], capture_output=True, text=True, check=True)
    w, h = r.stdout.strip().split(',')[:2]
    return int(w), int(h)


def media(s):
    """The source of a shot and whether it is a still."""
    if 'take' in s:
        return os.path.join(FOOT, f"{s['take']}.mp4"), False
    if 'file' in s:
        return os.path.join(ROOT, s['file']), False
    return os.path.join(ROOT, s['image']), True


def source_input(path, still, start, length):
    if still:
        return ['-loop', '1', '-framerate', str(FPS), '-t', f'{length + 0.5:.3f}', '-i', path]
    return ['-ss', f'{max(0.0, start):.3f}', '-t', f'{length + 0.5:.3f}', '-i', path]


# ---------------------------------------------------------------- picture
SOFT = "curves=all='0/0 0.4/0.35 1/0.62',eq=saturation=1.18"
GRADES = {
    'night': 'eq=contrast=1.06:saturation=1.1:gamma=0.97,vignette=angle=PI/6',                       # neon city
    'cold': 'eq=contrast=1.12:brightness=-0.04:saturation=0.9,colorbalance=bs=0.08:bm=0.03,vignette=angle=PI/4',
    'warm': 'eq=contrast=1.03:saturation=1.04,colorbalance=rs=0.02:bs=-0.02:rm=0.01:bm=-0.01,vignette=angle=PI/7',
    'dim': 'eq=brightness=-0.24:saturation=0.75,gblur=sigma=5,vignette=angle=PI/4',                 # behind a card
    'none': 'null',
}
GRADE = E.get('grade', 'night')


def base_crop(iw, ih, cx, cy):
    """The largest W:H region of the source, centred on (cx, cy)."""
    if iw / ih > W / H:
        bh, bw = ih, ih * W / H
    else:
        bw, bh = iw, iw * H / W
    x = min(max(cx * iw - bw / 2, 0), iw - bw)
    y = min(max(cy * ih - bh / 2, 0), ih - bh)
    return bw, bh, x, y


def framing(s, n, iw, ih):
    """Crop / scale / slow push-in to W x H. zoom is relative to the largest W:H region of the source."""
    z = float(s.get('zoom', 1.0))
    cx, cy = float(s.get('cx', 0.5)), float(s.get('cy', 0.5))
    push = float(s.get('push', 0))
    bw, bh, bx, by = base_crop(iw, ih, cx, cy)
    if not push:
        cw, ch = bw / z, bh / z
        x = min(max(cx * iw - cw / 2, 0), iw - cw)
        y = min(max(cy * ih - ch / 2, 0), ih - ch)
        return f'crop={cw:.0f}:{ch:.0f}:{x:.0f}:{y:.0f},scale={W}:{H}:flags=lanczos'
    # zoompan on a 2x copy of the region (half-pixel steps: a push without judder).
    ccx, ccy = (cx * iw - bx) / bw, (cy * ih - by) / bh
    zexpr = f'{z}*(1+{push}*on/{max(1, n - 1)})'
    xexpr = f'max(0,min(iw-iw/({zexpr}),{ccx}*iw-iw/({zexpr})/2))'
    yexpr = f'max(0,min(ih-ih/({zexpr}),{ccy}*ih-ih/({zexpr})/2))'
    return (f'crop={bw:.0f}:{bh:.0f}:{bx:.0f}:{by:.0f},scale={2 * W}:{2 * H}:flags=lanczos,'
            f"zoompan=z='{zexpr}':x='{xexpr}':y='{yexpr}':d=1:s={W}x{H}:fps={FPS}")


def finish(s, dur, lead):
    """Grade and fades; « lead » is the part of the clip before its cut point (the dissolve into it)."""
    vf = [GRADES[s.get('grade', GRADE)]]
    if s.get('soft'):  # strobing footage: the whites are held back, so no zone flashes more than three times a second
        vf.append(SOFT)
    if s.get('fadeIn'):
        vf.append(f"fade=t=in:st=0:d={s['fadeIn']}")
    if s.get('fadeOut'):
        vf.append(f"fade=t=out:st={dur - s['fadeOut']:.3f}:d={s['fadeOut']}")
    # Video range and square pixels whatever the take (frames captured as JPEG are full range).
    vf.append('scale=out_range=tv,format=yuv420p,setsar=1')
    return vf


def encode(out, n):
    return ['-frames:v', str(n), '-r', str(FPS), '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', out]


def phone_frame(sw, sh, b=14, r=58, pad=90):
    """A phone body around a sw x sh screen, with a soft shadow; the screen is a transparent hole."""
    fw, fh = sw + 2 * b + 2 * pad, sh + 2 * b + 2 * pad
    shadow = Image.new('RGBA', (fw, fh), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([pad + 10, pad + 30, pad + sw + 2 * b - 10, pad + sh + 2 * b + 30], radius=r, fill=(0, 0, 0, 160))
    shadow = shadow.filter(ImageFilter.GaussianBlur(36))
    body = Image.new('RGBA', (fw, fh), (0, 0, 0, 0))
    ImageDraw.Draw(body).rounded_rectangle([pad, pad, pad + sw + 2 * b, pad + sh + 2 * b], radius=r, fill=(14, 16, 20, 255), outline=(78, 84, 94, 255), width=2)
    im = Image.alpha_composite(shadow, body)
    hole = Image.new('L', (fw, fh), 0)
    ImageDraw.Draw(hole).rounded_rectangle([pad + b, pad + b, pad + b + sw, pad + b + sh], radius=r - b, fill=255)
    im.putalpha(ImageChops.subtract(im.getchannel('A'), hole))
    path = os.path.join(WORK, f'phone-{sw}x{sh}.png')
    im.save(path)
    return path, fw, fh, b + pad


def render_phones(i, s, n, lead):
    """One or two phones over a blurred, dimmed backdrop (still, unless « drift » asks for a slow rise in px)."""
    out = os.path.join(WORK, f'shot{i:02d}.mp4')
    dur = n / FPS
    phones = s['phones']
    sh = 700 if len(phones) == 1 else 640
    inputs, g = [], []
    bg_path, bg_still = media({'image': s['bg']} if 'bg' in s else {'image': phones[0]['image']})
    inputs += source_input(bg_path, bg_still, 0, dur)
    bw_, bh_ = probe(bg_path)
    g.append(f"[0:v]fps={FPS},{framing({'zoom': 1.15}, n, bw_, bh_)},gblur=sigma=26,eq=brightness=-0.22:saturation=0.75[bg0]")
    gap = 70
    for j, ph in enumerate(phones):
        path, still = media(ph)
        iw, ih = probe(path)
        sw = round(sh * iw / ih / 2) * 2
        speed = float(ph.get('speed', 1))
        inputs += source_input(path, still, float(ph.get('in', 0)) - lead * speed, dur * speed)
        frame, fw, fh, inset = phone_frame(sw, sh)
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{dur + 0.5:.3f}', '-i', frame]
        k = 1 + 2 * j
        total_w = sum(round(sh * probe(media(p)[0])[0] / probe(media(p)[0])[1]) for p in phones) + gap * (len(phones) - 1)
        left = W / 2 - total_w / 2 + sum(round(sh * probe(media(p)[0])[0] / probe(media(p)[0])[1]) + gap for p in phones[:j])
        x = round(left - inset)
        y0 = round(H / 2 - fh / 2 + 6)
        amp = float(s.get('drift', 0))  # phones hold still unless the edit asks for a drift
        drift = f'{amp}*cos(PI/2*min(t/{dur:.3f},1))'
        g.append(f"[{k}:v]setpts=(PTS-STARTPTS)/{speed},fps={FPS},scale={sw}:{sh}:flags=lanczos,setsar=1[c{j}]")
        g.append(f"[{k + 1}:v]format=rgba[f{j}]")
        g.append(f"[bg{j}][c{j}]overlay=x={x + inset}:y='{y0 + inset}+{drift}':eval=frame[s{j}]")
        g.append(f"[s{j}][f{j}]overlay=x={x}:y='{y0}+{drift}':eval=frame[bg{j + 1}]")
    g.append(f"[bg{len(phones)}]{','.join(finish(s, dur, lead))}[v]")
    ff(*inputs, '-filter_complex', ';'.join(g), '-map', '[v]', *encode(out, n))
    return out


def render_logo(i, s, n):
    """The logo, fading in on a plain backdrop, without moving."""
    out = os.path.join(WORK, f'shot{i:02d}.mp4')
    dur = n / FPS
    raw = Image.open(os.path.join(ROOT, s['logo']))
    has_alpha = raw.mode in ('RGBA', 'LA') or 'transparency' in raw.info
    src = raw.convert('RGBA')
    if not has_alpha:
        # A logo drawn on white: make the white transparent so it sits on the backdrop.
        px = src.load()
        for yy in range(src.height):
            for xx in range(src.width):
                r_, g_, b_, a_ = px[xx, yy]
                if r_ > 235 and g_ > 235 and b_ > 235:
                    px[xx, yy] = (r_, g_, b_, 0)
    size = int(s.get('logoSize', 260))
    src.thumbnail((size, size), Image.LANCZOS)
    logo = os.path.join(WORK, f'logo{i:02d}.png')
    src.save(logo)
    x = (W - src.width) // 2
    y = int(H * float(s.get('logoY', 0.36)) - src.height / 2)
    g = (f"[1:v]format=rgba,fade=t=in:st={s.get('logoIn', 0.4)}:d=1.4:alpha=1[l];"
         f"[0:v][l]overlay=x={x}:y={y},{','.join(finish(s, dur, 0))}[v]")
    ff('-f', 'lavfi', '-i', f"color=c={s.get('bg', '#f6f3ec')}:s={W}x{H}:r={FPS}:d={dur + 0.5:.3f}",
       '-loop', '1', '-framerate', str(FPS), '-t', f'{dur + 0.5:.3f}', '-i', logo,
       '-filter_complex', g, '-map', '[v]', *encode(out, n))
    return out


def render_shot(i, s, n, lead):
    # A shot is rendered again only when its description, length or the grade change.
    out = os.path.join(WORK, f'shot{i:02d}.mp4')
    key = json.dumps([s, n, round(lead, 4), GRADE, W, H, GRADES], sort_keys=True)
    keyf = out + '.key'
    if os.path.exists(out) and os.path.exists(keyf) and open(keyf).read() == key:
        return out
    path = render_shot_now(i, s, n, lead)
    open(keyf, 'w').write(key)
    return path


def render_shot_now(i, s, n, lead):
    out = os.path.join(WORK, f'shot{i:02d}.mp4')
    dur = n / FPS
    if s.get('black'):
        ff('-f', 'lavfi', '-i', f'color=c=black:s={W}x{H}:r={FPS}', *encode(out, n))
        return out
    if 'phones' in s:
        return render_phones(i, s, n, lead)
    if 'logo' in s:
        return render_logo(i, s, n)
    path, still = media(s)
    iw, ih = probe(path)
    speed = float(s.get('speed', 1))
    src = source_input(path, still, float(s.get('in', 0)) - lead * speed, dur * speed)
    if s.get('overlay'):
        # The HTML layer of the game (logo, menu), captured as a transparent PNG, laid back over the canvas footage.
        g = (f"[0:v]setpts=(PTS-STARTPTS)/{speed},fps={FPS}[v0];[1:v]format=rgba,scale={iw}:{ih}[o];"
             f"[v0][o]overlay=0:0,{framing(s, n, iw, ih)},{','.join(finish(s, dur, lead))}[v]")
        ff(*src, '-loop', '1', '-framerate', str(FPS), '-t', f'{dur + 0.5:.3f}', '-i', os.path.join(ROOT, s['overlay']),
           '-filter_complex', g, '-map', '[v]', *encode(out, n))
        return out
    vf = [f'setpts=(PTS-STARTPTS)/{speed}', f'fps={FPS}', framing(s, n, iw, ih), *finish(s, dur, lead)]
    ff(*src, '-vf', ','.join(vf), *encode(out, n))
    return out


def slams(src, items):
    """« titles »: transparent PNGs laid over the finished picture (path, t0, t1, width and centre in fractions of the
    frame). « slam » drops the word in from a larger size in a tenth of a second, « fade » fades it in; both cut out."""
    out = os.path.join(WORK, 'picture-titles.mp4')
    inputs, g, prev = ['-i', src], [], '0:v'
    for k, it in enumerate(items):
        t0, t1 = float(it['t0']), float(it['t1'])
        w = round(W * float(it.get('w', 0.4)) / 2) * 2
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{t1 - t0:.3f}', '-i', os.path.join(ROOT, it['png'])]
        z = "(1+0.55*pow(max(0,1-t/0.12),2))" if it.get('in', 'slam') == 'slam' else '1'
        fx = f"fade=t=in:st=0:d={it.get('d', 0.5)}:alpha=1," if it.get('in') == 'fade' else ''
        g.append(f"[{k + 1}:v]format=rgba,{fx}scale=w='{w}*{z}':h=-1:eval=frame:flags=bicubic,setpts=PTS-STARTPTS+{t0:.4f}/TB[t{k}]")
        g.append(f"[{prev}][t{k}]overlay=x='{float(it.get('x', 0.5))}*W-w/2':y='{float(it.get('y', 0.5))}*H-h/2':eval=frame:eof_action=pass:enable='between(t,{t0:.4f},{t1 - 0.5 / FPS:.4f})'[p{k}]")
        prev = f'p{k}'
    ff(*inputs, '-filter_complex', ';'.join(g), '-map', f'[{prev}]', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium',
       '-pix_fmt', 'yuv420p', '-r', str(FPS), out)
    return out


shots = [] if SOUND else E['shots']
files, spans = [], []
for i, s in enumerate(shots):
    t1 = shots[i + 1]['t'] if i + 1 < len(shots) else DUR
    d_in = float(s.get('xfade', 0)) if i else 0.0
    d_out = float(shots[i + 1].get('xfade', 0)) if i + 1 < len(shots) else 0.0
    start, end = s['t'] - d_in / 2, t1 + d_out / 2  # a dissolve is centred on the cut point
    n = round(end * FPS) - round(start * FPS)          # frame-exact: the cuts land where the edit says
    files.append(render_shot(i, s, n, d_in / 2))
    spans.append((start, d_in))
    print(f"shot {i:2d}  {s['t']:6.2f}s  {t1 - s['t']:5.2f}s  {'~' if d_in else '|'}  {s.get('take') or s.get('file') or s.get('image') or ('phones' if 'phones' in s else 'logo' if 'logo' in s else 'black')}  {s.get('_', '')}")
picture = os.path.join(WORK, 'picture.mp4')
if SOUND:
    pass
elif not any(d for _, d in spans):
    with open(os.path.join(WORK, 'shots.txt'), 'w') as f:
        f.writelines(f"file '{p}'\n" for p in files)
    ff('-f', 'concat', '-safe', '0', '-i', os.path.join(WORK, 'shots.txt'), '-c', 'copy', picture)
else:
    inputs, g = [], []
    for k, p in enumerate(files):
        inputs += ['-i', p]
        # One range tag, square pixels and one timebase for every shot (a black or logo shot has no range tag, the takes
        # do; a cut (concat) hands on the 1/1000000 timebase, a dissolve wants both sides alike).
        g.append(f'[{k}:v]settb=AVTB,fps={FPS},scale=out_range=tv,format=yuv420p,setsar=1,setparams=range=tv,settb=AVTB[i{k}]')
    prev = 'i0'
    for k in range(1, len(files)):
        start, d = spans[k]
        if d:
            g.append(f'[{prev}][i{k}]xfade=transition=fade:duration={d}:offset={round(start * FPS) / FPS:.4f}[a{k}]')
        else:
            g.append(f'[{prev}][i{k}]concat=n=2:v=1:a=0[a{k}]')
        prev = f'a{k}'
    ff(*inputs, '-filter_complex', ';'.join(g), '-map', f'[{prev}]', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium',
       '-pix_fmt', 'yuv420p', '-r', str(FPS), picture)


if E.get('titles') and not SOUND:
    picture = slams(picture, E['titles'])


# ---------------------------------------------------------------- sound
M = E.get('music')
manifest = json.load(open(MANIFEST))
clips = {s['scene']: s for s in manifest['segments']}
used = sorted({v['clip'] for v in E['voice']})
inputs = ['-i', os.path.join(ROOT, M['file'])] if M else []
first_voice = 1 if M else 0
for c in used:
    inputs += ['-i', os.path.join(VOICE, clips[c]['audio'])]
first_sfx = first_voice + len(used)
for x in E.get('sfx', []):
    inputs += ['-i', os.path.join(ROOT, x['file'])]
FMT = 'aformat=sample_rates=48000:channel_layouts=stereo'


def ramp_expr(points):
    """Piecewise-linear level in dB over time -> an ffmpeg expression of t."""
    e = f'{points[-1][1]}'
    for (t0, v0), (t1, v1) in reversed(list(zip(points, points[1:]))):
        seg = f'({v0}+({v1}-({v0}))*(t-{t0})/({t1}-{t0}))' if t1 > t0 else f'{v1}'
        e = f'if(lt(t,{t1}),{seg},{e})'
    return f'if(lt(t,{points[0][0]}),{points[0][1]},{e})'


g, beds = [], []
if M:
    mus = []
    for k, seg in enumerate(M['segments']):
        length = seg['end'] - seg['src']
        fx = [f"atrim=start={seg['src']}:end={seg['end']}", 'asetpts=PTS-STARTPTS', FMT]
        # Fades longer than a click guard are equal-power (quarter sine): two overlapping segments cross-fade
        # without a dip or a bump in loudness.
        curve = lambda d: ':curve=qsin' if d >= 0.1 else ''
        if seg.get('fadeIn'):
            fx.append(f"afade=t=in:d={seg['fadeIn']}{curve(seg['fadeIn'])}")
        if seg.get('fadeOut'):
            fx.append(f"afade=t=out:st={length - seg['fadeOut']:.3f}:d={seg['fadeOut']}{curve(seg['fadeOut'])}")
        fx.append(f"adelay={round(seg['at'] * 1000)}:all=1")
        g.append(f"[0:a]{','.join(fx)}[m{k}]")
        mus.append(f'[m{k}]')
    # The music bus: summed, a dip around 2.2 kHz to leave room for the voice, then the level ride. The ride reads the
    # time of each frame, and amix can hand out frames without a timestamp once a segment has ended (seen with a
    # 48 kHz score): the timestamps are rebuilt from the sample count first.
    g.append(f"{''.join(mus)}amix=inputs={len(mus)}:normalize=0,asetpts=N/SR/TB,equalizer=f=2200:t=o:w=2:g={M.get('dip', -5)},"
             f"volume='pow(10,({ramp_expr(M['level'])})/20)':eval=frame[mus]")
    beds.append('[mus]')
    b = M.get('bed')
    if b:
        g.append(f"[0:a]atrim=start={b['src']}:end={b['end']},asetpts=PTS-STARTPTS,{FMT},lowpass=f={b['lowpass']},{b.get('reverb', 'anull')},volume={b['gain']}dB,"
                 f"afade=t=in:d={b['fadeIn']}:curve=qsin,afade=t=out:st={b['end'] - b['src'] - b['fadeOut']:.3f}:d={b['fadeOut']}:curve=qsin,"
                 f"adelay={round(b['at'] * 1000)}:all=1[bed]")
        beds.append('[bed]')
if E.get('sfx'):
    # « sfx »: the sounds of the game, each cut from its file (in, dur), placed (at) and levelled (gain, dB).
    fxs = []
    for j, x in enumerate(E['sfx']):
        d = float(x['dur'])
        g.append(f"[{first_sfx + j}:a]atrim=start={x.get('in', 0)}:duration={d},asetpts=PTS-STARTPTS,{FMT},afade=t=in:d=0.004,"
                 f"afade=t=out:st={max(0, d - x.get('fadeOut', 0.05)):.3f}:d={x.get('fadeOut', 0.05)},volume={x.get('gain', 0)}dB,adelay={round(x['at'] * 1000)}:all=1[x{j}]")
        fxs.append(f'[x{j}]')
    g.append(f"{''.join(fxs)}amix=inputs={len(fxs)}:normalize=0[sfx]")
    beds.append('[sfx]')
vo = []
for j, v in enumerate(E['voice']):
    idx = used.index(v['clip']) + first_voice
    a, z = float(v.get('in', 0)), float(v.get('out', clips[v['clip']]['duration'] + 0.15))
    g.append(f"[{idx}:a]atrim=start={a}:end={z},asetpts=PTS-STARTPTS,{FMT},afade=t=in:d=0.008,"
             f"afade=t=out:st={z - a - 0.025:.3f}:d=0.025,adelay={round(v['at'] * 1000)}:all=1[v{j}]")
    vo.append(f'[v{j}]')
g.append(f"{''.join(vo)}amix=inputs={len(vo)}:normalize=0,highpass=f=80,"
         f"acompressor=threshold=0.08:ratio=3:attack=8:release=180:makeup=1.5,equalizer=f=3200:t=o:w=1.2:g=2[vox]")
if beds:
    # A gentle bus compressor (slow attack and release): the music's own jumps (a note after a rest, a lift after a
    # breath) come out rounder, without pumping. Not for a score written on the picture (« mixed »): its jumps are meant.
    squeeze = 'anull' if M and M.get('mixed') else 'acompressor=threshold=0.08:ratio=2.5:attack=60:release=700:knee=6:makeup=1'
    g.append(f"{''.join(beds)}amix=inputs={len(beds)}:normalize=0,"
             f"{squeeze},apad,atrim=end={DUR},asplit=2[mbus][mstems]")
    g.append('[vox]asplit=2[vox1][vstem]')
    g.append(f'[mbus][vox1]amix=inputs=2:normalize=0,apad,atrim=end={DUR}[mix]')
    g.append(f'[vstem]apad,atrim=end={DUR}[vstems]')
    stems = ['-map', '[mstems]', '-c:a', 'pcm_s24le', os.path.join(WORK, 'stem-music.wav'),
             '-map', '[vstems]', '-c:a', 'pcm_s24le', os.path.join(WORK, 'stem-voice.wav')]
else:
    g.append(f'[vox]apad,atrim=end={DUR}[mix]')
    stems = []
premix = os.path.join(WORK, 'premix.wav')
ff(*inputs, '-filter_complex', ';'.join(g), '-map', '[mix]', '-c:a', 'pcm_s24le', premix, *stems)
# Loudness: one measured gain to -17 LUFS (a web video next to the site's own sounds), then a transparent peak limiter
# at -1.5 dB for the few transients the gain pushes over: the level itself never moves (no pumping).
TARGET = -17
meas = subprocess.run(['ffmpeg', '-hide_banner', '-i', premix, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                      capture_output=True, text=True).stderr
st = json.loads(meas[meas.rindex('{'):meas.rindex('}') + 1])
gain = TARGET - float(st['input_i'])
mix = os.path.join(WORK, 'mix.wav')
ff('-i', premix, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=4:release=80:level=false,aresample=48000',
   '-c:a', 'pcm_s24le', mix)
print(f"loudness {st['input_i']} LUFS, gain {gain:+.1f} dB -> {TARGET} LUFS (input true peak {st['input_tp']} dB, limited at -1.5)")


# ---------------------------------------------------------------- deliverables
if PREVIEW:
    dst = os.path.join(ROOT, 'previews', f'{slug}-preview.mp4')
    if SOUND:
        new = dst.replace('.mp4', '-sound.mp4')
        ff('-i', dst, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', new)
        os.replace(new, dst)
    else:
        ff('-i', picture, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22',
           '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', dst)
    print(f'preview: {os.path.relpath(dst, ROOT)}  {os.path.getsize(dst) / 1e6:.1f} MB (nothing published)')
    sys.exit(0)
os.makedirs(OUT, exist_ok=True)
ff('-i', picture, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21',
   '-maxrate', '4.5M', '-bufsize', '9M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
   '-movflags', '+faststart', '-shortest', os.path.join(OUT, 'trailer.mp4'))
ff('-i', picture, '-i', mix, '-map', '0:v', '-map', '1:a', '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libx264',
   '-preset', 'slow', '-crf', '24', '-maxrate', '1.8M', '-bufsize', '3.6M', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
   '-b:a', '128k', '-movflags', '+faststart', '-shortest', os.path.join(OUT, 'trailer-sd.mp4'))
ff('-ss', str(E.get('poster', 42.4)), '-i', picture, '-frames:v', '1', '-vf', 'scale=1280:-2', os.path.join(WORK, 'poster.png'))
subprocess.run(['cwebp', '-quiet', '-q', '80', os.path.join(WORK, 'poster.png'), '-o', os.path.join(OUT, 'poster.webp')], check=True)

# Subtitles (each line of the narration, in both languages) and the on-screen cards, for the cinematic.
cues = []
for v in E['voice']:
    a, z = float(v.get('in', 0)), float(v.get('out', clips[v['clip']]['duration']))
    seg = clips[v['clip']]
    if v.get('cues'):
        # Phrases with the time each word is said (seconds from the start of the clip), for the subtitles lit word by word.
        for q in v['cues']:
            cue = {'t0': round(v['at'] + q['t0'], 2), 't1': round(v['at'] + q['t1'], 2), 'en': q['en'], 'fr': q['fr']}
            if q.get('at'):
                cue['at'] = {k: [round(v['at'] + x, 2) for x in q['at'][k]] for k in ('en', 'fr')}
            cues.append(cue)
        continue
    cues.append({'t0': round(v['at'], 2), 't1': round(v['at'] + z - a + 0.15, 2), 'en': v.get('en', seg['text']), 'fr': v.get('fr', seg.get('fr', ''))})
manifest['trailer'] = {
    'video': f'/media/trailer/{slug}/trailer.mp4', 'videoSd': f'/media/trailer/{slug}/trailer-sd.mp4',
    'poster': f'/media/trailer/{slug}/poster.webp', 'duration': DUR, 'cues': cues, 'cards': E['cards'],
    'credits': E.get('credits', {'en': 'Voice: ElevenLabs · Music: Suno', 'fr': 'Voix : ElevenLabs · Musique : Suno'}),
}
manifest.pop('music', None)
if VOICE != PUBLIC_VOICE:
    os.makedirs(PUBLIC_VOICE, exist_ok=True)
    for seg in manifest['segments']:
        shutil.copy(os.path.join(VOICE, seg['audio']), PUBLIC_VOICE)
json.dump(manifest, open(PUBLIC_MANIFEST, 'w'), ensure_ascii=False)
for name in ('trailer.mp4', 'trailer-sd.mp4', 'poster.webp'):
    p = os.path.join(OUT, name)
    print(f'{os.path.relpath(p, ROOT)}  {os.path.getsize(p) / 1e6:.1f} MB')
shutil.copy(os.path.join(OUT, 'trailer.mp4'), os.path.join(ROOT, 'previews', f'{slug}-trailer.mp4'))
