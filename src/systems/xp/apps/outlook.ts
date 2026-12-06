// Outlook Express: folders, the message list (unread in bold), the preview pane, « Créer un message » that writes
// to Mohamed (through the visitor's own mail app), the address book. The inbox holds a welcome note, a note from
// Mohamed, and the chain mail that everyone received in 2004.
import { iconImg } from '../icons';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { V } from '../win';
import { esc } from '../util';
import type { WM } from '../wm';

type Mail = { id: string; from: string; subject: string; date: string; body: string };

export function inbox(ctx: Ctx): Mail[] {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const P = D.person;
  const day = (n: number) => new Date(Date.now() - n * 86400000).toLocaleDateString(D.lang);
  return fr
    ? [
        { id: 'mmc', from: P.name, subject: 'Merci de ta visite 👋', date: day(0), body: `Salut,\n\nMerci d’être passé sur mon portfolio, version ${V.name}.\nJe suis ${P.role}, basé en ${P.location}, et ${P.available.toLowerCase()} pour de nouvelles missions.\n\nLe plus rapide pour me joindre : réponds à ce message (bouton « Créer un message »), ou écris-moi sur MSN.\n\nMon CV est dans « Mes documents ».\n\nÀ bientôt,\nMohamed` },
        { id: 'oe', from: 'L’équipe Outlook Express', subject: 'Bienvenue dans Outlook Express 6', date: day(1), body: 'Outlook Express est la solution idéale pour échanger des messages électroniques avec vos contacts.\n\nCette version fait partie de Windows XP Édition MMC, un hommage fan-made, non affilié à Microsoft. Aucun message n’est envoyé depuis ce site : « Envoyer » ouvre votre propre messagerie.' },
        { id: 'chain', from: 'Tonton Gérard', subject: 'Fwd: Fwd: Fwd: TR: Fwd: ENVOIE CA A 10 PERSONNES !!!!!!!', date: '14/03/2004', body: '>>>> -----Message d’origine-----\n>>>> CECI N’EST PAS UNE BLAGUE !!!!\n>>>>\n>>>> Ce message a fait 7 fois le tour du monde. Envoie-le à 10 personnes\n>>>> dans les 10 minutes et ton prochain déploiement passera du premier coup.\n>>>>\n>>>> Ne le renvoie pas et un bug apparaîtra en production\n>>>> un vendredi à 18 h 59.\n>>>>\n>>>> Kevin ne l’a pas renvoyé : son serveur a redémarré tout seul.\n>>>> Sarah l’a renvoyé à 12 personnes : son app a atteint 146 000 utilisateurs.\n>>>>\n>>>>     ¯\\_(ツ)_/¯   C’EST PROUVÉ   ¯\\_(ツ)_/¯\n>>>>\n>>>> PS : Hotmail va devenir payant !!! Transfère pour garder ton compte.' },
      ]
    : [
        { id: 'mmc', from: P.name, subject: 'Thanks for stopping by 👋', date: day(0), body: `Hi,\n\nThanks for visiting my portfolio, ${V.name} edition.\nI’m a ${P.role}, based in ${P.location}, and ${P.available.toLowerCase()} for new work.\n\nThe fastest way to reach me: reply to this message (“Create Mail”), or message me on MSN.\n\nMy résumé is in “My Documents”.\n\nTalk soon,\nMohamed` },
        { id: 'oe', from: 'The Outlook Express Team', subject: 'Welcome to Outlook Express 6', date: day(1), body: 'Outlook Express is the ideal solution for exchanging e-mail with your contacts.\n\nThis version is part of Windows XP MMC Edition, a fan-made tribute, not affiliated with Microsoft. No message is sent from this site: “Send” opens your own mail app.' },
        { id: 'chain', from: 'Uncle Gerald', subject: 'Fwd: Fwd: Fwd: FW: Fwd: SEND THIS TO 10 PEOPLE !!!!!!!', date: '03/14/2004', body: '>>>> -----Original Message-----\n>>>> THIS IS NOT A JOKE !!!!\n>>>>\n>>>> This message has gone around the world 7 times. Send it to 10 people\n>>>> within 10 minutes and your next deploy will pass on the first try.\n>>>>\n>>>> Don’t forward it and a bug will show up in production\n>>>> on a Friday at 6:59 pm.\n>>>>\n>>>> Kevin didn’t forward it: his server rebooted by itself.\n>>>> Sarah forwarded it to 12 people: her app reached 146,000 users.\n>>>>\n>>>>     ¯\\_(ツ)_/¯   IT’S PROVEN   ¯\\_(ツ)_/¯\n>>>>\n>>>> PS: Hotmail is going to charge money!!! Forward to keep your account.' },
      ];
}

