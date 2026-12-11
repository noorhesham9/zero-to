import { useEffect, useRef, useState } from "react";

const links = [["Latest Projects", "#work"], ["About Us", "#studio"], ["Services", "#services"]];

export default function Header() {
  const [open, setOpen] = useState(false);
  const header = useRef(null);
  const menu = useRef(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => {
      if (event.type === "keydown" && event.key === "Escape") {
        setOpen(false);
        menu.current.focus();
      } else if (event.type === "pointerdown" && !header.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [open]);

  return (
    <header className="site-header" ref={header}>
      <div className="shell header-inner">
        <a className="wordmark" href="#home" aria-label="Zero To home" onClick={() => setOpen(false)}>
          <img src="/Zero-To-logoWhite.svg" width="24" height="32" alt="" /> Zero To
        </a>
        <button className="menu-toggle" ref={menu} type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"} <span aria-hidden="true">{open ? "×" : "+"}</span>
        </button>
        <nav aria-label="Main navigation" id="site-nav" className={open ? "nav open" : "nav"} onClick={() => setOpen(false)}>
          {links.map(([name, href]) => <a key={href} href={href}>{name}</a>)}
          <a className="mobile-philosophy" href="#philosophy">Philosophy</a>
        </nav>
        <a className="header-contact" href="#contact" onClick={() => setOpen(false)}>Contact <span aria-hidden="true">↗</span></a>
      </div>
    </header>
  );
}
