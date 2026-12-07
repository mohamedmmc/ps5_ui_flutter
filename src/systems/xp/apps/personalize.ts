// Vista's and 7's Personalization, a Control Panel page as on the real ones. Vista lists its settings (window colour,
// desktop background, screen saver, sounds, mouse pointers, display settings); 7 shows its themes, then four tiles.
// Window Color and Appearance: the edition's colours, transparency, colour intensity, and the advanced dialog where
// Aero or Basic is chosen. Desktop Background: the version's real pictures, the projects' animated ones. Every
// change shows at once and is undone by Cancel, as on the real ones. The choices come from edition.ts.
import { iconImg } from '../icons';
import { getLook, setLook, swatch } from '../looks';
import { getSet, onSet, type LookState } from '../settings';
import type { Ctx } from '../types';
import { esc } from '../util';
import { WALLPAPERS } from '../wallpaper';
import { ED, era, tr } from '../win';
import type { Win, WM } from '../wm';
import { currentWall, openResolution, openSaver, pickSwatch, savers, swatches, wallOptions, wallThumb, type LookPage, type WallOption } from './display';
import { pane, paneLink } from './project';
import { sheet } from './settings';

type Page = 'home' | 'color' | 'background';
type L = { fr: string; en: string };
const l = (fr: string, en = fr): L => ({ fr, en });
const A = ED.appearance;

/** Aero's look panel: Personalization, on the page asked for; the screen saver and the resolution are dialogs. */
export function openLook(wm: WM, ctx: Ctx, page: LookPage) {
  if (page === 'saver') return openSaver(wm, ctx);
  if (page === 'resolution') return openResolution(wm, ctx);
  return openPersonalize(wm, ctx, page === 'wallpaper' ? 'background' : page === 'wincolor' ? 'color' : 'home');
}

const T = {
  title: l('Personnalisation', 'Personalization'),
  cp: l('Panneau de configuration', 'Control Panel'),
  ap: l('Apparence et personnalisation', 'Appearance and Personalization'),
  homeH: era({ xp: l('Personnaliser l’apparence et les sons', 'Personalize appearance and sounds'), seven: l('Modifier les effets visuels et les sons de votre ordinateur', 'Change the visuals and sounds on your computer') }),
  homeP: l('Cliquez sur un thème pour modifier simultanément l’arrière-plan du Bureau, la couleur de la fenêtre, les sons et l’écran de veille.', 'Click a theme to change the desktop background, window color, sounds, and screen saver all at once.'),
  aero: l('Thèmes Aero', 'Aero Themes'),
  basic: l('Thèmes de base et à contraste élevé', 'Basic and High Contrast Themes'),
  colorT: era({ xp: l('Couleur et apparence des fenêtres', 'Window Color and Appearance'), seven: l('Couleur et apparence de la fenêtre', 'Window Color and Appearance') }),
  colorH: era({ xp: l('Couleur et apparence des fenêtres', 'Window Color and Appearance'), seven: l('Modifier la couleur de vos bordures de fenêtres, du menu Démarrer et de la barre des tâches', 'Change the color of your window borders, Start menu, and taskbar') }),
  colorP: l('Choisissez une des couleurs disponibles : les fenêtres, le menu Démarrer et la barre des tâches la prennent aussitôt.', 'Pick one of the available colors: windows, the Start menu and the taskbar take it at once.'),
  current: l('Couleur actuelle :', 'Current color:'),
  glass: l('Activer la transparence', 'Enable transparency'),
  intensity: l('Intensité des couleurs :', 'Color intensity:'),
  adv: era({ xp: l('Ouvrir les propriétés de l’apparence classique pour plus d’options de couleur', 'Open classic appearance properties for more color options'), seven: l('Paramètres d’apparence avancés…', 'Advanced appearance settings…') }),
  advT: era({ xp: l('Paramètres d’apparence', 'Appearance Settings'), seven: l('Couleur et apparence de la fenêtre', 'Window Color and Appearance') }),
  scheme: l('Jeu de couleurs :', 'Color scheme:'),
  bgT: l('Arrière-plan du Bureau', 'Desktop Background'),
  bgH: era({ xp: l('Choisir un arrière-plan du Bureau', 'Choose a desktop background'), seven: l('Choisir l’arrière-plan de votre Bureau', 'Choose your desktop background') }),
  bgP: l('Cliquez sur une image pour en faire l’arrière-plan de votre Bureau.', 'Click a picture to make it your desktop background.'),
  where: l('Emplacement de l’image :', 'Picture location:'),
  groups: { windows: l('Arrière-plans du Bureau Windows', 'Windows Desktop Backgrounds'), projects: l('Fonds animés des projets', 'Projects’ animated backgrounds'), mine: l('Images', 'Pictures') } as Record<WallOption['group'], L>,
  ok: era({ xp: l('OK'), seven: l('Enregistrer les modifications', 'Save changes') }),
  cancel: l('Annuler', 'Cancel'),
  sounds: l('Sons', 'Sounds'),
  soundsDef: l('Windows par défaut', 'Windows Default'),
  saver: l('Écran de veille', 'Screen Saver'),
  tasks: l('Tâches', 'Tasks'),
  see: l('Voir aussi', 'See also'),
  cpHome: l('Page d’accueil du panneau de configuration', 'Control Panel Home'),
  mouse: l('Modifier les pointeurs de la souris', 'Change mouse pointers'),
  pic: l('Modifier votre image de compte', 'Change your account picture'),
  display: l('Affichage', 'Display'),
  taskbar: l('Barre des tâches et menu Démarrer', 'Taskbar and Start Menu'),
};

