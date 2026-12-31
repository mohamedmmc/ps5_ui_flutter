import sys, glob, os
from PIL import Image, ImageDraw
D = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 384
F = sorted(glob.glob(D + '/[0-9]*.jpg')); M = open(D + '/marks.txt').read().split('\n') if os.path.exists(D + '/marks.txt') else [''] * len(F)
H = W * 9 // 16; C = 5; R = 6
for k in range(0, len(F), C * R):
    s = Image.new('RGB', (C * W, R * (H + 26)), '#111'); d = ImageDraw.Draw(s)
    for i, f in enumerate(F[k:k + C * R]):
        x, y = i % C * W, i // C * (H + 26); s.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (x, y))
        t = M[k + i] if k + i < len(M) else ''; d.text((x + 3, y + H + 1), t[:62].encode('latin-1', 'replace').decode('latin-1'), fill='#fff'); d.text((x + 3, y + H + 12), t[62:124].encode('latin-1', 'replace').decode('latin-1'), fill='#fc6')
    s.crop((0, 0, C * W, ((min(len(F) - k, C * R) + C - 1) // C) * (H + 26))).save(f'{D}-p{k // (C * R)}.jpg', quality=85)
