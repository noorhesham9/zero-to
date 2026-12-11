import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

// Route-change accessibility (Phase 02.2).
//
// After a client-side navigation (never on the initial load):
// - with a hash, focus moves to the target element (made programmatically focusable);
// - otherwise focus moves to the page's <h1> (or <main> when there is none);
// - on a path change, the new document title is announced in a polite live region.
// Focus is moved with preventScroll so it never fights the router's scroll restoration.

function focusTarget(element: HTMLElement) {
  if (!element.hasAttribute("tabindex") && element.tabIndex < 0) element.setAttribute("tabindex", "-1");
  element.focus({ preventScroll: true });
}

export function RouteFocus({ mainId = "main" }: { mainId?: string }) {
  const location = useLocation();
  const [announcement, setAnnouncement] = useState("");
  const previous = useRef<{ key: string; pathname: string } | null>(null);

  useEffect(() => {
    const last = previous.current;
    previous.current = { key: location.key, pathname: location.pathname };
    if (!last || last.key === location.key) return; // initial render, or no navigation

    const hashTarget = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    const main = document.getElementById(mainId);
    const heading = main?.querySelector<HTMLElement>("h1");
    const target = hashTarget ?? heading ?? main;
    if (target) focusTarget(target);

    if (last.pathname !== location.pathname) setAnnouncement(document.title);
  }, [location.key, location.pathname, location.hash, mainId]);

  return (
    <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true" data-testid="route-announcer">
      {announcement}
    </div>
  );
}
