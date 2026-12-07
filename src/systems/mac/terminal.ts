// Terminal, in the manner of Big Sur: zsh at its prompt (user@host ~ %), the « Basic » profile (light or dark with the
// appearance). The disk it walks is the site: ~/Projects holds a folder per project with its README.md, ~/Documents the
// two CVs, /Applications the Mac's apps; `open` opens any of them in its window. The shell's own messages stay in English,
// as on every Mac; help and man speak the visitor's language.
import { isMuted } from '../../scripts/sound';
import { esc, type MCtx } from './types';

type Node = { dir?: Record<string, Node>; text?: string; open?: string };

export function openTerminal(c: MCtx) {
  const { S, D } = c;
  const fr = D.lang === 'fr';
  const had = c.wm.get('terminal');
  if (had) { c.wm.restore(had); return had; }
  const user = (D.person.name.split(' ')[0] || 'user').normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
  const host = 'MMC-Pro';
  const HOME = `/Users/${user}`;

  // ---------- the disk ----------
  const readme = (p: (typeof D.projects)[number]) => [
    `# ${p.name}`, '', p.tagline, '',
    ...[[S.role, p.role], [S.period, p.period], [S.status, p.state || p.status], [S.tech, p.tech.join(', ')]].filter((x) => x[1]).map(([k, v]) => `${k}: ${v}`),
    '', `open ~/Projects/${p.slug}`,
  ].join('\n');
  const apps: [string, string][] = [
    ['Contacts', 'profile'], ['Launchpad', 'launchpad'], ['Mail', 'mail'], ['Mission Control', 'missioncontrol'], ['Parallels Desktop', 'parallels'],
    ['Photos', 'photos'], ['PS Remote Play', 'remoteplay'], [S.preview, 'preview:cv'], [S.prefs, 'prefs'], ['Time Machine', 'timemachine'], ['TV', 'tv'],
  ];
  const ROOT: Node = { dir: {
    Applications: { open: 'finder:apps', dir: {
      ...Object.fromEntries(apps.map(([n, t]) => [`${n}.app`, { open: t }])),
      Utilities: { open: 'finder:utils', dir: { 'Terminal.app': { open: 'terminal' } } },
    } },
    Users: { dir: { [user]: { open: 'finder:hd', dir: {
      Desktop: { open: 'finder:desktop', dir: { 'CV.pdf': { open: 'preview:cv' }, 'Parallels Desktop.app': { open: 'parallels' }, 'PS Remote Play.app': { open: 'remoteplay' } } },
      Documents: { open: 'finder:docs', dir: { 'CV.pdf': { open: 'preview:cv' }, 'CV (ATS).pdf': { open: 'preview:cvAts' } } },
      Projects: { open: 'finder:projects', dir: Object.fromEntries(D.projects.map((p) => [p.slug, { open: `project:${p.slug}`, dir: { 'README.md': { text: readme(p), open: `project:${p.slug}` } } }])) },
      Pictures: { open: 'photos', dir: Object.fromEntries(D.wallpapers.map((w) => [`${w.id}.mp4`, { open: 'photos' }])) },
      '.zshrc': { text: `# ~/.zshrc\nexport PROMPT='%n@%m %1~ %# '\nalias projects='cd ~/Projects && ls'\nalias cv='open ~/Documents/CV.pdf'` },
    } } } },
  } };
  let cwd = HOME;
  const norm = (path: string) => {
    const abs = path.startsWith('/') ? path : path === '~' || path.startsWith('~/') ? HOME + path.slice(1) : `${cwd}/${path}`;
    const out: string[] = [];
    for (const part of abs.split('/')) { if (!part || part === '.') continue; if (part === '..') out.pop(); else out.push(part); }
    return `/${out.join('/')}`;
  };
  const nodeAt = (abs: string): Node | null => {
    let n: Node = ROOT;
    for (const part of abs.split('/').filter(Boolean)) { const next = n.dir?.[part]; if (!next) return null; n = next; }
    return n;
  };
  const base = () => (cwd === HOME ? '~' : cwd === '/' ? '/' : cwd.split('/').pop()!);
  const prompt = () => `${user}@${host} ${base()} %`;

  // ---------- the commands ----------
  const HELP = fr
    ? [['help', 'cette aide'], ['ls [-a] [-l] [dossier]', 'liste un dossier'], ['cd [dossier]', 'change de dossier'], ['pwd', 'dossier courant'], ['cat <fichier>', 'affiche un fichier (README.md)'], ['open <chemin|.>', 'ouvre un projet, le CV, une app, un dossier dans le Finder'], ['open -a <app>', 'ouvre une application'], ['say <texte>', 'le Mac le dit à voix haute'], ['whoami, sw_vers, uname, date, echo, history, clear, man, exit', '']]
    : [['help', 'this help'], ['ls [-a] [-l] [dir]', 'list a folder'], ['cd [dir]', 'change folder'], ['pwd', 'current folder'], ['cat <file>', 'print a file (README.md)'], ['open <path|.>', 'open a project, the CV, an app, a folder in the Finder'], ['open -a <app>', 'open an application'], ['say <text>', 'the Mac says it out loud'], ['whoami, sw_vers, uname, date, echo, history, clear, man, exit', '']];
  const MAN: Record<string, [string, string]> = {
    ls: ['list directory contents', 'liste le contenu d’un dossier'], cd: ['change the working directory', 'change le dossier de travail'],
    cat: ['concatenate and print files', 'concatène et affiche des fichiers'], open: ['open files, folders and applications', 'ouvre fichiers, dossiers et applications'],
    say: ['convert text to audible speech', 'transforme un texte en parole'], pwd: ['return working directory name', 'affiche le dossier de travail'],
    echo: ['write arguments to the standard output', 'écrit ses arguments'], date: ['display the date and time', 'affiche la date et l’heure'],
    whoami: ['display effective user id', 'affiche l’utilisateur'], uname: ['display information about the system', 'affiche le système'],
    sw_vers: ['print macOS version information', 'affiche la version de macOS'], clear: ['clear the terminal screen', 'efface l’écran'],
    history: ['list the commands typed', 'liste les commandes tapées'], exit: ['leave the shell', 'quitte le shell'],
  };
  const COMMANDS = ['help', 'ls', 'cd', 'pwd', 'cat', 'open', 'say', 'whoami', 'sw_vers', 'uname', 'date', 'echo', 'history', 'clear', 'man', 'exit', 'sudo', 'neofetch'];
  const history: string[] = [];
  let pass = 0; // sudo's password tries

  return c.wm.open({
    id: 'terminal', title: `${user} — -zsh — 80×24`, icon: 'terminal', app: S.terminal, appId: 'terminal', width: 640, height: 400, minW: 360, minH: 200, cls: 'bw-term',
    build: (body, win) => {
      body.innerHTML = `<div class="trm" role="log" aria-live="polite"><pre class="trm-out"></pre><label class="trm-line"><span class="trm-ps"></span><input class="trm-in" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${esc(S.terminal)}"></label></div>`;
      const box = body.querySelector('.trm') as HTMLElement;
      const out = body.querySelector('.trm-out') as HTMLElement;
      const ps = body.querySelector('.trm-ps') as HTMLElement;
      const input = body.querySelector('.trm-in') as HTMLInputElement;
      const print = (t = '') => { out.textContent += `${t}\n`; };
      const paintPrompt = () => { ps.textContent = pass ? 'Password:' : `${prompt()} `; input.type = pass ? 'password' : 'text'; };
      const fmtLogin = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      print(`Last login: ${fmtLogin.format(new Date(c.now().getTime() - 3.6e6)).replace(/,/g, '')} on ttys000`);
      print(fr ? 'Tapez « help » pour voir les commandes.' : 'Type “help” to see the commands.');
      paintPrompt();

      const ls = (args: string[]) => {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const targets = args.filter((a) => !a.startsWith('-'));
        for (const t of targets.length ? targets : ['.']) {
          const n = nodeAt(norm(t));
          if (!n) { print(`ls: ${t}: No such file or directory`); continue; }
          if (!n.dir) { print(t); continue; }
          if (targets.length > 1) print(`${t}:`);
          const names = Object.keys(n.dir).filter((k) => flags.includes('a') || !k.startsWith('.')).sort((a, b) => a.localeCompare(b));
          if (flags.includes('l')) names.forEach((k) => print(`${n.dir![k].dir ? 'drwxr-xr-x' : '-rw-r--r--'}  ${user}  staff  ${k}`));
          else if (names.length) print(names.map((k) => (n.dir![k].dir && !k.endsWith('.app') ? `${k}/` : k)).join('   '));
        }
      };
      const openPath = (args: string[]) => {
        if (args[0] === '-a') {
          const name = args.slice(1).join(' ').replace(/\.app$/i, '').toLowerCase();
          const app = apps.find(([n]) => n.toLowerCase() === name) ?? (name === 'terminal' ? ['Terminal', 'terminal'] : name === 'finder' ? ['Finder', 'finder:projects'] : null);
          if (!app) { print(`Unable to find application named '${args.slice(1).join(' ')}'`); return; }
          c.open(app[1]);
          return;
        }
        if (!args.length) { print('Usage: open [-a <application>] <file>'); return; }
        const t = args.join(' ');
        const n = nodeAt(norm(t));
        if (!n) { print(`The file ${norm(t)} does not exist.`); return; }
        c.open(n.open ?? 'finder:hd');
      };
      const say = (t: string) => {
        if (!t || isMuted() || !('speechSynthesis' in window)) return;
        const u = new SpeechSynthesisUtterance(t);
        u.lang = fr ? 'fr-FR' : 'en-US';
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      };
      const run = (line: string) => {
        const words = (line.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((w) => w.replace(/^["']|["']$/g, '').replace(/\$HOME|\$USER|\$SHELL/g, (v) => (v === '$HOME' ? HOME : v === '$USER' ? user : '/bin/zsh')));
        const [cmd = '', ...args] = words;
        switch (cmd) {
          case '': return;
          case 'help': HELP.forEach(([a, b]) => print(b ? `  ${a.padEnd(26)} ${b}` : `  ${a}`)); return;
          case 'ls': ls(args); return;
          case 'pwd': print(cwd); return;
          case 'cd': {
            const to = norm(args[0] ?? '~');
            const n = nodeAt(to);
            if (!n) print(`cd: no such file or directory: ${args[0]}`);
            else if (!n.dir || to.endsWith('.app')) print(`cd: not a directory: ${args[0]}`);
            else cwd = to;
            return;
          }
          case 'cat': {
            if (!args.length) { print(fr ? 'cat : un fichier, par exemple « cat ~/Projects/<projet>/README.md »' : 'cat: a file, for instance “cat ~/Projects/<project>/README.md”'); return; }
            for (const a of args) {
              const n = nodeAt(norm(a));
              if (!n) print(`cat: ${a}: No such file or directory`);
              else if (n.dir) print(`cat: ${a}: Is a directory`);
              else if (n.text) print(n.text);
              else print(fr ? `cat: ${a}: fichier binaire ; essayez « open ${a} »` : `cat: ${a}: binary file; try “open ${a}”`);
            }
            return;
          }
          case 'open': openPath(args); return;
          case 'say': say(args.join(' ')); return;
          case 'whoami': print(user); return;
          case 'sw_vers': print('ProductName:\tmacOS\nProductVersion:\t11.6\nBuildVersion:\t20G165'); return;
          case 'uname': print(args.includes('-a') ? `Darwin ${host} 20.6.0 Darwin Kernel Version 20.6.0 arm64` : 'Darwin'); return;
          case 'date': print(new Intl.DateTimeFormat(D.lang, { dateStyle: 'full', timeStyle: 'medium' }).format(c.now())); return;
          case 'echo': print(args.join(' ')); return;
          case 'history': history.forEach((h, i) => print(`${String(i + 1).padStart(5)}  ${h}`)); return;
          case 'clear': out.textContent = ''; return;
          case 'man': {
            if (!args[0]) { print('What manual page do you want?'); return; }
            const m = MAN[args[0]];
            print(m ? `${args[0]} -- ${m[fr ? 1 : 0]}` : `No manual entry for ${args[0]}`);
            return;
          }
          case 'sudo': pass = 1; return;
          case 'neofetch':
            print([`${user}@${host}`, '-'.repeat(user.length + host.length + 1), `OS: macOS Big Sur 11.6 (${fr ? 'Édition MMC' : 'MMC Edition'})`, `Host: ${S.model}`, `Shell: zsh 5.8`, `${S.cpu}: ${S.cpuVal}`, `${fr ? 'Projets' : 'Projects'}: ${D.projects.length}`].join('\n'));
            return;
          case 'exit': print('\n[Process completed]'); input.disabled = true; setTimeout(() => win.close(), 500); return;
          default: print(`zsh: command not found: ${cmd}`);
        }
      };

      let at = -1, draft = '';
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const line = input.value;
          input.value = '';
          if (pass) {
            print('Password:');
            pass++;
            print(pass > 3 ? 'sudo: 3 incorrect password attempts' : 'Sorry, try again.');
            if (pass > 3) pass = 0;
            paintPrompt();
          } else {
            print(`${prompt()} ${line}`);
            if (line.trim()) { history.push(line.trim()); at = -1; }
            run(line.trim());
            paintPrompt();
          }
          box.scrollTop = box.scrollHeight;
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          if (pass || !history.length) return;
          e.preventDefault();
          if (at === -1) draft = input.value;
          at = e.key === 'ArrowUp' ? (at === -1 ? history.length - 1 : Math.max(0, at - 1)) : at === -1 ? -1 : at + 1;
          if (at >= history.length) at = -1;
          input.value = at === -1 ? draft : history[at];
        } else if (e.key === 'Tab') {
          e.preventDefault();
          if (pass) return;
          // complete the last word: a command first, then a path
          const v = input.value, i = v.lastIndexOf(' ') + 1, word = v.slice(i);
          let hits: string[];
          if (!i) hits = COMMANDS.filter((x) => x.startsWith(word));
          else {
            const slash = word.lastIndexOf('/'), dirPart = word.slice(0, slash + 1), rest = word.slice(slash + 1);
            const n = nodeAt(norm(dirPart || '.'));
            hits = Object.entries(n?.dir ?? {}).filter(([k]) => k.startsWith(rest) && (rest.startsWith('.') || !k.startsWith('.'))).map(([k, x]) => `${dirPart}${k.replace(/ /g, '\\ ')}${x.dir && !k.endsWith('.app') ? '/' : ''}`);
          }
          if (hits.length === 1) input.value = v.slice(0, i) + hits[0].replace(/\\ /g, ' ') + (hits[0].endsWith('/') ? '' : ' ');
          else if (hits.length > 1) { print(`${prompt()} ${v}`); print(hits.map((h) => h.slice(h.lastIndexOf('/', h.length - 2) + 1)).join('   ')); box.scrollTop = box.scrollHeight; }
        } else if ((e.metaKey && e.key.toLowerCase() === 'k') || (e.ctrlKey && e.key.toLowerCase() === 'l')) {
          e.preventDefault();
          out.textContent = '';
        } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          print(`${pass ? 'Password:' : `${prompt()} ${input.value}`}^C`);
          input.value = '';
          pass = 0;
          paintPrompt();
          box.scrollTop = box.scrollHeight;
        }
      });
      // a click anywhere in the window types at the prompt (unless some text is being selected)
      box.addEventListener('mouseup', () => { if (!getSelection()?.toString()) input.focus({ preventScroll: true }); });
      // the title says the size, in characters, as Terminal does
      const sizer = document.createElement('span');
      sizer.className = 'trm-ch';
      sizer.textContent = 'M';
      box.appendChild(sizer);
      const ro = new ResizeObserver(() => {
        const r = sizer.getBoundingClientRect();
        if (!r.width) return;
        win.setTitle(`${user} — -zsh — ${Math.max(20, Math.floor((box.clientWidth - 16) / r.width))}×${Math.max(5, Math.floor((box.clientHeight - 12) / r.height))}`);
      });
      ro.observe(box);
      win.opts.onClose = () => { ro.disconnect(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
      setTimeout(() => input.focus({ preventScroll: true }), 60);
    },
  });
}
