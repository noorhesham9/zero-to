import type { Take } from "./channel";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { gsap } from "../motion/gsapRuntime";
import { end, pathAt } from "./timing";
const logo = "/Zero-To-logoWhite.svg";
import "./arrival.css";

export function Hero({
  t,
  live,
  reduced,
}: {
  t: number;
  live: Take["live"];
  reduced: boolean;
}) {
  const button = useRef<HTMLButtonElement>(null),
    anim = useRef<gsap.core.Tween>();
  const [created, done] = useState(false);
  const arrived = t >= end;
  const appear = Math.min(1, Math.max(0, (pathAt(t) - 5.18) / 1.17));
  useEffect(() => {
    if (!arrived) {
      anim.current?.kill();
      live.hold = 0;
      done(false);
      button.current?.style.removeProperty("--arc");
    }
  }, [arrived, live]);
  function update() {
    button.current?.style.setProperty("--arc", live.hold * 360 + "deg");
    live.redraw();
  }
  function tween(to: number, seconds: number) {
    anim.current?.kill();
    anim.current = gsap.to(live, {
      hold: to,
      duration: reduced ? 0 : seconds,
      ease: "none",
      onUpdate: update,
      onComplete() {
        done(to === 1);
      },
    });
  }
  function release() {
    if (live.hold < 1) tween(0, 0.35 * live.hold);
  }
  useEffect(() => {
    const lose = () => {
      if (live.hold < 1) {
        anim.current?.kill();
        live.hold = 0;
        button.current?.style.removeProperty("--arc");
        live.redraw();
      }
    };
    window.addEventListener("blur", lose);
    return () => {
      anim.current?.kill();
      window.removeEventListener("blur", lose);
    };
  }, [live]);
  function press() {
    if (!arrived) return;
    if (created) {
      done(false);
      tween(0, 0.6);
      return;
    }
    tween(1, 1.6 * (1 - live.hold));
  }
  if (!appear) return null;
  return (
    <div
      className="origin-arrival"
      style={
        {
          "--show": appear,
          opacity: appear,
          pointerEvents: arrived ? "auto" : "none",
        } as CSSProperties
      }
    >
      <header>
        <img src={logo} alt="ZERO-TO" />
        <div>
          Independent
          <br />
          Creative Agency
        </div>
      </header>
      <div className="folio">
        <i /> The Creative Dimension
      </div>
      <h1 id="hero-heading" tabIndex={-1}>
        <span>FROM ZERO.</span>
        <span>
          <em>TO</em> EVERYTHING<span className="dot">.</span>
        </span>
      </h1>
      <div className="actions">
        <button
          className="explore"
          onClick={() => document.getElementById("work")?.scrollIntoView()}
        >
          Explore Work{" "}
          <svg viewBox="0 0 24 24">
            <path d="M4 20 20 4M4 4H20V20" />
          </svg>
        </button>
        <button
          className="create"
          ref={button}
          onPointerDown={(e) => {
            if (e.button === 0) {
              e.currentTarget.setPointerCapture(e.pointerId);
              press();
            }
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onBlur={release}
          onKeyDown={(e) => {
            if ([" ", "Enter"].includes(e.key)) {
              e.preventDefault();
              if (!e.repeat) press();
            }
          }}
          onKeyUp={(e) => {
            if ([" ", "Enter"].includes(e.key)) release();
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <b>{created ? "Reset scene" : "Hold to Create"}</b>
          <i>
            <u />
          </i>
        </button>
      </div>
    </div>
  );
}
