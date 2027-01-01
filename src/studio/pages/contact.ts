import { copied } from '../core/audience';
import { $, copyOn, D, esc, icon, link, t } from '../core/dom';
import { show } from './dialog';

export function contact() {
  const { me } = D, [name, domain] = me.email.split('@');
  show('tiny', `<section class="stack"><div class="label">${t.titles.contact}</div><h2 id="panelTitle">${t.talk}</h2><div class="lines"><a href="mailto:${esc(me.email)}"><span class="mail">${esc(name)}<wbr>@${esc(domain)}</span>${icon('open')}</a>${link(me.linkedin, 'LinkedIn', '')}${link(me.github, 'GitHub', '')}</div><div class="row">${link(me.cv, t.cvSee, 'primary', 'cv')}<button type="button" id="copyMail" class="outline" aria-live="polite">${icon('copy')} ${t.copyMail}</button></div></section>`);
  copyOn($('#copyMail'), me.email, t.mailCopied, () => copied('mailcopy'));
}
