// The console's four places, shared by the top bar's tabs and the phone's bottom tab bar.
import { t, paths } from '../i18n';
import type { Lang } from '../data/projects';
import { homeOf } from '../systems/registry';

export type Tab = 'games' | 'media' | 'library' | 'profile';

export function navTabs(lang: Lang): { id: Tab; label: string; href: string; icon: string }[] {
  const u = t(lang);
  return [
    { id: 'games', label: u.navGames, href: homeOf('console', lang), icon: 'pad' },
    { id: 'media', label: u.navMedia, href: paths.media[lang], icon: 'play' },
    { id: 'library', label: u.navLibrary, href: paths.library[lang], icon: 'grid' },
    { id: 'profile', label: u.navProfile, href: paths.profile[lang], icon: 'user' },
  ];
}