const READ = 'mmc-xp-read';
export const unread = (ctx: Ctx) => { let r: string[] = []; try { r = JSON.parse(localStorage.getItem(READ) || '[]'); } catch {} return inbox(ctx).filter((m) => !r.includes(m.id)).length; };

export function openOutlook(wm: WM, ctx: Ctx, onRead: () => void) {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? { title: 'Boîte de réception - Outlook Express', create: 'Créer un message', reply: 'Répondre', fwd: 'Transférer', print: 'Imprimer', del: 'Supprimer', sr: 'Envoyer/Recevoir', book: 'Adresses', folders: 'Dossiers', local: 'Dossiers locaux', inbox: 'Boîte de réception', outbox: 'Boîte d’envoi', sent: 'Éléments envoyés', deleted: 'Éléments supprimés', drafts: 'Brouillons', from: 'De', subject: 'Objet', received: 'Reçu', to: 'À :', cc: 'Cc :', subj: 'Objet :', send: 'Envoyer', newMsg: 'Nouveau message', contacts: 'Contacts', none: 'Aucun nouveau message.', sending: 'Votre messagerie va s’ouvrir avec ce message prêt à partir.', fwdNo: 'Vous n’avez transféré ce message à personne. Courage pour vendredi 18 h 59.' }
    : { title: 'Inbox - Outlook Express', create: 'Create Mail', reply: 'Reply', fwd: 'Forward', print: 'Print', del: 'Delete', sr: 'Send/Recv', book: 'Addresses', folders: 'Folders', local: 'Local Folders', inbox: 'Inbox', outbox: 'Outbox', sent: 'Sent Items', deleted: 'Deleted Items', drafts: 'Drafts', from: 'From', subject: 'Subject', received: 'Received', to: 'To:', cc: 'Cc:', subj: 'Subject:', send: 'Send', newMsg: 'New Message', contacts: 'Contacts', none: 'No new messages.', sending: 'Your mail app will open with this message ready to go.', fwdNo: 'You did not forward this message to anyone. Good luck on Friday at 6:59 pm.' };
  const mails = inbox(ctx);
  let read: string[] = [];
  try { read = JSON.parse(localStorage.getItem(READ) || '[]'); } catch {}
  let cur = mails[0].id;

  const compose = (to = D.person.email, subject = '', text = '') => wm.open({
    id: `oe-new-${Date.now()}`,
    title: subject || T.newMsg,
    icon: 'outlook',
    width: 560,
    height: 440,
    cls: 'xw-app xw-oe-new',
    build: (body, w) => {
      body.innerHTML = `<div class="xw-tools"><button type="button" class="xtb" data-x="send">${iconImg('mail', 22)}<span>${esc(T.send)}</span></button></div>
        <div class="xoe-hdr"><label>${esc(T.to)}<input class="xinput" value="${esc(to)}" readonly></label><label>${esc(T.cc)}<input class="xinput"></label><label>${esc(T.subj)}<input class="xinput" data-s value="${esc(subject)}"></label></div>
        <textarea class="xoe-body" data-b spellcheck="false">${esc(text)}</textarea>`;
      body.addEventListener('click', (e) => {
        if (!(e.target as HTMLElement).closest('[data-x="send"]')) return;
        const s = (body.querySelector('[data-s]') as HTMLInputElement).value;
        const b = (body.querySelector('[data-b]') as HTMLTextAreaElement).value;
        location.href = `mailto:${D.person.email}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
        xsnd.mail();
        w.close();
      });
    },
  });

  return wm.open({
    id: 'outlook',
    title: T.title,
    icon: 'outlook',
    width: 860,
    height: 580,
    minWidth: 380,
    cls: 'xw-app xw-oe',
    build: (body) => {
      body.innerHTML = `
        <div class="xw-menu">${[S.file, S.edit, S.view, S.tools, fr ? 'Message' : 'Message', S.helpMenu].map((m) => `<span>${esc(m)}</span>`).join('')}</div>
        <div class="xw-tools">
          <button type="button" class="xtb" data-x="new">${iconImg('mail', 24)}<span>${esc(T.create)}</span></button>
          <i class="xtb-sep"></i>
          <button type="button" class="xtb" data-x="reply">${iconImg('back', 22)}<span>${esc(T.reply)}</span></button>
          <button type="button" class="xtb" data-x="fwd">${iconImg('fwd', 22)}<span>${esc(T.fwd)}</span></button>
          <i class="xtb-sep"></i>
          <button type="button" class="xtb" data-x="print">${iconImg('pdf', 20)}<span>${esc(T.print)}</span></button>
          <button type="button" class="xtb" data-x="sr">${iconImg('update', 20)}<span>${esc(T.sr)}</span></button>
          <button type="button" class="xtb" data-x="book">${iconImg('users', 20)}<span>${esc(T.book)}</span></button>
        </div>
        <div class="xoe">
          <aside class="xoe-tree"><p class="xoe-h">${esc(T.folders)}</p><ul>
            <li>${iconImg('outlook', 16)} Outlook Express<ul><li>${iconImg('folder', 16)} ${esc(T.local)}<ul>
              <li class="on" data-f="inbox">${iconImg('mail', 16)} <b>${esc(T.inbox)}</b> <em data-count></em></li>
              <li>${iconImg('folder', 16)} ${esc(T.outbox)}</li><li>${iconImg('folder', 16)} ${esc(T.sent)}</li><li>${iconImg('bin', 16)} ${esc(T.deleted)}</li><li>${iconImg('folder', 16)} ${esc(T.drafts)}</li>
            </ul></li></ul></li></ul>
            <p class="xoe-h">${esc(T.contacts)}</p><ul><li data-x="new">${iconImg('user', 16)} ${esc(D.person.name)}</li></ul>
          </aside>
          <div class="xoe-main">
            <table class="xlv xoe-list"><thead><tr><th>!</th><th>${esc(T.from)}</th><th>${esc(T.subject)}</th><th>${esc(T.received)}</th></tr></thead><tbody></tbody></table>
            <div class="xoe-prev"><div class="xoe-prev-h"></div><pre class="xoe-prev-b"></pre></div>
          </div>
        </div>
        <div class="xw-status"><span data-st></span><span>${iconImg('globe', 16)} ${fr ? 'Travail en ligne' : 'Working Online'}</span></div>`;
      const list = body.querySelector('.xoe-list tbody') as HTMLElement;
      const ph = body.querySelector('.xoe-prev-h') as HTMLElement;
      const pb = body.querySelector('.xoe-prev-b') as HTMLElement;
      const paint = () => {
        list.innerHTML = mails.map((m) => `<tr tabindex="0" data-id="${m.id}" class="${m.id === cur ? 'sel' : ''}${read.includes(m.id) ? '' : ' unread'}"><td>${read.includes(m.id) ? '' : iconImg('mail', 16)}</td><td>${esc(m.from)}</td><td>${esc(m.subject)}</td><td>${esc(m.date)}</td></tr>`).join('');
        const m = mails.find((x) => x.id === cur)!;
        ph.innerHTML = `<b>${esc(T.from)} :</b> ${esc(m.from)} &nbsp; <b>${esc(T.subj)}</b> ${esc(m.subject)}`;
        pb.textContent = m.body;
        const n = mails.filter((x) => !read.includes(x.id)).length;
        (body.querySelector('[data-count]') as HTMLElement).textContent = n ? `(${n})` : '';
        (body.querySelector('[data-st]') as HTMLElement).textContent = `${mails.length} ${fr ? 'message(s)' : 'message(s)'}, ${n} ${fr ? 'non lu(s)' : 'unread'}`;
      };
      const open = (id: string) => {
        cur = id;
        if (!read.includes(id)) { read.push(id); try { localStorage.setItem(READ, JSON.stringify(read)); } catch {} onRead(); }
        paint();
      };
      open(cur);
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const row = t.closest<HTMLElement>('tr[data-id]');
        if (row) { open(row.dataset.id!); return; }
        const x = t.closest<HTMLElement>('[data-x]')?.dataset.x;
        const m = mails.find((y) => y.id === cur)!;
        if (x === 'new') compose();
        else if (x === 'reply') compose(D.person.email, `Re: ${m.subject}`, '');
        else if (x === 'fwd') { if (m.id === 'chain') import('../dialogs').then((d) => d.msgbox(wm, S, { title: 'Outlook Express', text: T.fwdNo, icon: 'info' })); else compose(D.person.email, `Fwd: ${m.subject}`, m.body); }
        else if (x === 'print') ctx.open('cv');
        else if (x === 'sr') { xsnd.mail(); (body.querySelector('[data-st]') as HTMLElement).textContent = T.none; }
        else if (x === 'book') import('../dialogs').then((d) => d.msgbox(wm, S, { title: T.book, text: `${D.person.name}\n${D.person.email}\n${D.person.phone}\n${D.person.linkedin}`, icon: 'info' }));
      });
    },
  });
}
