# The three lines no bubble shows, on the family's paper notes: only for the version posted on social networks.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import glob, sys
f = sys.argv[1]
for n, t, s, r in (('n1', 'OKAY. EVERYBODY GRAB A LIMB.', 50, 1.2), ('n2', 'GRANDPA’S PENSION WON’T CASH ITSELF.', 50, 1), ('n3', 'SAME TIME NEXT MONTH?', 44, -2)):
    F = ImageFont.truetype(f, s); w = int(F.getlength(t)); W, H = w + 48, int(s * 1.62); a = Image.new('RGBA', (W + 80, H + 90), (0, 0, 0, 0)); d = ImageDraw.Draw(a); d.rectangle((40, 40, 40 + W, 40 + H), fill=(255, 255, 255, 255)); d.text((64, 40 + H / 2), t, font=F, fill=(216, 32, 26, 255), anchor='lm')
    a = a.rotate(r, Image.BICUBIC, expand=True); sh = Image.new('RGBA', a.size, (20, 12, 30, 0)); sh.putalpha(a.getchannel('A').point(lambda v: v // 2)); o = Image.new('RGBA', a.size, (0, 0, 0, 0)); o.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)), (0, 10)); o.alpha_composite(a); o.save(f'{n}.png')
