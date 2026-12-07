// The Windows version that runs this visit: XP (2005), Vista (2007), 7 (2009) or 11 (2021). One engine (windows,
// programs, projects) for the whole family; edition.ts says what each version is and what changed from the one
// before (« Poste de travail » became « Ordinateur », MSN became Facebook…). Each version's design (screens,
// wallpapers, sounds, icons, stylesheet) lives in themes/<version>.ts and is fetched only when that version runs.
import { currentSystem, isWindows, WINDOWS, yearOf, type SystemId, type WinId } from '../registry';
import { EDITIONS, eraOf, type Edition, type L } from './edition';
import type { Strings } from './strings';

export const WIN: WinId = (() => { const s = currentSystem(); return isWindows(s) ? s : 'xp'; })();
/** The running version, as data (edition.ts). */
export const ED: Edition = EDITIONS[WIN];
/** A value that changed over the versions (see `eraOf`): `era({ xp: a, vista: b })`. */
export const era = <T,>(m: Partial<Record<WinId, T>> & { xp: T }): T => eraOf(WIN, m);
/** A label of the edition in the visit's language. */
export const tr = (x: L, fr: boolean) => (fr ? x.fr : x.en);

/** Shorthands over the edition, for the code that only needs a yes or a no. */
export const V = {
  id: WIN,
  year: yearOf(WIN),
  xp: WIN === 'xp',
  vista: WIN === 'vista',
  seven: WIN === 'seven',
  eleven: WIN === 'eleven',
  /** Vista and 7: glass, the orb. */
  aero: ED.look === 'aero',
  /** Vista and later: no « My », no Luna, Segoe UI. */
  modern: ED.look !== 'luna',
  superbar: ED.superbar,
  snap: ED.snap,
  /** The Facebook years: Facebook takes MSN's place, µTorrent LimeWire's, YouTube is on the desktop. */
  fb: ED.messenger.kind === 'facebook',
  name: ED.name,
  short: ED.short,
  build: ED.build,
  /** The upgrade door: the next Windows (Vista, 7, 11); after 11 the update leads to the console's year, 2026. */
  next: (WINDOWS[WINDOWS.indexOf(WIN) + 1] ?? 'console') as SystemId,
};

/** The system's year with today's day and time (the tray clock, the calendar). */
export function winDate(d = new Date()) { const x = new Date(d); x.setFullYear(V.year); return x; }

/** The icon of the way to write to Mohamed: MSN / Windows Live Messenger, then Facebook. */
export const MSG_ICON = ED.messenger.icon;
/** The file-sharing program of the era: LimeWire (XP, Vista), then µTorrent (7, 11). */
export const P2P = ED.p2p;
/** Mohamed's Facebook and YouTube, at the addresses of the era's web (web/*.ts draws them as they looked): the
 *  « profile.php?id= » of thefacebook (2005) and Facebook (2007), the username of 2009, HTTPS in 2021. */
const WEB = ED.browser.web;
export const FB_URL = WEB < 2006 ? 'http://www.thefacebook.com/profile.php?id=4815162342'
  : WEB < 2009 ? 'http://www.facebook.com/profile.php?id=4815162342'
  : `${WEB < 2021 ? 'http' : 'https'}://www.facebook.com/mohamedmelekchtourou`;
export const YT_URL = WEB < 2007 ? 'http://www.youtube.com/profile?user=mohamedmelekchtourou'
  : `${WEB < 2021 ? 'http' : 'https'}://www.youtube.com/user/mohamedmelekchtourou`;

/** Display names of the other systems, for the doors (Boot Camp, upgrade, restore points). */
export const SYS_NAME: Record<SystemId, string> = { xp: 'Windows XP', vista: 'Windows Vista', seven: 'Windows 7', eleven: 'Windows 11', mac: 'macOS', console: 'MMC Console' };
/** Where the upgrade door leads: « Passer à Windows Vista » (XP, Vista, 7), « Passer à MMC Console » (11). */
export const upgradeLabel = (fr: boolean) => (fr ? `Passer à ${SYS_NAME[V.next]}` : `Upgrade to ${SYS_NAME[V.next]}`);

type Over = Partial<Strings>;
const legal = (fr: boolean) => fr
  ? `Hommage fan-made, non affilié à Microsoft. Windows et ${V.name} sont des marques de Microsoft Corporation ; les autres noms appartiennent à leurs propriétaires. Fonds d’écran, icônes, logos et sons d’origine © Microsoft Corporation, repris en hommage ; merci à leurs sources (credits.txt).`
  : `Fan-made tribute, not affiliated with Microsoft. Windows and ${V.name} are trademarks of Microsoft Corporation; other names belong to their owners. Original wallpapers, icons, logos and sounds © Microsoft Corporation, used as a tribute; thanks to their sources (credits.txt).`;

