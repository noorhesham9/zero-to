import { useRef, useState } from "react";

// Phase 02.0 temporary baseline hero. Not the V3 Hero (Phase 04).
// Title is the original committed copy; the showreel video is created only when the dialog opens.
export default function Home() {
  const dialog = useRef(null);
  const [playing, setPlaying] = useState(false);
  function showReel() {
    dialog.current.showModal();
    setPlaying(true);
  }

  return (
    <>
      <section className="hero" id="home" aria-labelledby="hero-heading">
        <div className="shell hero-inner">
          <img className="hero-logo" src="/Zero-To-logoWhite.svg" width="84" height="112" alt="" />
          <h1 id="hero-heading">THIS IS OUR WORLD</h1>
          <div className="hero-actions">
            <a href="#work" className="button primary">Explore our work <span aria-hidden="true">↘</span></a>
            <button className="reel-button" type="button" onClick={showReel}><span className="play-icon" aria-hidden="true">▶</span> Play showreel</button>
          </div>
        </div>
      </section>
      <dialog className="reel-dialog" ref={dialog} aria-labelledby="reel-title" onClose={() => setPlaying(false)}
        onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div className="reel-inner">
          <div><h2 id="reel-title">Showreel</h2><button type="button" onClick={() => dialog.current.close()} autoFocus aria-label="Close showreel">Close ×</button></div>
          {playing && <video controls playsInline autoPlay preload="metadata" src="/home_video.mp4" aria-label="Zero To showreel" />}
        </div>
      </dialog>
    </>
  );
}
