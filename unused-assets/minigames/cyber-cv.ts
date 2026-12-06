// « Mini-CTF » for the Cyber CV page: a neon guest shell, a tiny fake file system and 60 seconds
// to capture three FLAG{…} (one in a dotfile, one base64 in a log, one ROT13 in a note found via .bash_history).
// Everything is local: no network, no assets, listeners only on elements inside host.root.
import '../../styles/games/cyber-cv.css';
import { sfx, unlock } from '../sound';
import type { MiniGame, MiniGameHost } from './types';

type Lang = 'fr' | 'en';
type FileNode = { kind: 'file'; text: string };
type DirNode = { kind: 'dir'; children: Record<string, FsNode>; locked?: boolean };
type FsNode = FileNode | DirNode;
type InsKind = 'file' | 'dir' | 'tok';
type Seg = { t: string; c?: string; ins?: string; kind?: InsKind };
type OutLine = { s: string; c?: string; segs?: Seg[] };
type Res = { lines: OutLine[]; err?: boolean };

const DURATION = 60_000;
const FLAGS = ['FLAG{d0tf1l3s_4r3_n0t_s3cr3t}', 'FLAG{b4s364_1s_n0t_crypt0}', 'FLAG{r0t13_1s_n0t_s3cur1ty}'];
const HOME = ['home', 'guest'];
const COMMANDS = ['base64', 'cat', 'cd', 'clear', 'echo', 'help', 'hint', 'history', 'ls', 'pwd', 'rot13', 'whoami'];
const DOCK: [string, 'run' | 'set'][] = [
  ['help', 'run'], ['ls', 'run'], ['ls -a', 'run'], ['cat', 'set'], ['cd', 'set'], ['cd ..', 'run'],
  ['base64 -d', 'set'], ['rot13', 'set'], ['hint', 'run'], ['clear', 'run'],
];

const rot13 = (s: string) =>
  s.replace(/[a-z]/gi, (c) => {
    const b = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });
