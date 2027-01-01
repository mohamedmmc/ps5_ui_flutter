import { t } from '../core/dom';
import { state } from '../core/state';
import { show } from './dialog';

export function help() {
  const h = t.help, line = ([what, how]: string[]) => `<span>${what}<small>${how}</small></span>`;
  // Without WebGL the desk is a picture: there is nothing to turn.
  const lines = [...(state.driver?.flat ? [] : [h.turn, h.zoom, h.back]), ...h.lines];
  show('tiny helpBox', `<div class="stack"><h2 id="panelTitle">${h.title}</h2><div class="lines">${lines.map(line).join('')}</div><p>${h.text}</p></div>`);
}
