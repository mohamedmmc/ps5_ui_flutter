// The Mac's own sounds (public/media/mac/sounds/, © Apple Inc., thanked in About This Mac): the startup chime, the
// feedback of the volume and Mail's « sent ». A real Mac makes no other sound in what the site shows (the login window,
// Mission Control, the genie, Control Center, Time Machine are silent), so neither does this one.
import { loadSample, sample } from '../../scripts/sound';

const M = '/media/mac/sounds/';
const CHIME = `${M}chime.mp3`;

export const macSnd = {
  /** The startup chime (the F-sharp major chord Big Sur brought back); `fallback` where the file cannot be read. */
  chime: (fallback?: () => void) => sample(CHIME, { vol: 0.3, fallback }),
  /** « Play feedback when volume is changed »: the Mac's little pop. */
  volume: () => sample(`${M}volume.wav`, { vol: 0.35, wait: 0.4 }),
  /** Mail's whoosh when a message leaves. */
  sent: () => sample(`${M}mail-sent.mp3`, { vol: 1 }),
};

/** The chime plays the moment the apple appears: fetch it beforehand. */
export const preloadChime = () => loadSample(CHIME);
