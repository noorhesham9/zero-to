// GSAP wiring (Phase 02.4). LAZY: imported only by motion features (the diagnostics labs in this
// phase). The normal public bundle never imports this module, so GSAP is not downloaded on
// public routes. GSAP 3.15.1 (Standard License, accepted by the owner), official APIs only.

import { gsap } from "gsap";
import { getRenderBridge, setMotionClock } from "../rendering/renderBridge";
import { MotionScheduler, type MotionTicker } from "./scheduler";

// GSAP calls ticker listeners as (time in s, deltaTime in ms, frame); its own root-timeline update
// is the first listener, so motion consumers always see values that are already updated.
const gsapTicker: MotionTicker = {
  add: (callback) => gsap.ticker.add(callback),
  remove: (callback) => gsap.ticker.remove(callback),
};

// Phase 02.6: the renderer reads GSAP's tick counter to recognise sustained 3D animation.
setMotionClock(() => gsap.ticker.frame);

/** The application's motion scheduler: GSAP's ticker + the shared renderer's bridge. */
export const motionScheduler = new MotionScheduler(gsapTicker, getRenderBridge);

/** Number of animations currently scheduled on GSAP's global timeline (diagnostics). */
export const gsapActiveAnimations = () => gsap.globalTimeline.getChildren(true, true, true).filter((child) => child.isActive()).length;

export { gsap };
