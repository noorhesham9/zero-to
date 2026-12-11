import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { primaryNavigation, type NavItem } from "../routing/navigation";
import { paths } from "../routing/routes";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { IconButton } from "../../components/ui/primitives";

// Persistent site header (navigation / HUD layer).
// Desktop and tablet (≥ 768 px): logo + inline primary navigation.
// Mobile (< 768 px): logo + "Menu" button that opens a fullscreen modal menu.
// Only one "Main navigation" landmark is exposed at a time: the inline nav is display:none on
// mobile, and the menu's nav exists only while the menu is open.

const MENU_ID = "site-menu";
const DESKTOP_QUERY = "(min-width: 768px)";

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="nav-list" role="list">
      {primaryNavigation.map((item: NavItem) => (
        <li key={item.label}>
          {item.kind === "route" ? (
            <NavLink to={item.to} end={item.to === "/"} onClick={onNavigate}>{item.label}</NavLink>
          ) : (
            <Link to={item.to} onClick={onNavigate}>{item.label}</Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the menu on any navigation (including browser back/forward).
  useEffect(() => setOpen(false), [location.key]);

  // Close the menu if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => { if (query.matches) setOpen(false); };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <header className="site-header" data-theme="origin" data-layer="navigation">
      <div className="shell header-inner">
        <Link className="wordmark" to={paths.home} aria-label="Zero To home">
          <img src="/Zero-To-logoWhite.svg" width="24" height="32" alt="" />
          <span aria-hidden="true">Zero To</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <NavLinks />
        </nav>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls={MENU_ID}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          Menu <span aria-hidden="true">+</span>
        </button>
      </div>
      <ModalDialog id={MENU_ID} className="menu-dialog" label="Site menu" open={open} onClose={() => setOpen(false)}>
        <div className="menu-panel" data-theme="origin">
          <div className="shell menu-top">
            <span className="wordmark" aria-hidden="true">
              <img src="/Zero-To-logoWhite.svg" width="24" height="32" alt="" /> Zero To
            </span>
            <IconButton className="menu-close" label="Close menu" icon="×" onClick={() => setOpen(false)} autoFocus />
          </div>
          <nav className="shell menu-nav" aria-label="Main navigation">
            <NavLinks onNavigate={() => setOpen(false)} />
          </nav>
        </div>
      </ModalDialog>
    </header>
  );
}
