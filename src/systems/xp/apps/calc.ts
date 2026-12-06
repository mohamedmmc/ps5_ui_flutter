// Calculatrice: standard and scientific views, memory keys, the keyboard. Immediate execution, like the original.
import type { Ctx } from '../types';
import type { WM } from '../wm';

export function openCalc(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  let sci = false;
  let disp = '0';
  let acc: number | null = null;
  let op: string | null = null;
  let fresh = true;
  let mem = 0;
  const fmt = (n: number) => {
    if (!isFinite(n)) return fr ? 'Division par zéro impossible.' : 'Cannot divide by zero.';
    const s = String(Number(n.toPrecision(15)));
    return fr ? s.replace('.', ',') : s;
  };
  const num = () => Number(disp.replace(',', '.')) || 0;
  const apply = (a: number, b: number, o: string) => (o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? a / b : o === '^' ? Math.pow(a, b) : b);
  const fact = (n: number) => { if (n < 0 || n > 170 || !Number.isInteger(n)) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };

  return wm.open({
    id: 'calc',
    title: fr ? 'Calculatrice' : 'Calculator',
    icon: 'calc',
    width: 260,
    height: 300,
    resizable: false,
    cls: 'xw-calc',
    build: (body, win) => {
      const render = () => {
        const sciKeys = [['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['x^y', '^'], ['x²', 'sq'], ['x³', 'cube'], ['ln', 'ln'], ['log', 'log'], ['n!', 'fact'], ['pi', 'pi']];
        body.innerHTML = `
          <div class="xw-menu xp-menubar"><button type="button" data-view>${fr ? 'Affichage' : 'View'} : ${sci ? (fr ? 'Scientifique' : 'Scientific') : 'Standard'}</button><span>${fr ? 'Édition' : 'Edit'}</span><span>?</span></div>
          <div class="xcalc${sci ? ' sci' : ''}">
            <div class="xcalc-d" data-d></div>
            <div class="xcalc-top"><span class="xcalc-m" data-m></span><button type="button" data-k="back">${fr ? 'Retour arrière' : 'Backspace'}</button><button type="button" data-k="ce">CE</button><button type="button" data-k="c">C</button></div>
            <div class="xcalc-body">
              ${sci ? `<div class="xcalc-sci">${sciKeys.map(([l, k]) => `<button type="button" data-k="${k}" class="fn">${l}</button>`).join('')}</div>` : ''}
              <div class="xcalc-mem">${['MC', 'MR', 'MS', 'M+'].map((k) => `<button type="button" data-k="${k}" class="mem">${k}</button>`).join('')}</div>
              <div class="xcalc-keys">${['7', '8', '9', '/', 'sqrt', '4', '5', '6', '*', '%', '1', '2', '3', '-', '1/x', '0', '+/-', fr ? ',' : '.', '+', '='].map((k) => `<button type="button" data-k="${k}" class="${/[0-9]/.test(k) || k === ',' || k === '.' || k === '+/-' ? 'n' : 'op'}">${k === 'sqrt' ? 'sqrt' : k}</button>`).join('')}</div>
            </div>
          </div>`;
        paint();
        requestAnimationFrame(() => { win.el.style.width = sci ? '420px' : '260px'; win.el.style.height = 'auto'; });
      };
      const paint = () => { (body.querySelector('[data-d]') as HTMLElement).textContent = disp; (body.querySelector('[data-m]') as HTMLElement).textContent = mem ? 'M' : ''; };
      const key = (k: string) => {
        if (/^[0-9]$/.test(k)) { disp = fresh || disp === '0' ? k : disp.length < 32 ? disp + k : disp; fresh = false; }
        else if (k === ',' || k === '.') { if (fresh) { disp = '0'; fresh = false; } if (!/[.,]/.test(disp)) disp += fr ? ',' : '.'; }
        else if (k === 'back') { if (!fresh) disp = disp.length > 1 ? disp.slice(0, -1) : '0'; }
        else if (k === 'ce') { disp = '0'; fresh = true; }
        else if (k === 'c') { disp = '0'; acc = null; op = null; fresh = true; }
        else if (k === '+/-') disp = fmt(-num());
        else if (['+', '-', '*', '/', '^'].includes(k)) { if (acc !== null && op && !fresh) { acc = apply(acc, num(), op); disp = fmt(acc); } else acc = num(); op = k; fresh = true; }
        else if (k === '=') { if (acc !== null && op) { const r = apply(acc, num(), op); disp = fmt(r); acc = null; op = null; fresh = true; } }
        else if (k === 'sqrt') { disp = fmt(Math.sqrt(num())); fresh = true; }
        else if (k === '%') { disp = fmt(((acc ?? 0) * num()) / 100); fresh = true; }
        else if (k === '1/x') { disp = fmt(1 / num()); fresh = true; }
        else if (k === 'sq') { disp = fmt(num() ** 2); fresh = true; }
        else if (k === 'cube') { disp = fmt(num() ** 3); fresh = true; }
        else if (k === 'sin' || k === 'cos' || k === 'tan') { disp = fmt(Math[k]((num() * Math.PI) / 180)); fresh = true; }
        else if (k === 'ln') { disp = fmt(Math.log(num())); fresh = true; }
        else if (k === 'log') { disp = fmt(Math.log10(num())); fresh = true; }
        else if (k === 'fact') { disp = fmt(fact(num())); fresh = true; }
        else if (k === 'pi') { disp = fmt(Math.PI); fresh = true; }
        else if (k === 'MC') mem = 0;
        else if (k === 'MR') { disp = fmt(mem); fresh = true; }
        else if (k === 'MS') { mem = num(); fresh = true; }
        else if (k === 'M+') { mem += num(); fresh = true; }
        paint();
      };
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        if (t.closest('[data-view]')) { sci = !sci; render(); return; }
        const k = t.closest<HTMLElement>('[data-k]')?.dataset.k;
        if (k) key(k);
      });
      win.el.addEventListener('keydown', (e) => {
        const map: Record<string, string> = { Enter: '=', '=': '=', Backspace: 'back', Escape: 'c', Delete: 'ce', '@': 'sqrt', r: '1/x' };
        const k = map[e.key] ?? (/^[0-9+\-*/.,%^]$/.test(e.key) ? (e.key === '.' || e.key === ',' ? (fr ? ',' : '.') : e.key) : '');
        if (k) { e.preventDefault(); key(k); }
      });
      render();
      setTimeout(() => win.el.focus(), 50);
    },
  });
}
