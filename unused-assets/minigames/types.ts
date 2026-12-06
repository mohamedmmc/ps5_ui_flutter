// Contract between a project page (the host) and its mini-game.
// A mini-game is a module `src/scripts/games/<slug>.ts` whose default export mounts the game in `host.root`.
// The host owns the overlay: title bar, « Quitter » (Escape / B), the result screen, the best score and the trophy.
// The game only plays: a short « how to play » card, 30 to 60 seconds of play, then one call to `host.onEnd`.

export interface MiniGameResult {
  /** Reached the goal (shown as a win, and earns the visitor's mini-game trophy). */
  won: boolean;
  /** Higher is better; the host keeps the best one. */
  score: number;
  /** Short human result, e.g. « 6 / 8 drapeaux », « 3 flags » — already in host.lang. */
  label: string;
}

export interface MiniGameHost {
  lang: 'fr' | 'en';
  /** Empty, focusable-free container that fills the overlay (position: relative; width/height 100%). */
  root: HTMLElement;
  /** Project accent colour (CSS colour string). */
  accent: string;
  /** Reduced motion asked by the system or by Settings: keep animations minimal. */
  reduced: boolean;
  /** Call once when the run is over (time up, all rounds played, or goal reached). */
  onEnd: (result: MiniGameResult) => void;
}

export interface MiniGame {
  /** Stop timers, animation frames, listeners and audio; the host then empties `root`. */
  destroy(): void;
}

export type MountMiniGame = (host: MiniGameHost) => MiniGame;
