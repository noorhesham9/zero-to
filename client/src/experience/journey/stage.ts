// Where the journey lives in the page. The section is as long as the whole
// scroll; the surface is the sticky, viewport-sized layer that receives the
// pointer, because the shared canvas behind the page never does.
export interface Stage {
  section: HTMLElement;
  surface: HTMLElement;
}

let current: Stage | null = null;
export const stage = {
  get: () => current,
  set(next: Stage | null) {
    current = next;
  },
};

const room = (section: HTMLElement) => Math.max(1, section.offsetHeight - window.innerHeight);
const topOf = (section: HTMLElement) => section.getBoundingClientRect().top + window.scrollY;

/** Native scroll as a fraction of the journey, and back. Nothing smooths or captures the scroll. */
export const track = {
  get u() {
    if (!current) return 0;
    return Math.min(1, Math.max(0, -current.section.getBoundingClientRect().top / room(current.section)));
  },
  to(u: number) {
    if (current) window.scrollTo(0, topOf(current.section) + u * room(current.section));
  },
  /** On to what follows the journey on the page. */
  leave() {
    if (current) window.scrollTo(0, topOf(current.section) + current.section.offsetHeight);
  },
  /** How much of the viewport the section still covers, in viewport heights (negative once it is gone). */
  get left() {
    return current ? current.section.getBoundingClientRect().bottom / window.innerHeight : -1;
  },
};
