import { Outlet, ScrollRestoration, type Location } from "react-router-dom";
import { SkipLink } from "../../components/accessibility/SkipLink";
import { RouteFocus } from "../../components/accessibility/RouteFocus";
import { SceneHost } from "./SceneHost";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

// Persistent application shell (layout route). It is mounted once and stays mounted across
// every route change; only the <Outlet /> content inside <main> changes.
//
// Layer order (back to front), see LAYER-AND-STACKING-CONTRACT.md:
//   base background (body) → scene host (empty) → semantic DOM (header/main/footer)
//   → navigation → menus/dialogs (native top layer) → announcements (visually hidden)
// Scroll positions are stored per history entry key. The entry the document was loaded into always
// has the key "default", whatever its URL, so such entries are kept by URL. A fresh visit forgets
// what an earlier visit saved for its URL (it starts at the top, or at its #hash target); a reload
// or a back/forward document load restores the position this one leaves behind.
const POSITIONS = "react-router-scroll-positions"; // the router's own storage key
const urlKey = (location: Pick<Location, "pathname" | "search" | "hash">) => `${location.pathname}${location.search}${location.hash}`;
(function forgetEarlierVisit() {
  const navigation = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (navigation && navigation.type !== "navigate") return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(POSITIONS) ?? "{}") as Record<string, number>;
    delete saved[urlKey(window.location)];
    sessionStorage.setItem(POSITIONS, JSON.stringify(saved));
  } catch {
    // Storage is blocked or damaged: there is nothing to restore either.
  }
})();
const scrollKey = (location: Location) => (location.key === "default" ? urlKey(location) : location.key);

export function AppShell() {
  return (
    <div className="app" data-theme="origin">
      <SceneHost />
      <SkipLink />
      <SiteHeader />
      <main id="main" className="layer layer--content" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
      <RouteFocus />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}
