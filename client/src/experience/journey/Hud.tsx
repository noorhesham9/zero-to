import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { sectionHref, sections } from "../../app/routing/routes";
import { ModalDialog } from "../../components/ui/ModalDialog";
import type { Journey } from "./journey";
import { ending } from "./length";
import { createTone } from "./tone";
import "./hud.css";

const logo = "/Zero-To-logoWhite.svg";
const links = [
  { label: "OUR WORK", to: sectionHref(sections.work) },
  { label: "SERVICES", to: sectionHref(sections.services) },
  { label: "PROCESS" }, // no destination exists yet
  { label: "ABOUT", to: sectionHref(sections.about) },
  { label: "CONTACT", to: sectionHref(sections.contact) },
];
const ribbons = ["Foreground", "Upper", "Lower"];
const billboards = ["Believers Gym", "Al Hashimia Farms", "Solarium", "Interior"];
const wave = [7, 16, 24, 12, 18, 9, 5];

/** Navigation of the opening journey. It replaces the site header while the journey is on screen. */
export function Hud({ journey, opacity, inert }: { journey?: Journey; opacity: number; inert: boolean }) {
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sounding, setSounding] = useState(false);
  const root = useRef<HTMLElement>(null);
  const tone = useRef<ReturnType<typeof createTone>>();

  useEffect(() => {
    root.current?.toggleAttribute("inert", inert);
    if (inert) setOpen(false);
  }, [inert]);
  useEffect(() => {
    if (!journey) return;
    journey.menu = open;
    return () => {
      journey.menu = false;
    };
  }, [journey, open]);
  useEffect(() => {
    if (journey) journey.paused = paused;
  }, [journey, paused]);
  useEffect(() => {
    const quiet = () => {
      if (!document.hidden) return;
      tone.current?.pause();
      setSounding(false);
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      tone.current?.close();
      tone.current = undefined;
    };
  }, []);

  const close = () => setOpen(false);
  // The dialog locks the page's scroll until it has closed.
  const after = (action: () => void) => () => {
    close();
    requestAnimationFrame(() => requestAnimationFrame(action));
  };
  // Never fully transparent: the browser then prepares its layers (blur, mask)
  // behind the loader instead of stopping the film when it first appears.
  return (
    <>
      <header ref={root} className="journey-hud" style={{ opacity: Math.max(0.001, opacity) }}>
        <aside>
          <button type="button" className="hud-menu" aria-haspopup="dialog" aria-label="Open menu" onClick={() => setOpen(true)}>
            ☰
          </button>
          <button type="button" className="hud-brand" aria-label="ZERO-TO home" onClick={() => journey?.home()}>
            <img alt="" src={logo} />
            <b>ZERO-TO</b>
          </button>
          <button
            type="button"
            className="hud-sound"
            aria-label="Ambient sound"
            aria-pressed={sounding}
            onClick={async () => {
              tone.current ??= createTone();
              setSounding(await tone.current.toggle());
            }}
          >
            {wave.map((h, i) => (
              <i key={i} style={{ "--h": `${h}px`, "--d": `${-i * 0.17}s` } as CSSProperties} />
            ))}
          </button>
        </aside>
        <nav aria-label="Main navigation">
          <button type="button" className="hud-home" onClick={() => journey?.home()}>
            HOME
          </button>
          {links.map(({ label, to }) =>
            to ? (
              <Link key={label} to={to}>{label}</Link>
            ) : (
              <span key={label} aria-disabled="true">{label}</span>
            ),
          )}
        </nav>
        <button type="button" className="hud-down" onClick={() => journey?.next()}>
          Scroll
        </button>
      </header>
      <ModalDialog className="journey-menu" label="Navigation" open={open} onClose={close}>
        <div>
          <strong>ZERO-TO</strong>
          <button type="button" aria-label="Close menu" onClick={close}>✕</button>
        </div>
        <button type="button" onClick={after(() => journey?.home())}>Home</button>
        <button type="button" onClick={after(() => journey?.manifesto())}>Manifesto</button>
        <nav aria-label="Sections">
          {links.map(({ label, to }) => to && <Link key={label} to={to} onClick={close}>{label}</Link>)}
        </nav>
        <p>Media ribbons · Move by one panel</p>
        {ribbons.map((name, i) => (
          <div key={name}>
            <span>{name}</span>
            <button type="button" aria-label={`${name} previous`} onClick={() => journey?.nudge(i, -1)}>←</button>
            <button type="button" aria-label={`${name} next`} onClick={() => journey?.nudge(i, 1)}>→</button>
          </div>
        ))}
        <button type="button" onClick={() => { setPaused(!paused); close(); }}>
          {paused ? "Resume motion" : "Pause motion"}
        </button>
        {ending === "street" && (
          <>
            <p>Open a billboard</p>
            <div className="hud-worlds">
              {billboards.map((name, i) => (
                <button type="button" key={name} onClick={after(() => journey?.open(i))}>{name}</button>
              ))}
            </div>
          </>
        )}
      </ModalDialog>
    </>
  );
}
