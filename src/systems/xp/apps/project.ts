// A project opens as a program. On the left, the blue « Tâches » pane (links, screenshots, trailer, other places,
// details). On the right, the window asks « Que voulez-vous faire ? » with the project's picture and the same actions
// as the console's title screen, then shows a strip of pictures (trailer posters open Windows Media Player, screenshots
// open the Picture Viewer), the summary, the numbers, the features, the key points, the stack and the credits.
// On a phone the tasks become a toolbar under the title bar, so they stay at hand while the page scrolls.
import { iconImg } from '../icons';
import { blockHtml, initBlocks, type BlockUi } from '../../../scripts/blocks';
import type { Ctx, XProject } from '../types';
import type { WM } from '../wm';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const host = (url: string) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; } };

/** One collapsible section of the blue task pane. */
export const pane = (title: string, body: string, open = true) =>
  `<details class="xtp-s"${open ? ' open' : ''}><summary>${esc(title)}</summary><div class="xtp-b">${body}</div></details>`;
export const paneLink = (icon: string, label: string, attrs: string) =>
  `<button type="button" class="xtp-l" ${attrs}>${iconImg(icon, 16)}<span>${esc(label)}</span></button>`;

/** Each kind of link has its own icon: Internet Explorer for a website, the two stores, a console for GitHub. */
const LINK_ICON: Record<string, string> = { website: 'ie', appStore: 'appstore', playStore: 'playstore', huawei: 'app', github: 'cmd' };

