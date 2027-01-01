// The few drawings the screens are made of.
export type Ctx = CanvasRenderingContext2D;
type Pic = CanvasImageSource & { width: number; height: number };

export function round(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient | null, stroke?: string, sw = 1) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.stroke(); }
}
export function label(c: Ctx, text: string | number, x: number, y: number, size: number, col = '#fff', weight = 450, spacing = 0) {
  c.fillStyle = col;
  c.font = `${weight} ${size}px Outfit, sans-serif`;
  c.letterSpacing = `${spacing}px`;
  c.fillText(String(text), x, y);
  c.letterSpacing = '0px';
}
/** A picture that covers a box, cut to its corners. */
export function cover(c: Ctx, im: Pic, x: number, y: number, w: number, h: number, r = 0) {
  const iw = (im as unknown as HTMLVideoElement).videoWidth || im.width, ih = (im as unknown as HTMLVideoElement).videoHeight || im.height;
  const f = Math.max(w / iw, h / ih);
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.clip();
  c.drawImage(im, x + (w - iw * f) / 2, y + (h - ih * f) / 2, iw * f, ih * f);
  c.restore();
}
export function gradient(c: Ctx, x: number, y: number, u: number, v: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a));
  return g;
}
export function glow(c: Ctx, x: number, y: number, r: number, col: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, `${col.slice(0, 7)}00`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function arrow(c: Ctx, x: number, y: number, s: number, color: string) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = Math.max(4, s / 8);
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x, y + s);
  c.lineTo(x + s, y);
  c.lineTo(x, y);
  c.moveTo(x + s, y);
  c.lineTo(x + s, y + s);
  c.stroke();
  c.restore();
}