/** Vista's list: each setting, what it does, where it leads. */
const ITEMS: { icon: string; title: L; text: L; to: string }[] = [
  { icon: 'appearance', title: T.colorT, text: l('Ajustez la couleur et le style de vos fenêtres.', 'Fine-tune the color and style of your windows.'), to: 'page:color' },
  { icon: 'image', title: T.bgT, text: l('Choisissez parmi les arrière-plans disponibles ou les fonds animés des projets pour décorer le Bureau.', 'Choose from available backgrounds or the projects’ animated ones to decorate the desktop.'), to: 'page:background' },
  { icon: 'desktopIcon', title: T.saver, text: l('Modifiez votre écran de veille ou ajustez le délai de son apparition.', 'Change your screen saver or adjust when it displays.'), to: 'saver' },
  { icon: 'sound', title: T.sounds, text: l('Modifiez les sons émis lors d’événements, de l’ouverture d’un programme à la réception d’un message.', 'Change which sounds are heard when you do everything from opening a program to getting a message.'), to: 'sounds' },
  { icon: 'mouse', title: l('Pointeurs de la souris', 'Mouse Pointers'), text: l('Choisissez un autre pointeur de souris, et sa vitesse.', 'Pick a different mouse pointer, and its speed.'), to: 'mouse' },
  { icon: 'computer', title: l('Paramètres d’affichage', 'Display Settings'), text: l('Ajustez la résolution de l’écran, qui détermine la taille des éléments affichés.', 'Adjust your monitor resolution, which changes the view so more or fewer items fit on the screen.'), to: 'resolution' },
];

