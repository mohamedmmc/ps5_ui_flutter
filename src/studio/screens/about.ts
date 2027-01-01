// The right monitor: who this is. Its words follow the language of the page, and a click opens « À propos ».
import { D, loadPic, t } from '../core/dom';
import { arrow, gradient, label, round } from '../core/paint';
import { ABOUT, brush, canvases } from './canvases';

export async function drawAbout() {
  const c = brush(ABOUT), { width: W, height: H } = canvases[ABOUT], photo = await loadPic(D.files.portrait).catch(() => null);
  c.fillStyle = '#131124';
  c.fillRect(0, 0, W, H);
  if (photo) c.drawImage(photo, 715, 0, 807, (807 * photo.height) / photo.width);
  c.fillStyle = gradient(c, 510, 250, 1144, 365, '#131124', '#231629e8', '#43253900');
  c.fillRect(0, 0, W, H);
  c.fillStyle = gradient(c, 505, 500, 505, 810, '#04051b00', '#100818a6');
  c.fillRect(0, 0, W, H);
  // The mark, as in the header
  c.strokeStyle = '#ffd8ae';
  c.lineWidth = 5;
  for (const [r, from, to] of [[34, 0, Math.PI * 2], [22, -Math.PI / 2, Math.PI]]) { c.beginPath(); c.arc(114, 130, r, from, to); c.stroke(); }
  round(c, 83, 98, 16, 16, 8, '#ffd59f');
  label(c, 'MMC', 175, 147, 48, '#ffe9ce', 470, 6);
  const [first, last] = [D.me.name.replace(/ \S+$/, ''), D.me.name.split(' ').at(-1)!];
  label(c, first, 76, 324, 116, '#fff8f7', 540, -4);
  label(c, last, 76, 453, 140, '#fff8f7', 540, -5);
  c.font = '540 140px Outfit';
  c.letterSpacing = '-5px';
  const end = 76 + c.measureText(last).width;
  c.letterSpacing = '0px';
  round(c, end + 14, 428, 26, 26, 13, '#ffac77');
  label(c, D.me.role, 81, 552, 49, '#ffeadd', 400, -0.5);
  c.font = '480 46px Outfit';
  const w = Math.round(c.measureText(t.nav.about).width) + 140;
  round(c, 77, 611, w, 103, 52, '#ffddbc');
  label(c, t.nav.about, 117, 679, 46, '#170f1a', 480, -1);
  arrow(c, 77 + w - 72, 648, 30, '#170f1a');
}
