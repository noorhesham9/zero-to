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
// has the key "default", whatever its URL, so that key alone cannot tell entries apart. A fresh
// visit therefore gets a key of its own and is never restored (it starts at the top, or at its
// #hash target); a reload or a back/forward document load restores the position saved for its URL.
const documentLoadKey = (() => {
  const navigation = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  return navigation && navigation.type !== "navigate" ? null : `fresh-${Date.now()}`;
})();
// Entries the browser creates outside the router (a #hash typed into the address bar) also have
// the key "default", so the URL is part of the key as well.
const scrollKey = (location: Location) => {
  if (location.key !== "default") return location.key;
  const url = `${location.pathname}${location.search}${location.hash}`;
  return documentLoadKey ? `${documentLoadKey}:${url}` : url;
};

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
