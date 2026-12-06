import type { T } from './projects';

/* Mini-games offered from a game's title screen. The game itself is `src/scripts/games/<slug>.ts`;
   the entry only shows once the slug is in `readyGames` (and in the import map of src/scripts/minigame.ts). */
export const readyGames = new Set<string>(['cyber-cv', 'guess-the-flag', 'the-landlord']);
export const miniGames: Record<string, { title: T; pitch: T }> = {
  'the-landlord': {
    title: { fr: 'Réservation express', en: 'Express booking' },
    pitch: { fr: 'Réservez un appartement à La Marsa sur les vrais écrans de l’app, en 45 secondes.', en: 'Book an apartment in La Marsa on the app’s real screens, in 45 seconds.' },
  },
  'guess-the-flag': {
    title: { fr: 'Drapeaux express', en: 'Flag rush' },
    pitch: { fr: 'Huit drapeaux, sept secondes chacun.', en: 'Eight flags, seven seconds each.' },
  },
  'cyber-cv': {
    title: { fr: 'Mini-CTF', en: 'Mini-CTF' },
    pitch: { fr: 'Trois flags cachés dans un terminal, une minute pour les trouver.', en: 'Three flags hidden in a terminal, one minute to find them.' },
  },
  'oiia-swing': {
    title: { fr: 'Swing 2D', en: 'Swing 2D' },
    pitch: { fr: 'Restez en l’air le plus longtemps possible.', en: 'Stay in the air as long as you can.' },
  },
};
