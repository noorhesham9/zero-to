// The entrance plays once per browser session, from the top of the page.
const once = "zero-to:00a:seen";
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function seen() {
  try {
    return sessionStorage.getItem(once) === "yes";
  } catch {
    return false;
  }
}

export function remember() {
  try {
    sessionStorage.setItem(once, "yes");
  } catch {
    return;
  }
}

/** Reduced motion, a repeat visit, a deep link or a restored scroll position goes straight to the hero. */
export const skipsIntro = () => reducedMotion.matches || seen() || !!location.hash || window.scrollY > 0;
