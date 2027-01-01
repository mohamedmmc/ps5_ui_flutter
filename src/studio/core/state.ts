// What several parts of the studio read and change.
import type { Driver } from '../scene/renderer';

export const state = {
  /** The project of the dock: its place in D.items. */
  chosen: 0,
  /** The project under the pointer in the dock, or -1. */
  preview: -1,
  filter: 0,
  query: '',
  /** What draws the desk, once it is ready. */
  driver: null as Driver | null,
};
