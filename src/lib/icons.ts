/* Line icons drawn for the console UI (24×24 grid). */
export const ICONS: Record<string, { d: string; fill?: boolean; w?: number }> = {
  power: { d: '<path d="M12 3.2v8"/><path d="M6.4 6.9a8 8 0 1 0 11.2 0"/>' },
  search: { d: '<circle cx="10.5" cy="10.5" r="6.3"/><path d="m15.3 15.3 5 5"/>' },
  gear: { d: '<circle cx="12" cy="12" r="2.8"/><circle cx="12" cy="12" r="6.6"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>' },
  grid: { d: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.6"/>' },
  home: { d: '<path d="M4 11 12 4.2l8 6.8v8.6a.6.6 0 0 1-.6.6H15v-6H9v6H4.6a.6.6 0 0 1-.6-.6z"/>' },
  sound: { d: '<path d="M4 9.5h3.5L12 5.6v12.8l-4.5-3.9H4z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>' },
  mute: { d: '<path d="M4 9.5h3.5L12 5.6v12.8l-4.5-3.9H4z"/><path d="m16 9.6 4.8 4.8M20.8 9.6 16 14.4"/>' },
  user: { d: '<circle cx="12" cy="8.4" r="3.8"/><path d="M4.6 20c1.3-3.6 4.1-5.4 7.4-5.4s6.1 1.8 7.4 5.4"/>' },
  play: { d: '<path d="M8 5.4v13.2l10.6-6.6z"/>', fill: true },
  close: { d: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>' },
  info: { d: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4M12 7.7v.1"/>' },
  restart: { d: '<path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.3"/><path d="M4.6 4.4v4h4"/>' },
  dots: { d: '<circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/>', fill: true },
  globe: { d: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6s1.2-6.2 3.6-8.6z"/>' },
  mail: { d: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/>' },
  chart: { d: '<path d="M4 20h16"/><path d="M7 16.5V12M12 16.5V6.5M17 16.5v-7"/>' },
  doc: { d: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 12h6M9.5 15.5h6"/>' },
  link: { d: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>' },
  github: { d: '<path d="M12 2.8a9.3 9.3 0 0 0-2.9 18.1c.5.1.6-.2.6-.5v-1.7c-2.6.6-3.1-1.2-3.1-1.2-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1 2.8.8.1-.6.3-1 .6-1.3-2-.2-4.2-1-4.2-4.6 0-1 .4-1.9 1-2.5-.1-.2-.4-1.2.1-2.5 0 0 .8-.2 2.6 1a8.8 8.8 0 0 1 4.7 0c1.8-1.2 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.5 0 3.6-2.2 4.4-4.2 4.6.3.3.6.9.6 1.8v2.6c0 .3.2.6.6.5A9.3 9.3 0 0 0 12 2.8z"/>', fill: true },
  linkedin: { d: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.6v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.4-2.6s2.1.9 2.1 2.6V16"/>' },
  chat: { d: '<path d="M4.5 19.5 6 15.8A7.8 7.8 0 1 1 9 18.6z"/>' },
  phone: { d: '<rect x="7" y="3" width="10" height="18" rx="2.4"/><path d="M11 17.6h2"/>' },
  store: { d: '<path d="M5 8.2h14l-1.1 12a1 1 0 0 1-1 .9H7.1a1 1 0 0 1-1-.9z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>' },
  folder: { d: '<path d="M3.8 7.2a1.6 1.6 0 0 1 1.6-1.6h4l2 2.2h7.2a1.6 1.6 0 0 1 1.6 1.6v8.4a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6z"/>' },
  down: { d: '<path d="M6.5 9.5 12 15l5.5-5.5"/>' },
  left: { d: '<path d="M14.5 6.5 9 12l5.5 5.5"/>' },
  right: { d: '<path d="M9.5 6.5 15 12l-5.5 5.5"/>' },
  copy: { d: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>' },
  briefcase: { d: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/>' },
  code: { d: '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>' },
  pad: { d: '<path d="M7.5 7.5h9a4.5 4.5 0 0 1 4.3 5.8l-1.1 3.6a2.2 2.2 0 0 1-3.8.7L14 15.5h-4l-1.9 2.1a2.2 2.2 0 0 1-3.8-.7l-1.1-3.6a4.5 4.5 0 0 1 4.3-5.8z"/><path d="M8 10.5v3M6.5 12h3M15.6 11.2v.1M17.2 12.8v.1"/>' },
  spark: { d: '<path d="M12 3.5 13.9 10l6.6 2-6.6 2L12 20.5 10.1 14l-6.6-2 6.6-2z"/>' },
  pause: { d: '<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>', fill: true },
  full: { d: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' },
  download: { d: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>' },
  wallpaper: { d: '<rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M3.5 13.5l4.5-4 3.5 3 3-2.5 6 4.5M9 20h6M12 16.5V20"/>' },
  music: { d: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>' },
  film: { d: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4"/>' },
};

/** Inline SVG markup for scripts. */
export const svg = (name: string, cls = 'i') => {
  const ic = ICONS[name] ?? ICONS.info;
  return `<svg class="${cls}${ic.fill ? ' fill' : ''}" viewBox="0 0 24 24" aria-hidden="true">${ic.d}</svg>`;
};
