import { motionScheduler } from "../motion/gsapRuntime";
import { end } from "./timing";

export function newTake() {
  return {
    visible: true,
    film: 2,
    visual: 0,
    ready: false,
    failed: false,
    assembled: false,
    font: false,
    pictures: null as ImageBitmap[] | null,
    transfer: () => 0,
    releasePictures: () => {},
    project: undefined as
      | undefined
      | ((x: number, y: number, z: number) => number[]),
    live: {
      age: 0,
      px: 0,
      py: 0,
      x: 0,
      y: 0,
      hold: 0,
      redraw: () => motionScheduler.requestRender(),
    },
    arrive() {
      this.film = end;
      this.visual = 1;
      this.releasePictures();
      this.live.redraw();
    },
  };
}
export type Take = ReturnType<typeof newTake>;
let current: Take | null = null;
const listeners = new Set<() => void>();
export const channel = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get: () => current,
  set(value: Take | null) {
    current = value;
    for (const fn of listeners) fn();
  },
};