/** The words of this version, over XP's (strings.ts). */
export function winStrings(lang: 'fr' | 'en'): Over {
  const fr = lang === 'fr';
  const common: Over = {
    aboutText: fr ? `Microsoft® ${V.name}\nÉdition MMC (portfolio) · Version 26.12\n\n${legal(true)}` : `Microsoft® ${V.name}\nMMC Edition (portfolio) · Version 26.12\n\n${legal(false)}`,
    soon: fr ? (n: string) => `« ${n} » sera installé lors de la prochaine mise à jour de ${V.name} Édition MMC.` : (n: string) => `“${n}” will be installed with the next update of ${V.name} MMC Edition.`,
  };
  if (V.xp) return common;
  const aero: Over = fr
    ? {
      start: 'Démarrer', myComputer: 'Ordinateur', myDocuments: 'Documents', myPictures: 'Images', myMusic: 'Musique',
      recentDocs: 'Éléments récents', connectTo: 'Connexion', msn: 'Windows Live Messenger', allPrograms: 'Tous les programmes',
      logOff: 'Fermer la session', shutDown: 'Arrêter', loggingOn: 'Bienvenue', welcome: 'Bienvenue', loggingOff: 'Fermeture de session…',
      shuttingDown: 'Arrêt en cours…', toBegin: 'Cliquez sur votre nom d’utilisateur', turnOff: 'Arrêter',
      logonHint: 'Ouvrez une session pour explorer les projets, ou écrire à Mohamed.',
      safeOff: 'L’ordinateur est éteint.', clickToRestart: 'Cliquez ou appuyez sur une touche pour le rallumer.',
    }
    : {
      start: 'Start', myComputer: 'Computer', myDocuments: 'Documents', myPictures: 'Pictures', myMusic: 'Music',
      recentDocs: 'Recent Items', connectTo: 'Connect To', msn: 'Windows Live Messenger', allPrograms: 'All Programs',
      logOff: 'Log off', shutDown: 'Shut down', loggingOn: 'Welcome', welcome: 'Welcome', loggingOff: 'Logging off…',
      shuttingDown: 'Shutting down…', toBegin: 'Click your user name to log on', turnOff: 'Shut down',
      logonHint: 'Log on to explore the projects, or to write to Mohamed.',
      safeOff: 'The computer is off.', clickToRestart: 'Click or press a key to turn it back on.',
    };
  if (V.vista) return { ...common, ...aero };
  if (V.seven) return { ...common, ...aero, msn: 'Facebook' };
  // Windows 11
  return {
    ...common, ...aero,
    ...(fr
      ? {
        myComputer: 'Ce PC', recentDocs: 'Nos recommandations', allPrograms: 'Toutes les applications', msn: 'Facebook', ie: 'Microsoft Edge', ieSub: 'Navigateur',
        logOff: 'Se déconnecter', shutDown: 'Arrêter', loggingOff: 'Déconnexion', shuttingDown: 'Arrêt en cours', loggingOn: 'Bienvenue',
        toBegin: 'Se connecter', search: 'Rechercher', controlPanel: 'Panneau de configuration', help: 'Obtenir de l’aide',
      }
      : {
        myComputer: 'This PC', recentDocs: 'Recommended', allPrograms: 'All apps', msn: 'Facebook', ie: 'Microsoft Edge', ieSub: 'Browser',
        logOff: 'Sign out', shutDown: 'Shut down', loggingOff: 'Signing out', shuttingDown: 'Shutting down', loggingOn: 'Welcome',
        toBegin: 'Sign in', search: 'Search', controlPanel: 'Control Panel', help: 'Get Help',
      }),
  };
}

/** What the command prompt says at the top, and `ver`. */
export const cmdBanner = (fr: boolean) => {
  const v = fr ? 'version' : 'Version';
  const head = V.xp ? `Microsoft Windows XP [${v} ${V.build}]` : `Microsoft Windows [${v} ${V.build}${V.eleven ? '.0' : ''}]`;
  const copy = V.xp ? '(C) Copyright 1985-2001 Microsoft Corp.' : V.eleven ? '(c) Microsoft Corporation.' : `Copyright (c) ${V.vista ? 2006 : 2009} Microsoft Corporation.`;
  return `${head} · ${fr ? 'Édition MMC' : 'MMC Edition'}\n${copy} · ${fr ? 'hommage fan-made' : 'fan-made tribute'}`;
};
export const verLine = (fr: boolean) => (V.xp ? `Microsoft Windows XP [${fr ? 'version' : 'Version'} ${V.build}]` : `Microsoft Windows [${fr ? 'version' : 'Version'} ${V.build}${V.eleven ? '.0' : ''}]`);
/** System Properties: the service pack of each version (11: its feature update). */
export const servicePack = ED.servicePack;

/** The user folder of this version: « Documents and Settings » until XP, « Utilisateurs » from Vista on. */
export const userRoot = (fr: boolean) => (V.xp ? 'C:\\Documents and Settings\\Mohamed' : `C:\\${fr ? 'Utilisateurs' : 'Users'}\\Mohamed`);

/** Where the version keeps its wallpaper (XP keeps its old key; Médias › « Fond d'écran XP » writes it). */
export const WALL_KEY = V.xp ? 'mmc-xp-wall' : `mmc-${WIN}-wall`;
