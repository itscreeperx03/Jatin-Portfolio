import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

const SECTION_TARGETS = [
  { id: "hero", selector: ".hero", ratio: 0.25, drift: 0.08 },
  { id: "about", selector: "#about", ratio: 0.34, drift: 0.16 },
  { id: "projects", selector: "#projects", ratio: 0.31, drift: 0.14 },
  { id: "arcade", selector: "#arcade", ratio: 0.42, drift: 0.08 },
  { id: "contact", selector: "#contact", ratio: 0.38, drift: 0.1 },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Computes the active section and smooth viewport hover Y target based on scroll position.
 */
function measureTarget(viewportH, scrollDelta) {
  const safeMinY = 104;
  const safeMaxY = Math.max(safeMinY + 60, viewportH - 128);
  const anchorLine = viewportH * 0.36;

  let activeIdx = 0;
  let activeProgress = 0;
  let found = false;

  for (let i = 0; i < SECTION_TARGETS.length; i++) {
    const el = document.querySelector(SECTION_TARGETS[i].selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= anchorLine && rect.bottom >= anchorLine) {
      activeIdx = i;
      const span = Math.max(1, rect.height);
      activeProgress = clamp((anchorLine - rect.top) / span, 0, 1);
      found = true;
      break;
    }
    if (rect.top <= anchorLine) {
      activeIdx = i;
      activeProgress = 1;
    }
  }

  if (!found && window.scrollY < 40) {
    activeIdx = 0;
    activeProgress = 0;
  }

  const cfg = SECTION_TARGETS[activeIdx];
  const baseY = viewportH * (cfg.ratio + activeProgress * cfg.drift);

  // Subtle upward lead when flying back up, downward lead when descending
  const scrollLead = clamp(scrollDelta * 0.28, -26, 26);

  return {
    sectionId: cfg.id,
    targetY: clamp(baseY + scrollLead, safeMinY, safeMaxY),
  };
}

/**
 * Futuristic metallic companion drone that hovers cleanly in the outer right margin
 * beside each section, banks smoothly during scroll, and pauses when idle.
 */
export default function CompanionDrone({ isReady = true }) {
  const shouldReduceMotion = useReducedMotion();
  const rootRef = useRef(null);
  const craftRef = useRef(null);
  const trailRef = useRef(null);
  const [desktopWide, setDesktopWide] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [flightDir, setFlightDir] = useState("idle");

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1260px)");
    const sync = () => setDesktopWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onVisibility = () => setIsPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!desktopWide || !isReady) return undefined;

    const rootEl = rootRef.current;
    const craftEl = craftRef.current;
    const trailEl = trailRef.current;
    if (!rootEl || !craftEl) return undefined;

    if (shouldReduceMotion) {
      const initial = measureTarget(window.innerHeight, 0);
      setActiveSection(initial.sectionId);
      setFlightDir("idle");
      rootEl.style.transform = `translate3d(0px, ${initial.targetY.toFixed(1)}px, 0)`;
      craftEl.style.transform = "rotate(0deg)";
      if (trailEl) trailEl.style.opacity = "0";
      return undefined;
    }

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let currentSection = "hero";
    let currentFlight = "idle";

    const initial = measureTarget(window.innerHeight, 0);
    currentSection = initial.sectionId;
    setActiveSection(initial.sectionId);

    const state = {
      y: initial.targetY,
      targetY: initial.targetY,
      vy: 0,
      dx: 0,
      tilt: 0,
      trail: 0.14,
      lastTs: performance.now(),
    };

    const applyTransforms = () => {
      rootEl.style.transform = `translate3d(${state.dx.toFixed(2)}px, ${state.y.toFixed(2)}px, 0)`;
      craftEl.style.transform = `rotate(${state.tilt.toFixed(2)}deg)`;
      if (trailEl) {
        trailEl.style.opacity = state.trail.toFixed(3);
        trailEl.style.transform = `scaleY(${(0.55 + state.trail * 0.95).toFixed(3)})`;
      }
    };

    applyTransforms();
    craftEl.classList.add("is-hovering");

    const tick = (ts) => {
      const dt = clamp((ts - state.lastTs) / 16.6667, 0.4, 2.4);
      state.lastTs = ts;

      // Decay instantaneous scroll velocity
      scrollVelocity *= Math.pow(0.84, dt);

      const dy = state.targetY - state.y;
      state.vy = lerp(state.vy, dy * 0.14, 0.24 * dt);
      state.y += state.vy * dt;

      // Banking & inward arc stay strictly within outer gutter [-6px, +4px]
      const speedSignal = clamp(state.vy * 0.55 + scrollVelocity * 0.2, -16, 16);
      const targetTilt = clamp(speedSignal * 0.85, -13, 13);
      const targetDx =
        Math.abs(speedSignal) > 0.6
          ? clamp(speedSignal > 0 ? -Math.abs(speedSignal) * 0.35 : -Math.abs(speedSignal) * 0.25, -6, 0)
          : 0;

      state.tilt = lerp(state.tilt, targetTilt, 0.2 * dt);
      state.dx = lerp(state.dx, targetDx, 0.16 * dt);

      const targetTrail = clamp(0.14 + Math.abs(speedSignal) / 14, 0.14, 0.95);
      state.trail = lerp(state.trail, targetTrail, 0.2 * dt);

      let nextFlight = "idle";
      if (speedSignal > 0.9 || dy > 8) nextFlight = "down";
      else if (speedSignal < -0.9 || dy < -8) nextFlight = "up";

      if (nextFlight !== currentFlight) {
        currentFlight = nextFlight;
        setFlightDir(nextFlight);
      }

      if (nextFlight === "idle") {
        craftEl.classList.add("is-hovering");
      } else {
        craftEl.classList.remove("is-hovering");
      }

      applyTransforms();

      const settled =
        Math.abs(dy) < 0.35 &&
        Math.abs(state.vy) < 0.08 &&
        Math.abs(state.tilt) < 0.18 &&
        Math.abs(state.dx) < 0.15 &&
        Math.abs(scrollVelocity) < 0.15;

      if (settled) {
        state.y = state.targetY;
        state.vy = 0;
        state.dx = 0;
        state.tilt = 0;
        state.trail = 0.14;
        if (currentFlight !== "idle") {
          currentFlight = "idle";
          setFlightDir("idle");
        }
        craftEl.classList.add("is-hovering");
        applyTransforms();
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const scheduleFlight = () => {
      if (!rafId && !document.hidden) {
        state.lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const updateTargetFromScroll = () => {
      const nextScrollY = window.scrollY;
      const delta = nextScrollY - lastScrollY;
      lastScrollY = nextScrollY;
      scrollVelocity = clamp(scrollVelocity + delta * 0.45, -42, 42);

      const { sectionId, targetY } = measureTarget(window.innerHeight, scrollVelocity);
      state.targetY = targetY;

      if (sectionId !== currentSection) {
        currentSection = sectionId;
        setActiveSection(sectionId);
      }

      scheduleFlight();
    };

    window.addEventListener("scroll", updateTargetFromScroll, { passive: true });
    window.addEventListener("resize", updateTargetFromScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateTargetFromScroll);
      window.removeEventListener("resize", updateTargetFromScroll);
    };
  }, [desktopWide, isReady, shouldReduceMotion]);

  if (!desktopWide || !isReady) {
    return null;
  }

  return (
    <div
      className={`companion-drone-lane${isPaused ? " is-paused" : ""}`}
      aria-hidden="true"
      data-section={activeSection}
      data-flight={flightDir}
    >
      <div ref={rootRef} className="companion-drone-anchor">
        <div ref={craftRef} className="companion-drone-craft">
          <div className="companion-drone-float">
            <div
              ref={trailRef}
              className={`drone-trail drone-trail-${flightDir}`}
            />
            <svg
              className="companion-drone-svg"
              viewBox="0 0 64 68"
              fill="none"
            >
              <defs>
                <linearGradient id="droneHullGrad" x1="16" y1="16" x2="48" y2="52" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#b8c4d8" />
                  <stop offset="42%" stopColor="#4c4e66" />
                  <stop offset="100%" stopColor="#1b1b26" />
                </linearGradient>
                <linearGradient id="dronePodGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8f9bb3" />
                  <stop offset="100%" stopColor="#262636" />
                </linearGradient>
                <radialGradient id="droneCyanCore" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e0f9ff" />
                  <stop offset="45%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft outer cyan aura */}
              <circle cx="32" cy="35" r="20" fill="url(#droneCyanCore)" opacity="0.22" />

              {/* Left & Right Rotor Arms */}
              <path
                d="M12 29 L25 32 L25 37 L12 35 Z"
                fill="url(#dronePodGrad)"
                stroke="#64748b"
                strokeOpacity="0.45"
                strokeWidth="0.8"
              />
              <path
                d="M52 29 L39 32 L39 37 L52 35 Z"
                fill="url(#dronePodGrad)"
                stroke="#64748b"
                strokeOpacity="0.45"
                strokeWidth="0.8"
              />

              {/* Left Rotor Pod + Spinning Rotor */}
              <rect x="8.5" y="23" width="7" height="16" rx="3.5" fill="url(#dronePodGrad)" stroke="#94a3b8" strokeOpacity="0.55" strokeWidth="0.8" />
              <circle cx="12" cy="39.5" r="2.2" fill="#38bdf8" opacity="0.85" />
              <g className="drone-rotor-hub drone-rotor-left">
                <ellipse cx="12" cy="20" rx="10" ry="2.4" fill="#38bdf8" fillOpacity="0.2" stroke="#7dd3fc" strokeOpacity="0.65" strokeWidth="0.9" />
                <line x1="2.5" y1="20" x2="21.5" y2="20" stroke="#e0f7ff" strokeWidth="1.2" strokeLinecap="round" />
              </g>
              <line x1="12" y1="20" x2="12" y2="23.5" stroke="#cbd5e1" strokeWidth="1.4" />

              {/* Right Rotor Pod + Spinning Rotor */}
              <rect x="48.5" y="23" width="7" height="16" rx="3.5" fill="url(#dronePodGrad)" stroke="#94a3b8" strokeOpacity="0.55" strokeWidth="0.8" />
              <circle cx="52" cy="39.5" r="2.2" fill="#38bdf8" opacity="0.85" />
              <g className="drone-rotor-hub drone-rotor-right">
                <ellipse cx="52" cy="20" rx="10" ry="2.4" fill="#38bdf8" fillOpacity="0.2" stroke="#7dd3fc" strokeOpacity="0.65" strokeWidth="0.9" />
                <line x1="42.5" y1="20" x2="61.5" y2="20" stroke="#e0f7ff" strokeWidth="1.2" strokeLinecap="round" />
              </g>
              <line x1="52" y1="20" x2="52" y2="23.5" stroke="#cbd5e1" strokeWidth="1.4" />

              {/* Sleek Metallic Chassis */}
              <path
                d="M32 17 C39.5 17 44 23.5 44 33 C44 41.5 39 49 32 51 C25 49 20 41.5 20 33 C20 23.5 24.5 17 32 17 Z"
                fill="url(#droneHullGrad)"
                stroke="#cbd5e1"
                strokeOpacity="0.5"
                strokeWidth="1"
              />
              {/* Metallic top crest */}
              <path
                d="M27.5 21.5 C30.5 19.5 33.5 19.5 36.5 21.5"
                stroke="#e2e8f0"
                strokeOpacity="0.65"
                strokeWidth="1"
                strokeLinecap="round"
              />

              {/* Central Visor & Cyan Optic Core */}
              <rect x="24" y="28.5" width="16" height="8.5" rx="4.25" fill="#0d111a" stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="0.8" />
              <circle cx="32" cy="32.75" r="5.5" fill="url(#droneCyanCore)" opacity="0.55" />
              <circle className="drone-optic-eye" cx="32" cy="32.75" r="2.6" fill="#7dd3fc" />
              <circle cx="31.2" cy="32" r="0.9" fill="#ffffff" />

              {/* Lower Vent & Thruster Accent */}
              <path d="M27.5 43.5 H36.5" stroke="#38bdf8" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="32" cy="48.5" r="2" fill="#38bdf8" opacity="0.9" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