export function openProject(wm: WM, ctx: Ctx, p: XProject) {
  const { S } = ctx;
  const parent = p.parent ? ctx.bySlug(p.parent) : undefined;
  const live = p.links.find((l) => l.kind === 'website');
  const hasVideo = p.videos.length > 0;
  const liveLabel = p.liveKind === 'play' ? S.actPlay : p.liveKind === 'site' ? S.actSite : S.actLive;
  const liveShort = p.liveKind === 'play' ? S.tbPlay : p.liveKind === 'site' ? S.tbSite : S.tbLive;
  return wm.open({
    id: `project:${p.slug}`,
    title: p.name,
    icon: p.icon,
    width: 880,
    height: 620,
    minWidth: 360,
    path: p.href,
    cls: 'xw-app',
    build: (body, win) => {
      const tasks = [
        ...p.links.map((l) => paneLink(LINK_ICON[l.kind] ?? 'globe', l.label, `data-url="${esc(l.url)}"`)),
        hasVideo ? paneLink('wmp', S.actTrailer, `data-open="wmp:${p.slug}"`) : '',
        p.gallery.length ? paneLink('pictures', S.viewShots(p.gallery.length), `data-open="viewer:${p.slug}:0"`) : '',
        // back to the future: the game's ISO in the emulator, then the time tunnel to its title screen on the console
        paneLink('emu', S.runEmu, `data-open="emu:${p.slug}"`),
      ].join('');
      const details = `<dl class="xtp-dl">
        <dt>${esc(p.name)}</dt><dd>${esc(p.category)}</dd>
        <dd>${esc(S.year)} : ${p.year}</dd><dd>${esc(S.status)} : ${esc(p.status)}</dd>
        <dd>${esc(S.role)} : ${esc(p.role)}</dd><dd>${esc(S.period)} : ${esc(p.period)}</dd></dl>`;
      const places = [
        paneLink('projects', S.myProjects, 'data-open="folder:projects"'),
        parent ? paneLink(parent.icon, `${S.parentGame} : ${parent.name}`, `data-open="project:${parent.slug}"`) : '',
        p.dlc.length || parent ? paneLink('folder', ctx.D.shelves.find((s) => s.id === p.shelf)?.group ?? p.name, `data-open="folder:shelf:${p.shelf}"`) : '',
        paneLink('desktopIcon', S.desktop, 'data-open="desktop"'),
      ].join('');

      // « Que voulez-vous faire ? »: the console's title-screen menu, worded the XP way (big icon, bold verb, grey hint).
      const act = (icon: string, label: string, sub: string, attrs: string) =>
        `<li><button type="button" class="xpj-act" ${attrs}>${iconImg(icon, 32)}<span><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button></li>`;
      const liveAct = live ? act(p.liveKind === 'play' ? 'gamepad' : 'ie', liveLabel, host(live.url), `data-url="${esc(live.url)}"`) : '';
      const actions = [
        p.liveKind === 'play' ? liveAct : '',
        hasVideo ? act('wmp', S.actTrailer, S.actTrailerSub, `data-open="wmp:${p.slug}"`) : '',
        p.liveKind !== 'play' ? liveAct : '',
        p.gallery.length ? act('pictures', S.actShots, S.actShotsSub(p.gallery.length), `data-open="viewer:${p.slug}:0"`) : '',
        act('docs', S.actRead, S.actReadSub, 'data-go="read"'),
        act('error', S.actClose, '', 'data-close'),
      ].join('');
      const cover = `<figure class="xpj-cover${p.coverLogo ? ' logo' : p.coverTall ? ' tall' : ''}" style="--tile:${esc(p.tileBg)}"><img src="${p.cover}" alt="" decoding="async"></figure>`;

      // the strip: trailer and clips first (poster + play mark), then every screenshot
      const vids = p.videos
        .map((v) => `<button type="button" class="xpj-th vid${v.orientation === 'portrait' ? ' tall' : ''}" data-open="wmp:${p.slug}@${esc(v.src)}" title="${esc(v.title)}"><img src="${v.poster}" alt="" loading="lazy" decoding="async"><i aria-hidden="true"></i><span>${esc(v.title)}</span></button>`)
        .join('');
      const shots = p.gallery
        .map((g, i) => `<button type="button" class="xpj-th${g.h > g.w ? ' tall' : ''}" data-open="viewer:${p.slug}:${i}" aria-label="${esc(S.actShots)} ${i + 1}"><img src="${g.src}" srcset="${g.srcset}" sizes="240px" width="${g.w}" height="${g.h}" alt="" loading="lazy" decoding="async"></button>`)
        .join('');

      // the phone toolbar: the same tasks, with short labels under the icons
      const tb = (icon: string, label: string, attrs: string) => `<button type="button" class="xtb" ${attrs}>${iconImg(icon, 24)}<span>${esc(label)}</span></button>`;
      const tools = [
        live && p.liveKind === 'play' ? tb('gamepad', liveShort, `data-url="${esc(live.url)}"`) : '',
        hasVideo ? tb('wmp', S.tbTrailer, `data-open="wmp:${p.slug}"`) : '',
        live && p.liveKind !== 'play' ? tb('ie', liveShort, `data-url="${esc(live.url)}"`) : '',
        p.gallery.length ? tb('pictures', S.tbShots, `data-open="viewer:${p.slug}:0"`) : '',
        ...p.links.filter((l) => l.kind !== 'website').map((l) => tb(LINK_ICON[l.kind] ?? 'globe', l.label, `data-url="${esc(l.url)}"`)),
        tb('docs', S.tbRead, 'data-go="read"'),
      ].join('');

      // the project's templates, drawn as in the console page but in the window (the steps become a Back / Next wizard)
      const bui: BlockUi = {
        prev: S.bkPrev, next: S.bkNext, open: S.bkOpen, slide: S.bkSlide, remote: S.bkRemote, pick: S.bkPick, explore: S.bkExplore,
        clear: S.bkClear, sign: S.bkSign, signed: S.bkSigned, signHere: S.bkSignHere,
        link: (slug) => `role="button" tabindex="0" data-open="project:${slug}"`,
        ext: (url) => `role="button" tabindex="0" data-url="${esc(url)}"`,
        nameOf: (slug) => ctx.bySlug(slug)?.name ?? slug,
        icon: p.iconLarge,
      };
      const blocks = (where: string[]) => p.blocks.filter((b) => where.includes(b.at)).map((b) => `<section class="xpj-bk"><h3>${esc(b.title)}</h3>${blockHtml(b, bui, false)}</section>`).join('');

      body.innerHTML = `
        <div class="xw-menu">${[S.file, S.edit, S.view, S.favorites, S.tools, S.helpMenu].map((m) => `<span>${esc(m)}</span>`).join('')}</div>
        <div class="xw-tools xpj-tools">${tools}</div>
        <div class="xw-split">
          <aside class="xtp">${pane(S.projectTasks, tasks)}${pane(S.otherPlaces, places)}${pane(S.details, details)}</aside>
          <div class="xw-doc xpj" style="--accent:${p.accent}">
            <header class="xpj-head">
              <img class="xpj-ic" src="${p.iconLarge}" width="72" height="72" alt="">
              <div><p class="xpj-k">${esc(p.category)} · ${p.year}</p><h2>${esc(p.name)}</h2><p class="xpj-tag">${esc(p.tagline)}</p></div>
              ${p.metric ? `<div class="xpj-metric"><b>${esc(p.metric.value)}</b><small>${esc(p.metric.label)}</small></div>` : ''}
            </header>
            <section class="xpj-start">
              ${cover}
              <div class="xpj-do"><h3>${esc(S.whatToDo)}</h3><ul class="xpj-acts">${actions}</ul></div>
            </section>
            ${blocks(['title'])}
            ${vids || shots ? `<section><h3>${esc(S.pictures)}</h3><div class="xpj-strip">${vids}${shots}</div></section>` : ''}
            ${blocks(['media', 'gameplay'])}
            <section data-sec="read"><h3>${esc(S.summary)}</h3><p>${esc(p.summary)}</p></section>
            ${p.news ? `<section class="xpj-news"><h3>${esc(p.news.title)}</h3><p>${esc(p.news.text)}</p></section>` : ''}
            ${p.facts.length ? `<section><h3>${esc(S.numbers)}</h3><table class="xlv"><tbody>${p.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>` : ''}
            ${blocks(['results'])}
            ${p.features.length ? `<section><h3>${esc(S.features)}</h3><ol class="xpj-feat">${p.features.map((f) => `<li><b>${esc(f.title)}</b><span>${esc(f.text)}</span></li>`).join('')}</ol></section>` : ''}
            <section><h3>${esc(S.highlights)}</h3><ul class="xpj-hl">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></section>
            <section><h3>${esc(S.stack)}</h3><p class="xpj-tech">${p.tech.map((t) => `<button type="button" data-open="search:${esc(t)}" title="${esc(S.searchFor(t))}">${esc(t)}</button>`).join('')}</p></section>
            ${blocks(['dlc'])}
            ${p.credits ? `<section><h3>${esc(S.credits)}</h3><p class="xpj-small">${esc(p.credits.note)}</p><ul class="xpj-credits">${p.credits.items.map((c) => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.title)}</a> · ${esc(c.author)} · ${esc(c.license)}</li>`).join('')}</ul></section>` : ''}
          </div>
        </div>
        <div class="xw-status"><span>${iconImg('globe', 16)} ${esc(S.done)}</span><span>${esc(p.org)}</span></div>`;

      initBlocks(body);
      // links drawn as buttons (role="button") open with Enter, like the real ones
      body.addEventListener('keydown', (e) => {
        const t = e.target as HTMLElement;
        if (e.key === 'Enter' && t.matches('[role="button"][data-open], [role="button"][data-url]')) { e.preventDefault(); t.click(); }
      });
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const url = t.closest<HTMLElement>('[data-url]')?.dataset.url;
        if (url) { window.open(url, '_blank', 'noopener'); return; }
        if (t.closest('[data-close]')) { win.close(); return; }
        const go = t.closest<HTMLElement>('[data-go]')?.dataset.go;
        if (go) {
          const sec = body.querySelector<HTMLElement>(`[data-sec="${go}"]`);
          sec?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
          return;
        }
        const open = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (open) ctx.open(open);
      });
    },
  });
}
