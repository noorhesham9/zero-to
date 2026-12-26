import { lazy, Suspense, useState } from "react";
import { sectionHref, sections } from "../../app/routing/routes";
import { PillButton, PillLink } from "../../components/ui/Pill";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { journeyHeight } from "../../experience/journey/length";

const Entrance = lazy(() => import("../../experience/entrance/Entrance").catch(() => ({default: FallbackHero})));

export function HeroSection() {
  return <Suspense fallback={<div style={{ height: journeyHeight }}><div className="origin-pending"><i className="origin-seed" /></div></div>}>
    <Entrance fallback={<FallbackHero />} />
  </Suspense>;
}

// Temporary baseline hero (retained from Phase 02.0). NOT the V3 Hero, which is built in
// Phase 04 with the approved headline. The title is the original committed copy.
// The showreel <video> element exists only while the dialog is open (no video at initial load).
function FallbackHero() {
  const [playing, setPlaying] = useState(false);
  return (
    <section className="hero" id={sections.home} data-theme="origin" aria-labelledby="hero-heading">
      <div className="shell hero-inner">
        <img className="hero-logo" src="/Zero-To-logoWhite.svg" width="84" height="112" alt="" />
        <h1 id="hero-heading" className="type-hero" tabIndex={-1}>THIS IS OUR WORLD</h1>
        <div className="hero-actions">
          <PillLink to={sectionHref(sections.work)}>Explore our work</PillLink>
          <PillButton variant="secondary" onClick={() => setPlaying(true)}>
            <span className="play-icon" aria-hidden="true">▶</span> Play showreel
          </PillButton>
        </div>
      </div>
      <ModalDialog className="reel-dialog" labelledBy="reel-title" open={playing} onClose={() => setPlaying(false)} closeOnBackdrop>
        <div className="reel-inner" data-theme="origin">
          <div className="reel-bar">
            <h2 id="reel-title">Showreel</h2>
            <PillButton variant="secondary" arrow={false} onClick={() => setPlaying(false)} autoFocus aria-label="Close showreel">
              Close <span aria-hidden="true">×</span>
            </PillButton>
          </div>
          <video controls playsInline autoPlay preload="metadata" src="/home_video.mp4" aria-label="Zero To showreel" />
        </div>
      </ModalDialog>
    </section>
  );
}
