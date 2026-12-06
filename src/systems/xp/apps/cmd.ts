// Invite de commandes: a small cmd.exe. dir / cd / type over the projects, whoami, cv, contact, start <program>,
// ver, color, tree, ping, cls, exit… and the forbidden ones (format c:, del system32) that end in a blue screen.
import type { Ctx } from '../types';
import { findProject } from '../util';
import { resolveCommand } from './control';
import type { WM } from '../wm';

export function openCmd(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const HOME = 'C:\\Documents and Settings\\Mohamed';
  let cwd = HOME;
  let proj: string | null = null;
  const hist: string[] = [];
  let hpos = 0;
  const T = fr
    ? {
        banner: 'Microsoft Windows XP [version 5.1.2600] · Édition MMC\n(C) Copyright 1985-2001 Microsoft Corp. · hommage fan-made\n\nTapez HELP pour la liste des commandes.\n',
        help: `Commandes disponibles :
  HELP       Affiche cette aide
  DIR        Liste les projets (ou le contenu du projet courant)
  CD <nom>   Entre dans un projet (CD .. pour remonter)
  TYPE       Affiche le fichier LISEZMOI du projet courant
  OPEN       Ouvre le projet courant dans une fenêtre
  WHOAMI     Qui est Mohamed
  CV         Ouvre le CV
  CONTACT    Les moyens de contact
  START <x>  Lance un programme (winamp, msn, iexplore, winmine, sol…)
  TREE       Arborescence des projets
  PING       Teste la connexion au site
  VER        Version de Windows
  COLOR 0A   Le vert des films de hackers (COLOR 07 pour revenir)
  CLS        Efface l’écran
  EXIT       Ferme l’invite de commandes`,
        notFound: (c: string) => `'${c}' n’est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.`,
        noDir: 'Le chemin d’accès spécifié est introuvable.',
        dirOf: (p: string) => ` Répertoire de ${p}\n`,
        files: (n: number) => `${String(n).padStart(16)} fichier(s)`,
        dirs: (n: number) => `${String(n).padStart(16)} Rép(s)   146 000 octets libres`,
        noProj: 'Aucun projet sélectionné. Tapez CD <nom> d’abord.',
        whoami: (s: string) => s,
      }
    : {
        banner: 'Microsoft Windows XP [Version 5.1.2600] · MMC Edition\n(C) Copyright 1985-2001 Microsoft Corp. · fan-made tribute\n\nType HELP for the list of commands.\n',
        help: `Available commands:
  HELP       Shows this help
  DIR        Lists the projects (or the current project)
  CD <name>  Enters a project (CD .. to go back)
  TYPE       Prints the current project's README
  OPEN       Opens the current project in a window
  WHOAMI     Who Mohamed is
  CV         Opens the résumé
  CONTACT    How to reach him
  START <x>  Launches a program (winamp, msn, iexplore, winmine, sol…)
  TREE       Project tree
  PING       Tests the connection to the site
  VER        Windows version
  COLOR 0A   Hacker-movie green (COLOR 07 to go back)
  CLS        Clears the screen
  EXIT       Closes the command prompt`,
        notFound: (c: string) => `'${c}' is not recognized as an internal or external command,\noperable program or batch file.`,
        noDir: 'The system cannot find the path specified.',
        dirOf: (p: string) => ` Directory of ${p}\n`,
        files: (n: number) => `${String(n).padStart(16)} File(s)`,
        dirs: (n: number) => `${String(n).padStart(16)} Dir(s)   146,000 bytes free`,
        noProj: 'No project selected. Type CD <name> first.',
        whoami: (s: string) => s,
      };

  return wm.open({
    id: 'cmd',
    title: 'C:\\WINDOWS\\system32\\cmd.exe',
    icon: 'cmd',
    width: 680,
    height: 420,
    minWidth: 300,
    cls: 'xw-cmd',
    build: (body, win) => {
      body.innerHTML = `<div class="xcmd" tabindex="0"><pre class="xcmd-out"></pre><div class="xcmd-line"><span class="xcmd-ps"></span><input class="xcmd-in" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="cmd"></div></div>`;
      const box = body.querySelector('.xcmd') as HTMLElement;
      const out = body.querySelector('.xcmd-out') as HTMLElement;
      const ps = body.querySelector('.xcmd-ps') as HTMLElement;
      const input = body.querySelector('.xcmd-in') as HTMLInputElement;
      const prompt = () => `${cwd}>`;
      const print = (s = '') => { out.textContent += `${s}\n`; box.scrollTop = box.scrollHeight; };
      const paint = () => { ps.textContent = prompt(); };
      print(T.banner);
      paint();
      box.addEventListener('pointerup', () => { if (!getSelection()?.toString()) input.focus(); });
      setTimeout(() => input.focus(), 60);

      const run = (line: string) => {
        print(`${prompt()}${line}`);
        const [c0, ...args] = line.trim().split(/\s+/);
        const cmd = (c0 || '').toLowerCase();
        const arg = args.join(' ');
        const current = proj ? ctx.bySlug(proj) : null;
        if (!cmd) return;
        if (/^(format|del|rd|rmdir|deltree)$/.test(cmd) && /c:|system32|windows|\*/i.test(arg)) {
          print(fr ? 'Suppression en cours…' : 'Deleting…');
          setTimeout(() => ctx.open('bsod'), 700);
          return;
        }
        switch (cmd) {
          case 'help': case '/?': case 'aide': print(T.help); break;
          case 'cls': out.textContent = ''; break;
          case 'exit': win.close(); break;
          case 'ver': print(`\nMicrosoft Windows XP [${fr ? 'version' : 'Version'} 5.1.2600] · ${ctx.S.edition}\n`); break;
          case 'winver': ctx.open('about'); break;
          case 'whoami': print(`${D.person.name}\n${D.person.role} · ${D.person.location} · ${D.person.available}\n\n${D.profile.bio.join('\n\n')}`); break;
          case 'cv': print(fr ? 'Ouverture du CV…' : 'Opening the résumé…'); ctx.open('cv'); break;
          case 'contact': print(`E-mail    : ${D.person.email}\nLinkedIn  : ${D.person.linkedin}\nGitHub    : ${D.person.github}\nWhatsApp  : ${D.person.whatsapp}\nMSN       : start msn`); break;
          case 'dir': {
            if (current) {
              print(T.dirOf(cwd));
              print(`${current.year}   <DIR>          ${fr ? 'captures' : 'screenshots'} (${current.gallery.length})`);
              print(`${current.year}   <DIR>          videos (${current.videos.length})`);
              print(`${current.year}            1 024 LISEZMOI.TXT`);
              print(`${current.year}            2 048 ${current.slug}.exe`);
              print(T.files(2));
              print(T.dirs(2));
            } else {
              const list = D.projects.filter((p) => !p.parent);
              print(T.dirOf(cwd));
              list.forEach((p) => print(`${p.year}   <DIR>          ${p.slug.padEnd(30)} ${p.name}`));
              print(T.files(0));
              print(T.dirs(list.length));
            }
            break;
          }
          case 'cd': case 'chdir': {
            if (!arg || arg === '.') { print(cwd); break; }
            if (arg === '..' || arg === '\\' || arg === '~') { proj = null; cwd = HOME; break; }
            const p = findProject(D.projects, arg);
            if (!p) { print(T.noDir); break; }
            proj = p.slug;
            cwd = `${HOME}\\${p.slug}`;
            break;
          }
          case 'type': case 'cat': case 'more': {
            if (!current) { print(T.noProj); break; }
            print(`${current.name.toUpperCase()}\n${'='.repeat(current.name.length)}\n${current.category} · ${current.year} · ${current.role}\n\n${current.summary}\n\n${current.highlights.map((h) => `- ${h}`).join('\n')}\n\nStack : ${current.tech.join(', ')}`);
            break;
          }
          case 'open': case 'start': {
            if (cmd === 'open' || !arg) {
              if (current) ctx.open(`project:${current.slug}`);
              else print(T.noProj);
              break;
            }
            const target = resolveCommand(ctx, arg);
            if (target) ctx.open(target);
            else print(T.notFound(arg));
            break;
          }
          case 'tree': {
            print(fr ? 'Structure du dossier' : 'Folder PATH listing');
            print(cwd);
            const games = D.projects.filter((p) => !p.parent);
            games.forEach((p, i) => {
              const last = i === games.length - 1;
              print(`${last ? '└───' : '├───'}${p.slug}`);
              p.dlc.forEach((d, k) => print(`${last ? '    ' : '│   '}${k === p.dlc.length - 1 ? '└───' : '├───'}${d}`));
            });
            break;
          }
          case 'ping': {
            const host = arg || 'mohamedmelekchtourou.com';
            print(`\n${fr ? 'Envoi d’une requête' : 'Pinging'} ${host} [92.222.73.12] ${fr ? 'avec 32 octets de données :' : 'with 32 bytes of data:'}\n`);
            let k = 0;
            const tick = () => {
              if (k++ >= 4) { print(`\n${fr ? 'Statistiques Ping pour' : 'Ping statistics for'} 92.222.73.12:\n    ${fr ? 'Paquets : envoyés = 4, reçus = 4, perdus = 0 (perte 0%)' : 'Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'}`); return; }
              print(`${fr ? 'Réponse de' : 'Reply from'} 92.222.73.12 : ${fr ? 'octets' : 'bytes'}=32 ${fr ? 'temps' : 'time'}=${12 + Math.floor(Math.random() * 9)} ms TTL=54`);
              setTimeout(tick, 500);
            };
            tick();
            break;
          }
          case 'color': box.classList.toggle('matrix', /^0?a$/i.test(arg)); break;
          case 'echo': print(arg); break;
          case 'date': print(new Date().toLocaleDateString(D.lang)); break;
          case 'time': print(new Date().toLocaleTimeString(D.lang)); break;
          case 'ipconfig': print(`\n${fr ? 'Configuration IP de Windows' : 'Windows IP Configuration'}\n\n   Hostname . . . . . . . . : mohamedmelekchtourou.com\n   IP Address. . . . . . . . : 92.222.73.12\n   DNS . . . . . . . . . . . : OVH\n`); break;
          default: {
            const target = resolveCommand(ctx, cmd);
            if (target && !target.startsWith('ie:')) { ctx.open(target); break; }
            print(T.notFound(c0));
          }
        }
        print();
      };

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const v = input.value;
          input.value = '';
          if (v.trim()) { hist.push(v); hpos = hist.length; }
          run(v);
          paint();
        } else if (e.key === 'ArrowUp') { e.preventDefault(); if (hpos > 0) input.value = hist[--hpos]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); input.value = hpos < hist.length - 1 ? hist[++hpos] : ((hpos = hist.length), ''); }
      });
    },
  });
}