function openPersonalize(wm: WM, ctx: Ctx, start: Page) {
  const had = wm.get('personalize') as (Win & { go?: (p: Page) => void }) | undefined;
  if (had) { had.go?.(start); wm.focus(had); return had; }
  const fr = ctx.D.lang === 'fr';
  const t = (x: L) => tr(x, fr);
  // 7's themes whose pictures this copy has
  const themes = (A.themes ?? []).map((th) => ({ ...th, wall: th.walls.find((w) => WALLPAPERS[w]) ?? '' })).filter((th) => th.wall);

  return wm.open({
    id: 'personalize',
    title: t(T.title),
    icon: 'appearance',
    width: 780,
    height: 560,
    minWidth: 380,
    cls: 'xw-app xw-pz',
    build: (body, win) => {
      body.innerHTML = `<div class="pz-addr">${iconImg('control', 16)}<nav class="pz-crumbs" aria-label="${esc(t(T.cp))}"></nav></div>
        <div class="xw-split"><aside class="xtp">${pane(t(T.tasks), (themes.length ? paneLink('control', t(T.cpHome), 'data-open="control"') : '') + paneLink('mouse', t(T.mouse), 'data-open="mouse"') + paneLink('users', t(T.pic), 'data-open="users"'))}${pane(t(T.see), paneLink('computer', t(T.display), 'data-open="resolution"') + paneLink('taskbarProps', t(T.taskbar), 'data-open="taskbarprops"'))}</aside><div class="xw-doc pz" data-main></div></div>`;
      const main = body.querySelector('[data-main]') as HTMLElement;
      const crumbs = body.querySelector('.pz-crumbs') as HTMLElement;
      let page: Page = 'home';
      // what a page changed live, put back unless saved
      let snap: { look: LookState; wall: string } | null = null;
      const revert = () => { if (!snap) return; setLook(snap.look); if (currentWall(ctx) !== snap.wall) ctx.setWallpaper(snap.wall); snap = null; };

      const crumb = (label: string, to?: string) => to ? `<button type="button" data-crumb="${to}">${esc(label)}</button>` : `<b>${esc(label)}</b>`;
      const paintCrumbs = () => {
        const sub = page === 'color' ? t(T.colorT) : page === 'background' ? t(T.bgT) : '';
        crumbs.innerHTML = [crumb(t(T.cp), 'control'), crumb(t(T.ap), 'control'), crumb(t(T.title), sub ? 'page:home' : undefined), ...(sub ? [crumb(sub)] : [])].join('<i>›</i>');
      };

      const home = () => {
        const look = getLook();
        const wall = currentWall(ctx);
        if (!themes.length) {
          return `<h1>${esc(t(T.homeH))}</h1><ul class="pz-list">${ITEMS.map((it) => `<li><button type="button" class="pz-item" data-open="${it.to}">${iconImg(it.icon, 48)}<span><b>${esc(t(it.title))}</b><small>${esc(t(it.text))}</small></span></button></li>`).join('')}</ul>`;
        }
        const tile = (attrs: string, bg: string, color: string, label: string, on: boolean) =>
          `<button type="button" class="pz-th${on ? ' on' : ''}" ${attrs} aria-pressed="${on}"><span class="pz-th-p" style="background:${esc(bg)}"><i style="background:${esc(color)}"></i></span><span class="pz-th-l">${esc(label)}</span></button>`;
        const aero = themes.map((th) => tile(`data-theme="${th.id}"`, wallThumb(ctx, th.wall), swatch(th.color).color, t(th.label), look.style !== 'basic' && th.walls.includes(wall) && look.color === th.color)).join('');
        const basic = tile('data-basic', wallThumb(ctx, themes[0].wall), '#b9d1ea', t(A.styles[1].label), look.style === 'basic');
        const saverName = savers(ctx).find(([v]) => v === getSet().saver)?.[1] ?? '';
        const wallName = wallOptions(ctx).find((o) => o.id === wall)?.label ?? '';
        const foot = (to: string, pic: string, title: string, sub: string) => `<button type="button" class="pz-ft" data-open="${to}"><span class="pz-ft-p">${pic}</span><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
        return `<h1>${esc(t(T.homeH))}</h1><p class="pz-p">${esc(t(T.homeP))}</p>
          <div class="pz-gal"><h2>${esc(t(T.aero))} (${themes.length})</h2><div class="pz-ths">${aero}</div><h2>${esc(t(T.basic))} (1)</h2><div class="pz-ths">${basic}</div></div>
          <div class="pz-foot">${foot('page:background', `<i style="background:${esc(wallThumb(ctx, wall))}"></i>`, t(T.bgT), wallName)}${foot('page:color', `<i class="pz-ft-c" style="background:${look.style === 'basic' ? '#b9d1ea' : esc(swatch(look.color).color)}"></i>`, t(era({ xp: T.colorT, seven: l('Couleur de la fenêtre', 'Window Color') })), look.style === 'basic' ? t(A.styles[1].label) : t(swatch(look.color).label))}${foot('sounds', iconImg('sound', 40), t(T.sounds), t(T.soundsDef))}${foot('saver', iconImg('desktopIcon', 40), t(T.saver), saverName)}</div>`;
      };

      const color = () => {
        const k = getLook();
        return `<h1>${esc(t(T.colorH))}</h1><p class="pz-p">${esc(t(T.colorP))}</p>
          ${swatches(ctx, k.color, 'pz-sw')}
          <p class="pz-cur">${esc(t(T.current))} <b data-cur>${esc(t(swatch(k.color).label))}</b></p>
          <label class="xchk"><input type="checkbox" data-glass${k.glass ? ' checked' : ''}> ${esc(t(T.glass))}</label>
          <label class="pz-int">${esc(t(T.intensity))} <input type="range" min="12" max="95" value="${Math.round(k.intensity * 100)}" data-int${k.glass ? '' : ' disabled'}></label>
          <p><button type="button" class="pz-a" data-x="adv">${esc(t(T.adv))}</button></p>
          <div class="pz-btns"><button type="button" class="xbtn" data-x="save">${esc(t(T.ok))}</button><button type="button" class="xbtn" data-x="cancel">${esc(t(T.cancel))}</button></div>`;
      };

      let group: WallOption['group'] = 'windows';
      const background = () => {
        const opts = wallOptions(ctx);
        const cur = currentWall(ctx);
        const groups = [...new Set(opts.map((o) => o.group))];
        return `<h1>${esc(t(T.bgH))}</h1><p class="pz-p">${esc(t(T.bgP))}</p>
          <label class="pz-where">${esc(t(T.where))} <select data-grp>${groups.map((g) => `<option value="${g}"${g === group ? ' selected' : ''}>${esc(t(T.groups[g]))}</option>`).join('')}</select></label>
          <div class="pz-walls" role="listbox" aria-label="${esc(t(T.bgT))}">${opts.filter((o) => o.group === group).map((o) => `<button type="button" class="pz-wall${o.id === cur ? ' on' : ''}" role="option" aria-selected="${o.id === cur}" data-wall="${esc(o.id)}" title="${esc(o.label)}"><i style="background:${esc(o.thumb)}"></i><span>${esc(o.label)}</span></button>`).join('')}</div>
          <div class="pz-btns"><button type="button" class="xbtn" data-x="save">${esc(t(T.ok))}</button><button type="button" class="xbtn" data-x="cancel">${esc(t(T.cancel))}</button></div>`;
      };

      const go = (p: Page) => {
        if (p !== page) revert();
        // Basic has no colours of its own: as on the real ones, its window colour is the advanced dialog
        if (p === 'color' && getLook().style === 'basic') { advanced(); p = 'home'; }
        page = p;
        if (p !== 'home' && !snap) snap = { look: getLook(), wall: currentWall(ctx) };
        if (p === 'background') group = wallOptions(ctx).find((o) => o.id === currentWall(ctx))?.group ?? 'windows';
        main.innerHTML = p === 'color' ? color() : p === 'background' ? background() : home();
        main.scrollTop = 0;
        paintCrumbs();
      };
      (win as Win & { go?: (p: Page) => void }).go = go;

      const advanced = () => sheet(wm, ctx, {
        id: 'appearance-adv', title: t(T.advT), icon: 'appearance', width: 400, height: 380,
        tabs: [fr ? 'Apparence' : 'Appearance'],
        panes: [`<div class="xdp-mon"><div class="xdp-scr" data-scr><div class="xdp-win"><i></i><b></b></div></div><div class="xdp-base"></div></div><label class="xfield-l">${esc(t(T.scheme))}</label><ul class="xlist" role="listbox">${A.styles.map((s) => `<li role="option" tabindex="0" data-style="${s.id}"${s.id === getLook().style ? ' class="sel" aria-selected="true"' : ''}>${esc(t(s.label))}</li>`).join('')}</ul>`],
        init: (b) => {
          const scr = b.querySelector<HTMLElement>('[data-scr]');
          if (scr) scr.style.background = wallThumb(ctx, currentWall(ctx));
          b.addEventListener('click', (e) => {
            const li = (e.target as HTMLElement).closest<HTMLElement>('[data-style]');
            if (li) b.querySelectorAll('[data-style]').forEach((x) => { x.classList.toggle('sel', x === li); x.setAttribute('aria-selected', String(x === li)); });
          });
        },
        collect: (b) => { const s = b.querySelector<HTMLElement>('[data-style].sel')?.dataset.style; if (s) setLook({ style: s }); },
      });

      body.addEventListener('click', (e) => {
        const el = e.target as HTMLElement;
        const to = el.closest<HTMLElement>('[data-open], [data-crumb]');
        if (to) {
          const v = to.dataset.open ?? to.dataset.crumb!;
          if (v.startsWith('page:')) go(v.slice(5) as Page);
          else { revert(); if (page !== 'home') go('home'); ctx.open(v); }
          return;
        }
        const x = el.closest<HTMLElement>('[data-x]')?.dataset.x;
        if (x === 'save') { snap = null; go('home'); return; }
        if (x === 'cancel') { go('home'); return; }
        if (x === 'adv') { advanced(); return; }
        const c = el.closest<HTMLElement>('[data-c]')?.dataset.c;
        if (c) {
          setLook({ color: c });
          pickSwatch(main, c);
          (main.querySelector('[data-cur]') as HTMLElement).textContent = t(swatch(c).label);
          return;
        }
        const w = el.closest<HTMLElement>('[data-wall]');
        if (w) {
          ctx.setWallpaper(w.dataset.wall!);
          main.querySelectorAll('[data-wall]').forEach((b) => { b.classList.toggle('on', b === w); b.setAttribute('aria-selected', String(b === w)); });
          return;
        }
        const th = themes.find((x) => x.id === el.closest<HTMLElement>('[data-theme]')?.dataset.theme);
        if (th) { ctx.setWallpaper(th.wall); setLook({ style: A.def.style, color: th.color }); go('home'); return; }
        if (el.closest('[data-basic]')) { setLook({ style: A.styles[1].id }); go('home'); }
      });
      main.addEventListener('input', (e) => {
        const el = e.target as HTMLInputElement;
        if ('int' in el.dataset) setLook({ intensity: Number(el.value) / 100 });
      });
      main.addEventListener('change', (e) => {
        const el = e.target as HTMLInputElement | HTMLSelectElement;
        if ('glass' in el.dataset) {
          setLook({ glass: (el as HTMLInputElement).checked });
          (main.querySelector('[data-int]') as HTMLInputElement).disabled = !(el as HTMLInputElement).checked;
        }
        if ('grp' in el.dataset) { group = el.value as WallOption['group']; main.innerHTML = background(); }
      });
      // the advanced dialog, the screen saver dialog: the home page shows what they changed
      const off = onSet((_, ch) => { if (page === 'home' && ('looks' in ch || 'saver' in ch)) main.innerHTML = home(); });
      // a preview is not a choice: leaving the page (or closing) puts back what was there
      addEventListener('pagehide', revert);
      win.opts.onClose = () => { off(); revert(); removeEventListener('pagehide', revert); };
      go(start);
    },
  });
}