const printable = (s: string) => s.length > 0 && /^[\x20-\x7e\t\r\n]+$/.test(s);
function b64decode(s: string): string | null {
  let x = s.replace(/\s+/g, '');
  if (!x || !/^[A-Za-z0-9+/]+={0,2}$/.test(x) || x.length % 4 === 1) return null;
  while (x.length % 4) x += '=';
  try {
    const out = atob(x);
    return printable(out) ? out : null;
  } catch {
    return null;
  }
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const plural = (n: number, w: string) => (n > 1 ? w + 's' : w);

const STR = {
  en: {
    kicker: 'Cyber CV · Mini-CTF',
    title: 'Find the 3 flags',
    lede: 'A guest shell, a tiny file system and 60 seconds before the admin notices. Dig around, decode, capture every FLAG{…}.',
    peek: '3 flags are hidden on this box.',
    steps: [
      ['Explore', 'ls -a · cd · cat', 'files that start with a dot like to hide'],
      ['Decode', 'base64 -d · rot13', 'they take text or a file name'],
      ['Stuck?', 'hint', 'CHIP helps, 3 times, with sarcasm'],
    ],
    score: '100 points per flag, plus 2 points per second left.',
    keys: 'Tab completes · ↑ ↓ history · click a file name to use it',
    keysTouch: 'Tap the commands and files under the terminal, then ⏎',
    start: 'Start',
    flags: 'Flags',
    chipLabel: 'CHIP hints',
    timeLabel: 'Time left',
    term: 'Terminal',
    input: 'Command',
    run: 'Run the command',
    dock: 'Quick commands',
    cmdRow: 'commands',
    filesRow: 'files',
    banner: [
      'NEO_CHTOUROU.EXE · guest shell',
      'Connected to neo (10.13.37.42). 3 flags hidden, 60 s before the admin notices.',
      'Type help, or start with cat readme.txt',
    ],
    help: [
      ['ls [-a] [dir]', 'list files (-a: hidden ones too)'],
      ['cd <dir>', 'move around (.. goes up, ~ goes home)'],
      ['cat <file>', 'print a file'],
      ['base64 -d <text|file>', 'decode base64'],
      ['rot13 <text|file>', 'rotate letters by 13'],
      ['hint', 'ask CHIP (3 hints in total)'],
      ['clear', 'clear the screen'],
    ],
    helpHead: 'Commands',
    helpTip: 'Tab completes, ↑ ↓ browse history. Pipes work too: cat file | rot13',
    notFound: (c: string) => `${c}: command not found. Try help.`,
    noFile: (cmd: string, p: string) => `${cmd}: ${p}: No such file or directory`,
    isDir: (cmd: string, p: string) => `${cmd}: ${p}: Is a directory`,
    notDir: (p: string) => `cd: ${p}: Not a directory`,
    denied: (cmd: string, p: string) => `${cmd}: ${p}: Permission denied. Cute try.`,
    catUsage: 'cat: which file? e.g. cat readme.txt',
    b64Usage: 'base64: give it text or a file, e.g. base64 -d file.log',
    b64Bad: 'base64: invalid input',
    b64Found: (n: number) => `base64: ${n} encoded ${plural(n, 'string')} found and decoded`,
    rotUsage: 'rot13: give it text or a file',
    sudo: 'guest is not in the sudoers file. This incident will be reported to CHIP.',
    rm: 'rm: nice try. This box is read-only.',
    exit: 'Leaving already? The Quit button is up there.',
    editor: 'No editors on this box. cat will do.',
    movie: 'CHIP › It’s a 60-second CTF, not a hacker movie.',
    whoami: 'guest (for now)',
    pipeEmpty: 'zsh: parse error near `|`',
    chip: 'CHIP › ',
    hints: [
      ['Files that start with a dot think they’re sneaky. Try ls -a, champ.', 'Fine: cat ~/.secret. Yes, that’s it. I know.'],
      ['~/logs/auth.log has something ending in =. That’s base64, not magic.', 'base64 -d ~/logs/auth.log. You’re welcome.'],
      ['Read ~/.bash_history. Someone left traces, and thinks ROT13 is encryption.', 'rot13 ~/notes/.draft. Military-grade, obviously.'],
    ],
    sulk: 'Three hints, that’s my quota. I’m sulking now.',
    got: (n: number) => `✔ FLAG ${n} / 3 captured`,
    win: (s: number) => `ROOT ACCESS GRANTED · 3 / 3 flags · ${s} s to spare`,
    lose: (n: number) => `Connection closed by neo: the admin is back. ${n} / 3 flags.`,
    sStart: 'Go! 60 seconds, 3 flags to find.',
    sGot: (n: number, s: number) => `Flag ${n} / 3 captured, ${s} s left.`,
    sLeft: (s: number) => `${s} seconds left!`,
    sHints: (n: number) => (n ? `CHIP: ${n} ${plural(n, 'hint')} left.` : 'CHIP: no hints left.'),
    sWin: (score: number) => `All 3 flags! Score ${score}.`,
    sLose: (n: number, score: number) => `Time’s up. ${n} / 3 flags, score ${score}.`,
  },
  fr: {
    kicker: 'Cyber CV · Mini-CTF',
    title: 'Trouve les 3 flags',
    lede: 'Un shell invité, un système de fichiers minuscule et 60 secondes avant que l’admin ne remarque. Fouille, décode, capture chaque FLAG{…}.',
    peek: '3 flags sont cachés sur cette machine.',
    steps: [
      ['Explore', 'ls -a · cd · cat', 'les fichiers qui commencent par un point se cachent'],
      ['Décode', 'base64 -d · rot13', 'ils prennent du texte ou un nom de fichier'],
      ['Coincé ?', 'hint', 'CHIP aide, 3 fois, avec sarcasme'],
    ],
    score: '100 points par flag, plus 2 points par seconde restante.',
    keys: 'Tab complète · ↑ ↓ historique · clique un nom de fichier pour l’utiliser',
    keysTouch: 'Touche les commandes et les fichiers sous le terminal, puis ⏎',
    start: 'Commencer',
    flags: 'Flags',
    chipLabel: 'Indices de CHIP',
    timeLabel: 'Temps restant',
    term: 'Terminal',
    input: 'Commande',
    run: 'Lancer la commande',
    dock: 'Commandes rapides',
    cmdRow: 'commandes',
    filesRow: 'fichiers',
    banner: [
      'NEO_CHTOUROU.EXE · shell invité',
      'Connecté à neo (10.13.37.42). 3 flags cachés, 60 s avant que l’admin ne remarque.',
      'Tape help, ou commence par cat readme.txt',
    ],
    help: [
      ['ls [-a] [dossier]', 'liste les fichiers (-a : les cachés aussi)'],
      ['cd <dossier>', 'se déplacer (.. remonte, ~ revient au départ)'],
      ['cat <fichier>', 'affiche un fichier'],
      ['base64 -d <texte|fichier>', 'décode du base64'],
      ['rot13 <texte|fichier>', 'décale les lettres de 13'],
      ['hint', 'demande à CHIP (3 indices en tout)'],
      ['clear', 'efface l’écran'],
    ],
    helpHead: 'Commandes',
    helpTip: 'Tab complète, ↑ ↓ parcourt l’historique. Les pipes marchent aussi : cat fichier | rot13',
    notFound: (c: string) => `${c} : commande introuvable. Tape help.`,
    noFile: (cmd: string, p: string) => `${cmd} : ${p} : fichier ou dossier introuvable`,
    isDir: (cmd: string, p: string) => `${cmd} : ${p} : c’est un dossier`,
    notDir: (p: string) => `cd : ${p} : ce n’est pas un dossier`,
    denied: (cmd: string, p: string) => `${cmd} : ${p} : permission refusée. Bien tenté.`,
    catUsage: 'cat : quel fichier ? ex. cat readme.txt',
    b64Usage: 'base64 : donne-lui du texte ou un fichier, ex. base64 -d fichier.log',
    b64Bad: 'base64 : entrée invalide',
    b64Found: (n: number) => `base64 : ${n} ${plural(n, 'chaîne')} ${plural(n, 'encodée')} ${n > 1 ? 'trouvées et décodées' : 'trouvée et décodée'}`,
    rotUsage: 'rot13 : donne-lui du texte ou un fichier',
    sudo: 'guest n’est pas dans le fichier sudoers. Cet incident sera signalé à CHIP.',
    rm: 'rm : bien essayé. Cette machine est en lecture seule.',
    exit: 'Tu pars déjà ? Le bouton Quitter est là-haut.',
    editor: 'Pas d’éditeur ici. cat suffira.',
    movie: 'CHIP › C’est un CTF de 60 secondes, pas un film de hackers.',
    whoami: 'guest (pour l’instant)',
    pipeEmpty: 'zsh : erreur de syntaxe près de `|`',
    chip: 'CHIP › ',
    hints: [
      ['Les fichiers qui commencent par un point se croient discrets. Essaie ls -a, champion.', 'Bon : cat ~/.secret. Oui, c’est tout. Je sais.'],
      ['~/logs/auth.log contient un truc qui finit par =. C’est du base64, pas de la magie.', 'base64 -d ~/logs/auth.log. De rien.'],
      ['Lis ~/.bash_history. Quelqu’un a laissé des traces, et croit que ROT13 est du chiffrement.', 'rot13 ~/notes/.draft. Niveau militaire, évidemment.'],
    ],
    sulk: 'Trois indices, c’est mon quota. Maintenant je boude.',
    got: (n: number) => `✔ FLAG ${n} / 3 capturé`,
    win: (s: number) => `ACCÈS ROOT ACCORDÉ · 3 / 3 flags · ${s} s d’avance`,
    lose: (n: number) => `Connexion fermée par neo : l’admin est revenu. ${n} / 3 flags.`,
    sStart: 'C’est parti ! 60 secondes, 3 flags à trouver.',
    sGot: (n: number, s: number) => `Flag ${n} / 3 capturé, encore ${s} s.`,
    sLeft: (s: number) => `Plus que ${s} secondes !`,
    sHints: (n: number) => (n ? `CHIP : ${n} ${plural(n, 'indice')} ${plural(n, 'restant')}.` : 'CHIP : plus aucun indice.'),
    sWin: (score: number) => `Les 3 flags ! Score ${score}.`,
    sLose: (n: number, score: number) => `Temps écoulé. ${n} / 3 flags, score ${score}.`,
  },
};
type Strings = (typeof STR)['en'];

function buildFs(lang: Lang): DirNode {
  const fr = lang === 'fr';
  const f = (text: string): FileNode => ({ kind: 'file', text });
  const d = (children: Record<string, FsNode>, locked = false): DirNode => ({ kind: 'dir', children, locked });
  return d({
    etc: d({
      motd: f(fr ? 'Bienvenue sur neo. Sois gentil avec CHIP.' : 'Welcome to neo. Be nice to CHIP.'),
      passwd: f('root:x:0:0:CHIP was here:/root:/bin/zsh\nguest:x:1000:1000::/home/guest:/bin/zsh'),
    }),
    root: d({}, true),
    home: d({
      guest: d({
        'readme.txt': f(
          fr
            ? 'NEO_CHTOUROU.EXE // shell invité\n3 flags sont cachés sur cette machine. Format : FLAG{...}\nRègle n°1 : les fichiers qui commencent par un point aiment se cacher.\nRègle n°2 : les logs parlent trop.\nRègle n°3 : « encodé » ne veut pas dire « chiffré ».'
            : 'NEO_CHTOUROU.EXE // guest shell\n3 flags are hidden on this box. Format: FLAG{...}\nRule #1: files that start with a dot like to hide.\nRule #2: logs talk too much.\nRule #3: “encoded” does not mean “encrypted”.',
        ),
        '.secret': f(`# ${fr ? 'note perso : ne jamais commiter ce fichier' : 'note to self: never commit this file'}\n${FLAGS[0]}`),
        '.bash_history': f(
          `ls -a\ncat readme.txt\ncd notes\nnano .draft\nrot13 .draft    # ${fr ? 'chiffrement de niveau militaire' : 'military-grade crypto'}\ncd ..\nhistory -c      # ${fr ? 'oups, trop tard' : 'oops, too late'}`,
        ),
        logs: d({
          'auth.log': f(
            `[03:12:07] sshd: accepted password for guest from 10.13.37.1\n[03:12:09] sudo: guest : user NOT in sudoers ; incident reported\n[03:12:11] exfil: payload=${btoa(FLAGS[1])}\n[03:12:12] ids: weird padding detected (=), ignoring`,
          ),
          'boot.log': f('[  OK  ] Mounted /home/guest\n[  OK  ] Started chip.service (hints: 3, mood: sarcastic)\n[ FAIL ] Started firewall.service (coffee break)'),
        }),
        notes: d({
          'todo.txt': f(
            fr
              ? '- [x] coder un portfolio cyberpunk\n- [ ] arrêter de laisser des flags en clair\n- [ ] acheter du café (critique)'
              : '- [x] build a cyberpunk portfolio\n- [ ] stop leaving flags in plain text\n- [ ] buy coffee (critical)',
          ),
          '.draft': f(`${rot13(fr ? 'note perso : personne ne lira jamais ceci' : 'note to self: nobody will ever read this')}\n${rot13(FLAGS[2])}`),
        }),
      }),
    }),
  });
}

const ICON = {
  term: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3.5"/><path d="m7.5 9.5 3 2.5-3 2.5M12.5 15h4"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4.5h10.5l-2.2 4 2.2 4H6"/></svg>',
  chip: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="8" width="15" height="11" rx="3.5"/><path d="M12 8V5.5M9.5 13.2v.6M14.5 13.2v.6M2.5 12.5v2M21.5 12.5v2"/><circle cx="12" cy="4.2" r="1.2"/></svg>',
  enter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v6.5a2.5 2.5 0 0 1-2.5 2.5H6M10 9.5 5.5 14l4.5 4.5"/></svg>',
};

function template(T: Strings, id: string, coarse: boolean): string {
  const steps = T.steps
    .map(([k, code, d], i) => `<li><span class="cc-n">${i + 1}</span><span><b>${esc(k)}</b> <code>${esc(code)}</code><small>${esc(d)}</small></span></li>`)
    .join('');
  const dock = DOCK.map(([c, a]) => `<button type="button" class="cc-c${a === 'run' ? ' is-run' : ''}" data-cmd="${esc(c)}" data-act="${a}">${esc(c)}</button>`).join('');
  return `
<section class="cc-intro" aria-labelledby="${id}-t">
  <div class="cc-card">
    <div class="cc-head">
      <span class="cc-badge">${ICON.term}</span>
      <div><p class="cc-kicker">${esc(T.kicker)}</p><h2 id="${id}-t" class="cc-title">${esc(T.title)}</h2></div>
    </div>
    <p class="cc-lede">${esc(T.lede)}</p>
    <div class="cc-peek" aria-hidden="true"><div><span class="cc-p">guest@neo:~$</span> cat readme.txt</div><div>${esc(T.peek)}<i class="cc-caret"></i></div></div>
    <ol class="cc-steps">${steps}</ol>
    <p class="cc-rule">${esc(T.score)}</p>
    <div class="cc-go"><button type="button" class="cc-start">${esc(T.start)}<span class="cc-kbd" aria-hidden="true">${ICON.enter}</span></button>
    <p class="cc-keys">${esc(coarse ? T.keysTouch : T.keys)}</p></div>
  </div>
</section>
<section class="cc-game" aria-labelledby="${id}-t" hidden>
  <header class="cc-hud">
    <div class="cc-flags" role="group" aria-label="${esc(T.flags)}">
      <span class="cc-slot">${ICON.flag}</span><span class="cc-slot">${ICON.flag}</span><span class="cc-slot">${ICON.flag}</span>
      <span class="cc-count">0 / 3</span>
    </div>
    <p class="cc-status" role="status" aria-live="polite"></p>
    <div class="cc-hints" role="img" aria-label="${esc(T.chipLabel)}: 3">${ICON.chip}<span class="cc-hl" aria-hidden="true">CHIP</span><span class="cc-dots"><i></i><i></i><i></i></span></div>
    <div class="cc-timer" role="timer" aria-label="${esc(T.timeLabel)}"><span class="cc-time">1:00</span></div>
    <div class="cc-bar" aria-hidden="true"><i></i></div>
  </header>
  <div class="cc-term">
    <div class="cc-titlebar" aria-hidden="true"><span class="cc-lights"><i></i><i></i><i></i></span><span class="cc-wtitle">guest@neo: ~</span><span class="cc-shell">zsh</span></div>
    <div class="cc-out" role="log" aria-live="polite" aria-label="${esc(T.term)}"></div>
    <div class="cc-line">
      <label class="cc-prompt" for="${id}-in"><span class="cc-host">guest@neo:</span><span class="cc-cwd">~</span>$</label>
      <input id="${id}-in" class="cc-input" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="${esc(T.input)}" />
      <button type="button" class="cc-run" aria-label="${esc(T.run)}">${ICON.enter}</button>
    </div>
  </div>
  <nav class="cc-dock" aria-label="${esc(T.dock)}">
    <div class="cc-row" data-row="cmd"><span class="cc-rl">${esc(T.cmdRow)}</span>${dock}</div>
    <div class="cc-row" data-row="files"></div>
  </nav>
</section>`;
}

export default function mount(host: MiniGameHost): MiniGame {
  const lang: Lang = host.lang === 'fr' ? 'fr' : 'en';
  const T: Strings = STR[lang];
  const fs = buildFs(lang);
  const id = 'cc' + Math.random().toString(36).slice(2, 8);
  const ac = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    el.addEventListener(type, fn, { signal: ac.signal });

  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  let pad = false;
  try {
    pad = Array.from(navigator.getGamepads?.() ?? []).some(Boolean);
  } catch {
    pad = false;
  }
  const dockOn = coarse || pad;

  const wrap = document.createElement('div');
  wrap.className = 'mg-cyber-cv' + (host.reduced ? ' is-reduced' : '') + (dockOn ? ' has-dock' : '') + (coarse ? ' is-coarse' : '');
  wrap.style.setProperty('--cc-accent', host.accent || '#22e5ff');
  wrap.innerHTML = template(T, id, coarse);
  host.root.append(wrap);

  const q = <E extends Element = HTMLElement>(s: string) => wrap.querySelector(s) as E;
  const intro = q('.cc-intro');
  const game = q('.cc-game');
  const startBtn = q<HTMLButtonElement>('.cc-start');
  const statusEl = q('.cc-status');
  const slots = Array.from(wrap.querySelectorAll<HTMLElement>('.cc-slot'));
  const countEl = q('.cc-count');
  const hintsEl = q('.cc-hints');
  const dots = Array.from(wrap.querySelectorAll<HTMLElement>('.cc-dots i'));
  const timerEl = q('.cc-timer');
  const timeEl = q('.cc-time');
  const barEl = q('.cc-bar i');
  const term = q('.cc-term');
  const wtitle = q('.cc-wtitle');
  const out = q('.cc-out');
  const cwdEl = q('.cc-cwd');
  const input = q<HTMLInputElement>('.cc-input');
  const runBtn = q<HTMLButtonElement>('.cc-run');
  const dock = q('.cc-dock');
  const filesRow = q('[data-row="files"]');

  // ---------- state ----------
  let phase: 'intro' | 'play' | 'over' = 'intro';
  let dead = false;
  let endSent = false;
  let deadline = 0;
  let tickId = 0;
  let lastSec = -1;
  const timeouts = new Set<number>();
  const found = [false, false, false];
  const hintLvl = [0, 0, 0];
  let hintsLeft = 3;
  let cwd = HOME.slice();
  const revealed = new Set<string>();
  const hist: string[] = [];
  let hIdx = 0;
  let draft = '';

  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timeouts.delete(t);
      if (!dead) fn();
    }, ms);
    timeouts.add(t);
  };
  const say = (msg: string) => {
    statusEl.textContent = msg;
  };
  const remaining = () => Math.max(0, deadline - performance.now());
  const secsLeft = () => Math.ceil(remaining() / 1000);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const nFound = () => found.filter(Boolean).length;

  // ---------- file system ----------
  const resolve = (p: string): string[] => {
    let segs: string[];
    let rest = p;
    if (p.startsWith('/')) segs = [];
    else if (p === '~' || p.startsWith('~/')) {
      segs = HOME.slice();
      rest = p.slice(1);
    } else segs = cwd.slice();
    for (const part of rest.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') segs.pop();
      else segs.push(part);
    }
    return segs;
  };
  const get = (segs: string[]): FsNode | null => {
    let n: FsNode = fs;
    for (const s of segs) {
      if (n.kind !== 'dir' || !Object.prototype.hasOwnProperty.call(n.children, s)) return null;
      n = n.children[s];
    }
    return n;
  };
  const show = (segs: string[]) => {
    const inHome = HOME.every((h, i) => segs[i] === h);
    return inHome ? '~' + (segs.length > HOME.length ? '/' + segs.slice(HOME.length).join('/') : '') : '/' + segs.join('/');
  };
  const rel = (segs: string[]) => {
    const under = cwd.every((c, i) => segs[i] === c);
    if (under && segs.length > cwd.length) return segs.slice(cwd.length).join('/');
    return show(segs);
  };
  const byName = (a: string, b: string) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''));

  // ---------- output ----------
  const TOKEN_RE = /(FLAG\{[^}\s]*\})|([A-Z]{4}\{[^}\s]+\})|([A-Za-z0-9+/]{16,}={0,2})/g;
  const segEl = (sg: Seg) => {
    if (sg.ins) {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.className = 'cc-ins' + (sg.c ? ' ' + sg.c : '');
      b.dataset.ins = sg.ins;
      b.dataset.kind = sg.kind || 'tok';
      b.textContent = sg.t;
      return b;
    }
    const s = document.createElement('span');
    if (sg.c) s.className = sg.c;
    s.textContent = sg.t;
    return s;
  };
  const richInto = (d: HTMLElement, text: string) => {
    let i = 0;
    for (const m of text.matchAll(TOKEN_RE)) {
      const at = m.index ?? 0;
      if (at > i) d.append(text.slice(i, at));
      const tok = m[0];
      if (m[1]) d.append(segEl(FLAGS.includes(tok) ? { t: tok, c: 'cc-flagtxt' } : { t: tok }));
      else if (m[2]) d.append(segEl({ t: tok, c: 'cc-tok', ins: tok, kind: 'tok' }));
      else if (!tok.startsWith('/') && b64decode(tok)) d.append(segEl({ t: tok, c: 'cc-tok', ins: tok, kind: 'tok' }));
      else d.append(tok);
      i = at + tok.length;
    }
    if (i < text.length) d.append(text.slice(i));
  };
  const render = (lines: OutLine[]) => {
    for (const l of lines) {
      const d = document.createElement('div');
      d.className = 'cc-ln' + (l.c ? ' ' + l.c : '');
      if (l.segs) l.segs.forEach((sg) => d.append(segEl(sg)));
      else richInto(d, l.s);
      out.append(d);
    }
    while (out.childElementCount > 220) out.firstElementChild?.remove();
    out.scrollTop = out.scrollHeight;
  };
  const echo = (line: string) => {
    const d = document.createElement('div');
    d.className = 'cc-ln cc-echo';
    d.append(segEl({ t: `guest@neo:${show(cwd)}$`, c: 'cc-p' }), ' ', line);
    out.append(d);
  };
  const ok = (lines: OutLine[]): Res => ({ lines });
  const fail = (s: string): Res => ({ lines: [{ s, c: 'cc-err' }], err: true });
  const textLines = (text: string): OutLine[] => text.split('\n').map((s) => ({ s }));

  // ---------- commands ----------
  const fileArg = (args: string[], cmd: string): { text?: string; res?: Res } => {
    if (args.length !== 1) return {};
    const n = get(resolve(args[0]));
    if (n?.kind === 'file') return { text: n.text };
    if (n?.kind === 'dir') return { res: fail(T.isDir(cmd, args[0])) };
    return {};
  };

  const ls = (args: string[]): Res => {
    const isOpt = (a: string) => /^-[a-zA-Z]+$/.test(a);
    const all = args.some((a) => isOpt(a) && a.includes('a'));
    const targets = args.filter((a) => !isOpt(a));
    const list = targets.length ? targets : ['.'];
    const lines: OutLine[] = [];
    let bad = false;
    for (const tg of list) {
      const segs = resolve(tg);
      const node = get(segs);
      if (!node) {
        lines.push({ s: T.noFile('ls', tg), c: 'cc-err' });
        bad = true;
        continue;
      }
      if (node.kind === 'file') {
        lines.push({ s: tg, segs: [{ t: tg, c: 'cc-file', ins: rel(segs), kind: 'file' }] });
        continue;
      }
      if (node.locked) {
        lines.push({ s: T.denied('ls', tg), c: 'cc-err' });
        bad = true;
        continue;
      }
      if (list.length > 1) lines.push({ s: tg + ':', c: 'cc-dim' });
      if (all) revealed.add(segs.join('/'));
      const names = Object.keys(node.children).filter((n) => all || !n.startsWith('.')).sort(byName);
      const segsOut: Seg[] = all ? [{ t: './', c: 'cc-dim' }, { t: '../', c: 'cc-dim' }] : [];
      for (const n of names) {
        const child = node.children[n];
        const dir = child.kind === 'dir';
        segsOut.push({ t: n + (dir ? '/' : ''), c: dir ? 'cc-dir' : n.startsWith('.') ? 'cc-hid' : 'cc-file', ins: rel([...segs, n]), kind: dir ? 'dir' : 'file' });
      }
      if (segsOut.length) lines.push({ s: segsOut.map((x) => x.t).join('  '), segs: segsOut, c: 'cc-ls' });
    }
    if (all) renderFiles();
    return { lines, err: bad };
  };

  const cat = (args: string[], stdin: string | null): Res => {
    if (!args.length) return stdin != null ? ok(textLines(stdin)) : fail(T.catUsage);
    const lines: OutLine[] = [];
    let bad = false;
    for (const a of args) {
      const n = get(resolve(a));
      if (!n) (lines.push({ s: T.noFile('cat', a), c: 'cc-err' }), (bad = true));
      else if (n.kind === 'dir') (lines.push({ s: T.isDir('cat', a), c: 'cc-err' }), (bad = true));
      else lines.push(...textLines(n.text));
    }
    return { lines, err: bad };
  };

  const cd = (args: string[]): Res => {
    const p = args[0] ?? '~';
    const segs = resolve(p);
    const n = get(segs);
    if (!n) return fail(T.noFile('cd', p));
    if (n.kind === 'file') return fail(T.notDir(p));
    if (n.locked) return fail(T.denied('cd', p));
    cwd = segs;
    syncCwd();
    return ok([]);
  };

  const base64 = (args: string[], stdin: string | null): Res => {
    const decode = args.some((a) => a === '-d' || a === '-D' || a === '--decode');
    const rest = args.filter((a) => !/^-{1,2}[a-zA-Z]+$/.test(a));
    const fa = fileArg(rest, 'base64');
    if (fa.res) return fa.res;
    const src = fa.text ?? (rest.length ? rest.join(' ') : stdin);
    if (src == null || !src.trim()) return fail(T.b64Usage);
    if (!decode) {
      try {
        return ok([{ s: btoa(src) }]);
      } catch {
        return fail(T.b64Bad);
      }
    }
    const whole = b64decode(src);
    if (whole != null) return ok(textLines(whole));
    const hits: string[] = [];
    for (const m of src.matchAll(/[A-Za-z0-9+/]{16,}={0,2}/g)) {
      const dec = b64decode(m[0]);
      if (dec && /[A-Za-z]{3}/.test(dec)) hits.push(dec);
    }
    if (hits.length) return ok([{ s: T.b64Found(hits.length), c: 'cc-dim' }, ...hits.map((s) => ({ s }))]);
    return fail(T.b64Bad);
  };

  const rot = (args: string[], stdin: string | null): Res => {
    const fa = fileArg(args, 'rot13');
    if (fa.res) return fa.res;
    const src = fa.text ?? (args.length ? args.join(' ') : stdin);
    if (src == null || !src) return fail(T.rotUsage);
    return ok(textLines(rot13(src)));
  };

  const hint = (): Res => {
    if (hintsLeft <= 0) return ok([{ s: T.chip + T.sulk, c: 'cc-chip' }]);
    const i = Math.max(0, found.indexOf(false));
    const lvl = Math.min(hintLvl[i], 1);
    hintLvl[i]++;
    hintsLeft--;
    dots.forEach((d, k) => d.classList.toggle('is-off', k >= hintsLeft));
    hintsEl.setAttribute('aria-label', `${T.chipLabel}: ${hintsLeft}`);
    say(T.sHints(hintsLeft));
    return ok([{ s: T.chip + T.hints[i][lvl], c: 'cc-chip' }]);
  };

  const helpLines = (): OutLine[] => [
    { s: T.helpHead, c: 'cc-hh' },
    ...T.help.map(([k, d]) => ({ s: `  ${k}  ${d}`, c: 'cc-help', segs: [{ t: k, c: 'cc-k' }, { t: d, c: 'cc-d' }] })),
    { s: T.helpTip, c: 'cc-dim' },
  ];

  const exec = (words: string[], stdin: string | null): Res => {
    const [cmd, ...args] = words;
    switch (cmd.toLowerCase()) {
      case 'help': case '?': case 'man': return ok(helpLines());
      case 'ls': case 'dir': return ls(args);
      case 'll': case 'la': return ls(['-a', ...args]);
      case 'cat': case 'less': case 'more': case 'head': case 'tail': return cat(args, stdin);
      case 'cd': return cd(args);
      case 'base64': return base64(args, stdin);
      case 'rot13': return rot(args, stdin);
      case 'hint': case 'chip': return hint();
      case 'clear': case 'cls':
        out.replaceChildren();
        return ok([]);
      case 'pwd': return ok([{ s: '/' + cwd.join('/') }]);
      case 'whoami': return ok([{ s: T.whoami }]);
      case 'history': return ok(hist.map((h, i) => ({ s: `${String(i + 1).padStart(4)}  ${h}` })));
      case 'echo': return ok([{ s: args.join(' ') }]);
      case 'sudo': case 'su': return fail(T.sudo);
      case 'rm': case 'mv': case 'chmod': case 'touch': case 'mkdir': return fail(T.rm);
      case 'exit': case 'logout': case 'quit': return ok([{ s: T.exit, c: 'cc-dim' }]);
      case 'vim': case 'vi': case 'nano': case 'emacs': return fail(T.editor);
      case 'ssh': case 'nmap': case 'hack': case 'hydra': case 'nc': case 'msfconsole': case 'john':
        return ok([{ s: T.movie, c: 'cc-chip' }]);
      default: return fail(T.notFound(cmd));
    }
  };

  const tokenize = (s: string) => {
    const words: string[] = [];
    for (const m of s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) words.push(m[1] ?? m[2] ?? m[3]);
    return words;
  };

  const runLine = (raw: string) => {
    if (phase !== 'play') return;
    const line = raw.trim();
    echo(line);
    input.value = '';
    draft = '';
    if (!line) {
      out.scrollTop = out.scrollHeight;
      return;
    }
    if (hist[hist.length - 1] !== line) hist.push(line);
    hIdx = hist.length;
    const parts = line.split('|');
    let stdin: string | null = null;
    let res: Res = ok([]);
    for (let i = 0; i < parts.length; i++) {
      const words = tokenize(parts[i]);
      if (!words.length) {
        res = fail(T.pipeEmpty);
        break;
      }
      res = exec(words, stdin);
      if (res.err && i < parts.length - 1) break;
      stdin = res.lines.map((l) => l.s).join('\n');
    }
    render(res.lines);
    if (res.err) sfx.back();
    else sfx.move();
    const text = res.lines.map((l) => l.s).join('\n');
    FLAGS.forEach((f, i) => {
      if (!found[i] && phase === 'play' && text.includes(f)) capture(i);
    });
  };

  // ---------- flags, timer, end ----------
  const capture = (i: number) => {
    found[i] = true;
    const n = nFound();
    const slot = slots[n - 1];
    slot.classList.add('is-on');
    countEl.textContent = `${n} / 3`;
    render([{ s: T.got(n), c: 'cc-got', segs: [{ t: T.got(n) }, { t: '+100', c: 'cc-plus' }] }]);
    sfx.ok();
    if (!host.reduced) {
      term.classList.remove('is-glitch');
      void term.offsetWidth;
      term.classList.add('is-glitch');
      later(() => term.classList.remove('is-glitch'), 450);
    }
    if (n === 3) finish(true);
    else say(T.sGot(n, secsLeft()));
  };

  const tick = () => {
    if (phase !== 'play') return;
    const r = remaining();
    barEl.style.transform = `scaleX(${(r / DURATION).toFixed(4)})`;
    const s = Math.ceil(r / 1000);
    if (s !== lastSec) {
      lastSec = s;
      timeEl.textContent = fmt(s);
      timerEl.classList.toggle('is-low', s <= 10);
      if (s === 30 || s === 10) say(T.sLeft(s));
    }
    if (r <= 0) finish(false);
  };

  const finish = (won: boolean) => {
    if (phase !== 'play') return;
    phase = 'over';
    window.clearInterval(tickId);
    tickId = 0;
    const secs = won ? secsLeft() : 0;
    const n = nFound();
    const score = n * 100 + secs * 2;
    const label = lang === 'fr' ? `${n} / 3 flags trouvés` : `${n} / 3 flags`;
    if (!won) {
      timeEl.textContent = '0:00';
      barEl.style.transform = 'scaleX(0)';
    }
    input.readOnly = true;
    input.value = '';
    wrap.classList.add('is-over', won ? 'is-won' : 'is-lost');
    dock.querySelectorAll('button').forEach((b) => b.setAttribute('aria-disabled', 'true'));
    runBtn.setAttribute('aria-disabled', 'true');
    render([{ s: '' }, { s: won ? T.win(secs) : T.lose(n), c: won ? 'cc-final is-won' : 'cc-final' }]);
    say(won ? T.sWin(score) : T.sLose(n, score));
    if (!won) sfx.back();
    later(() => {
      if (endSent) return;
      endSent = true;
      host.onEnd({ won, score, label });
    }, 900);
  };

  // ---------- cwd + dock ----------
  const syncCwd = () => {
    const p = show(cwd);
    cwdEl.textContent = p;
    wtitle.textContent = `guest@neo: ${p}`;
    renderFiles();
  };

  function renderFiles() {
    if (!dockOn) return;
    const hadFocus = filesRow.contains(document.activeElement);
    const node = get(cwd);
    const kids = node && node.kind === 'dir' ? node.children : {};
    const all = revealed.has(cwd.join('/'));
    const names = Object.keys(kids).filter((n) => all || !n.startsWith('.')).sort(byName);
    const label = document.createElement('span');
    label.className = 'cc-rl';
    label.textContent = `${T.filesRow} ${show(cwd)}`;
    const chips: HTMLElement[] = [label];
    const chip = (text: string, ins: string, kind: InsKind) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cc-c is-' + kind + (text.startsWith('.') && text !== '../' ? ' is-hid' : '');
      b.dataset.ins = ins;
      b.dataset.kind = kind;
      b.textContent = text;
      if (phase === 'over') b.setAttribute('aria-disabled', 'true');
      chips.push(b);
    };
    if (cwd.length) chip('../', '..', 'dir');
    for (const n of names) chip(kids[n].kind === 'dir' ? n + '/' : n, n, kids[n].kind === 'dir' ? 'dir' : 'file');
    filesRow.replaceChildren(...chips);
    if (hadFocus) (filesRow.querySelector('button') as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }

  const focusInput = () => {
    if (phase !== 'play') return;
    input.focus({ preventScroll: true });
    const end = input.value.length;
    input.setSelectionRange(end, end);
  };

  const afterInsert = () => {
    sfx.move();
    if (!coarse && document.activeElement && !dock.contains(document.activeElement)) focusInput();
    else input.scrollLeft = input.scrollWidth;
  };

  const insertArg = (text: string, kind: InsKind) => {
    if (phase !== 'play') return;
    const v = input.value;
    if (!v.trim()) input.value = kind === 'dir' ? `cd ${text}` : kind === 'file' ? `cat ${text}` : text;
    else if (/\s$/.test(v)) input.value = v + text;
    else {
      const words = v.trim().split(/\s+/);
      const last = words[words.length - 1];
      if (words.length >= 2 && !last.startsWith('-')) input.value = v.slice(0, v.length - last.length) + text;
      else input.value = v + ' ' + text;
    }
    afterInsert();
  };

  // ---------- completion ----------
  const complete = () => {
    const v = input.value;
    const pos = input.selectionStart ?? v.length;
    const before = v.slice(0, pos);
    const word = /(\S*)$/.exec(before)?.[1] ?? '';
    const pre = before.slice(0, before.length - word.length);
    const isCmd = /^\s*$/.test(pre) || /\|\s*$/.test(pre);
    let cands: { full: string; show: string }[] = [];
    if (isCmd) cands = COMMANDS.filter((c) => c.startsWith(word)).map((c) => ({ full: c + ' ', show: c }));
    else {
      const slash = word.lastIndexOf('/');
      const dirPart = word.slice(0, slash + 1);
      const base = word.slice(slash + 1);
      const dirNode = get(resolve(dirPart || '.'));
      if (dirNode && dirNode.kind === 'dir' && !dirNode.locked) {
        cands = Object.keys(dirNode.children)
          .filter((n) => n.startsWith(base) && (base.startsWith('.') || !n.startsWith('.')))
          .sort(byName)
          .map((n) => {
            const dir = dirNode.children[n].kind === 'dir';
            return { full: dirPart + n + (dir ? '/' : ' '), show: n + (dir ? '/' : '') };
          });
      }
    }
    const put = (rep: string) => {
      input.value = pre + rep + v.slice(pos);
      const c = (pre + rep).length;
      input.setSelectionRange(c, c);
    };
    if (cands.length === 1) {
      put(cands[0].full);
      sfx.move();
      return;
    }
    if (!cands.length) return;
    const fulls = cands.map((c) => c.full.trimEnd().replace(/\/$/, ''));
    let common = fulls[0];
    for (const f of fulls) while (!f.startsWith(common)) common = common.slice(0, -1);
    if (common.length > word.length) put(common);
    else {
      echo(v);
      render([{ s: cands.map((c) => c.show).join('  '), c: 'cc-dim' }]);
    }
  };

  // ---------- start ----------
  const start = () => {
    if (phase !== 'intro' || dead) return;
    phase = 'play';
    try {
      unlock();
    } catch {
      /* audio is optional */
    }
    sfx.open();
    intro.hidden = true;
    game.hidden = false;
    syncCwd();
    render([
      { s: T.banner[0], c: 'cc-banner' },
      { s: T.banner[1], c: 'cc-dim' },
      { s: T.banner[2], c: 'cc-dim' },
      { s: '' },
    ]);
    deadline = performance.now() + DURATION;
    lastSec = -1;
    tick();
    tickId = window.setInterval(tick, 100);
    say(T.sStart);
    if (coarse) (dock.querySelector('.cc-c') as HTMLButtonElement | null)?.focus({ preventScroll: true });
    else focusInput();
  };

  // ---------- events ----------
  on(startBtn, 'click', start);

  on(input, 'keydown', (e) => {
    if (e.key === 'Escape' || e.isComposing) return; // the host owns Escape
    if (phase !== 'play') {
      if (e.key === 'Enter' || e.key === 'Tab') e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      runLine(input.value);
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      complete();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (hIdx === hist.length) draft = input.value;
      if (hIdx > 0) {
        hIdx--;
        input.value = hist[hIdx];
        focusInput();
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (hIdx < hist.length) {
        hIdx++;
        input.value = hIdx === hist.length ? draft : hist[hIdx];
        focusInput();
      } else if (dockOn) (dock.querySelector('.cc-c') as HTMLButtonElement | null)?.focus();
    } else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      out.replaceChildren();
    } else if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && input.selectionStart === input.selectionEnd) {
      e.preventDefault();
      echo(input.value + '^C');
      input.value = '';
      hIdx = hist.length;
      out.scrollTop = out.scrollHeight;
    }
  });

  // Click a file name or an encoded string in the output to use it.
  on(out, 'click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ins]');
    if (b) insertArg(b.dataset.ins || '', (b.dataset.kind as InsKind) || 'tok');
  });
  // Mouse: clicking the terminal (without selecting text) brings the caret back.
  on(term, 'mouseup', (e) => {
    if (coarse || phase !== 'play' || (e.target as HTMLElement).closest('button')) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) focusInput();
  });
  on(runBtn, 'click', () => {
    if (phase !== 'play') return;
    runLine(input.value);
  });

  on(dock, 'click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b || phase !== 'play') return;
    if (b.dataset.act === 'run') runLine(b.dataset.cmd || '');
    else if (b.dataset.act === 'set') {
      input.value = (b.dataset.cmd || '') + ' ';
      afterInsert();
    } else if (b.dataset.ins) insertArg(b.dataset.ins, (b.dataset.kind as InsKind) || 'file');
  });
  // D-pad / arrows inside the dock (handy with a gamepad): rows and columns, Up from the top row returns to the prompt.
  on(dock, 'keydown', (e) => {
    const k = e.key;
    if (!k.startsWith('Arrow')) return;
    const cur = document.activeElement as HTMLElement | null;
    const rows = Array.from(dock.querySelectorAll<HTMLElement>('.cc-row')).map((r) => Array.from(r.querySelectorAll<HTMLButtonElement>('button')));
    const ri = rows.findIndex((r) => r.includes(cur as HTMLButtonElement));
    if (ri < 0) return;
    e.preventDefault();
    const ci = rows[ri].indexOf(cur as HTMLButtonElement);
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      const nx = rows[ri][ci + (k === 'ArrowLeft' ? -1 : 1)];
      nx?.focus();
      if (nx) nx.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }
    const target = ri + (k === 'ArrowUp' ? -1 : 1);
    if (target < 0) {
      if (!coarse) focusInput();
      else input.focus({ preventScroll: true });
      return;
    }
    const row = rows[target];
    if (!row || !row.length) return;
    const x = cur!.getBoundingClientRect().left;
    let best = row[0];
    for (const b of row) if (Math.abs(b.getBoundingClientRect().left - x) < Math.abs(best.getBoundingClientRect().left - x)) best = b;
    best.focus();
    best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  // The how-to card opens with « Commencer » focused: Enter (or gamepad A) starts.
  startBtn.focus({ preventScroll: true });

  return {
    destroy() {
      if (dead) return;
      dead = true;
      phase = 'over';
      window.clearInterval(tickId);
      tickId = 0;
      timeouts.forEach((t) => window.clearTimeout(t));
      timeouts.clear();
      ac.abort();
      wrap.remove();
    },
  };
}
