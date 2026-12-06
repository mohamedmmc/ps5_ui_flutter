// Notepad, and the « À propos de Windows » box (winver) that carries the fan-made notice.
import { flagSvg } from '../icons';
import type { Ctx } from '../types';
import type { WM } from '../wm';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function openNotepad(wm: WM, ctx: Ctx, o: { id?: string; title?: string; text?: string } = {}) {
  const { S } = ctx;
  const name = o.title ?? (ctx.D.lang === 'fr' ? 'Sans titre' : 'Untitled');
  return wm.open({
    id: o.id ?? `notepad-${Date.now()}`,
    title: `${name} - ${S.notepad}`,
    icon: 'notepad',
    width: 620,
    height: 460,
    minWidth: 280,
    cls: 'xw-notepad',
    build: (body) => {
      body.innerHTML = `
        <div class="xw-menu">${[S.file, S.edit, S.format, S.view, S.helpMenu].map((m) => `<span>${esc(m)}</span>`).join('')}</div>
        <textarea class="xnp" spellcheck="false" aria-label="${esc(name)}"></textarea>`;
      const ta = body.querySelector('textarea') as HTMLTextAreaElement;
      ta.value = o.text ?? '';
      // Notepad's old tricks: F5 types the time and date, a file starting with .LOG gets stamped on opening
      const stamp = () => new Date().toLocaleString(ctx.D.lang, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).replace(',', '');
      if (ta.value.startsWith('.LOG')) ta.value += `\n${stamp()}\n`;
      ta.addEventListener('keydown', (e) => {
        if (e.key !== 'F5') return;
        e.preventDefault();
        const a = ta.selectionStart, b = ta.selectionEnd;
        ta.setRangeText(stamp(), a, b, 'end');
      });
    },
  });
}

export function openReadme(wm: WM, ctx: Ctx) {
  const { D, S } = ctx;
  const landlord = ctx.bySlug('the-landlord');
  return openNotepad(wm, ctx, {
    id: 'readme',
    title: S.readme,
    text: S.readmeText({
      name: D.person.name,
      role: D.person.role,
      location: D.person.location,
      available: D.person.available,
      users: landlord?.metric?.value ?? '146 000+',
      projects: D.projects.length,
      email: D.person.email,
      linkedin: D.person.linkedin,
    }),
  });
}

export function openAbout(wm: WM, ctx: Ctx) {
  const { S, D } = ctx;
  return wm.open({
    id: 'about',
    title: S.about,
    icon: 'computer',
    dialog: true,
    width: Math.min(440, innerWidth - 24),
    build: (body, win) => {
      body.classList.add('xab');
      body.innerHTML = `
        <div class="xab-band">${flagSvg('ab', 'xab-flag')}<div class="xab-w"><small>Microsoft<sup>®</sup></small><b>Windows</b><i>xp</i><em>${esc(S.edition)}</em></div></div>
        <div class="xab-txt"><p></p><p class="xab-lic">${esc(S.licensedTo)}<br><b>${esc(D.profiles.find((p) => p.id === ctx.profile)?.label ?? '')}</b><br>${esc(D.person.name)}</p>
        <p class="xab-mem">${esc(S.memory)} ${D.projects.length * 4096} Ko</p></div>
        <div class="xmb-btns"><button type="button" class="xbtn" autofocus>${esc(S.ok)}</button></div>`;
      (body.querySelector('.xab-txt p') as HTMLElement).textContent = S.aboutText;
      (body.querySelector('.xbtn') as HTMLElement).addEventListener('click', () => win.close());
    },
  });
}

/** The text files of the hidden folder. */
export function openNote(wm: WM, ctx: Ctx, which: string) {
  const fr = ctx.D.lang === 'fr';
  const notes: Record<string, [string, string]> = fr
    ? {
        next: ['prochain-systeme.txt', 'Chut… Après la console et Windows XP, le troisième système de ce portfolio\nest arrivé : Mac OS X Leopard (2007). Il est sur le disque M:, et dans le\nmenu de démarrage. Changez l’année de l’horloge pour 2007 : vous y serez.\n\nVous avez trouvé le dossier caché : bravo, vous savez cocher\n« Afficher les fichiers et dossiers cachés ». Un vrai.'],
        credits: ['credits.txt', 'Windows XP Édition MMC\n=====================\n\nHommage fan-made, non affilié à Microsoft.\nWindows, Windows XP, Internet Explorer, Windows Media Player, MSN Messenger\net Outlook Express sont des marques de Microsoft Corporation ; Winamp, Nero\net LimeWire appartiennent à leurs propriétaires.\n\nTout est recréé pour ce site : icônes en SVG, fonds d’écran peints, sons\nsynthétisés en direct (Web Audio), aucun fichier d’origine.\n\nConçu et codé par Mohamed Melek Chtourou. Site statique Astro.'],
      }
    : {
        next: ['next-system.txt', 'Shh… After the console and Windows XP, the third system of this portfolio\nhas arrived: Mac OS X Leopard (2007). It is on drive M:, and in the boot\nmenu. Set the clock’s year to 2007: you will be there.\n\nYou found the hidden folder: well done, you know how to tick\n“Show hidden files and folders”. A true one.'],
        credits: ['credits.txt', 'Windows XP MMC Edition\n======================\n\nFan-made tribute, not affiliated with Microsoft.\nWindows, Windows XP, Internet Explorer, Windows Media Player, MSN Messenger\nand Outlook Express are trademarks of Microsoft Corporation; Winamp, Nero\nand LimeWire belong to their owners.\n\nEverything is recreated for this site: SVG icons, painted wallpapers, sounds\nsynthesized live (Web Audio), no original file.\n\nDesigned and coded by Mohamed Melek Chtourou. Static Astro site.'],
      };
  const n = notes[which] ?? notes.credits;
  return openNotepad(wm, ctx, { id: `note-${which}`, title: n[0], text: n[1] });
}
