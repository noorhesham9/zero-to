import { motionScheduler } from "../motion/gsapRuntime";
import type { Journey } from "../journey/journey";
import { end } from "./timing";

export function newTake(journey: Journey, direct: boolean) {
  return {
    journey,
    /** True when this preparation has no entrance film (repeat visit, deep link, reduced motion). */
    direct,
    film: 2,
    visual: 0,
    ready: false,
    failed: false,
    assembled: false,
    font: false,
    hero: 0,
    pictures: null as ImageBitmap[] | null,
    transfer: () => 0,
    releasePictures: () => {},
    project: undefined as
      | undefined
      | ((x: number, y: number, z: number) => number[]),
    redraw: () => motionScheduler.requestRender(),
    arrive() {
      this.film = end;
      this.visual = 1;
      this.releasePictures();
      this.journey.arrive();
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
