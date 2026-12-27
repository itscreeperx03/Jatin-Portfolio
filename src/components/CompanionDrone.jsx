import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

const SECTION_TARGETS = [
  { id: "hero", selector: ".hero", ratio: 0.26, drift: 0.08 },
  { id: "about", selector: "#about", ratio: 0.34, drift: 0.16 },
  { id: "projects", selector: "#projects", ratio: 0.31, drift: 0.14 },
  { id: "arcade", selector: "#arcade", ratio: 0.42, drift: 0.08 },
  { id: "contact", selector: "#contact", ratio: 0.38, drift: 0.1 },
];

const TYPING_SELECTOR =
  "input, textarea, select, [contenteditable='true'], .floating-field, .contact-field, label[for^='contact-']";

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function getDroneDimensions(viewportW) {
  if (viewportW >= 1200) return { w: 94, h: 100 };
  if (viewportW >= 768) return { w: 80, h: 86 };
  return { w: 56, h: 60 };
}

function isTypingElement(el) {
  return Boolean(el && typeof el.closest === "function" && el.closest(TYPING_SELECTOR));
}

function getSafeLaneX(viewportW, droneW) {
  if (viewportW >= 1240) {
    return clamp(Math.min(viewportW * 0.5 + 568, viewportW - droneW - 14), 8, viewportW - droneW - 8);
  }
  return clamp(viewportW - droneW - 10, 8, viewportW - droneW - 8);
}

/**
 * Computes the active section and viewport anchor coordinates for scroll-following mode.
 */
function measureScrollAnchor(viewportW, viewportH, droneW, droneH, scrollDelta) {
  const safeMinY = viewportW < 768 ? 78 : 96;
  const safeMaxY = Math.max(safeMinY + 40, viewportH - droneH - 14);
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
  const scrollLead = clamp(scrollDelta * 0.28, -28, 28);

  return {
    sectionId: cfg.id,
    targetX: getSafeLaneX(viewportW, droneW),
    targetY: clamp(baseY + scrollLead, safeMinY, safeMaxY),
  };
}

/**
 * Futuristic metallic companion drone across desktop & mobile:
 * - Desktop: larger craft following the cursor closely at a small offset (clear of typing fields)
 * - Mobile: flies up/down with scroll and glides directly where tapped (except typing fields)
 */
export default function CompanionDrone({ isReady = true }) {
  const shouldReduceMotion = useReducedMotion();
  const rootRef = useRef(null);
  const craftRef = useRef(null);
  const trailRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [flightDir, setFlightDir] = useState("idle");
  const [modeLabel, setModeLabel] = useState("scroll");

  useEffect(() => {
    const onVisibility = () => setIsPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!isReady) return undefined;

    const rootEl = rootRef.current;
    const craftEl = craftRef.current;
    const trailEl = trailRef.current;
    if (!rootEl || !craftEl) return undefined;

    const vwInit = window.innerWidth;
    const vhInit = window.innerHeight;
    const dimsInit = getDroneDimensions(vwInit);
    const initial = measureScrollAnchor(vwInit, vhInit, dimsInit.w, dimsInit.h, 0);
    setActiveSection(initial.sectionId);

    if (shouldReduceMotion) {
      setFlightDir("idle");
      rootEl.style.transform = `translate3d(${initial.targetX.toFixed(1)}px, ${initial.targetY.toFixed(1)}px, 0)`;
      craftEl.style.transform = "rotate(0deg)";
      if (trailEl) trailEl.style.opacity = "0";
      return undefined;
    }

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let currentSection = initial.sectionId;
    let currentFlight = "idle";
    let mode = "scroll"; // "scroll" | "cursor" | "tap"
    let scrollAtTap = window.scrollY;

    const state = {
      x: initial.targetX,
      y: initial.targetY,
      targetX: initial.targetX,
      targetY: initial.targetY,
      vx: 0,
      vy: 0,
      tilt: 0,
      trail: 0.14,
      lastTs: performance.now(),
    };

    const applyTransforms = () => {
      rootEl.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0)`;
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

      scrollVelocity *= Math.pow(0.84, dt);

      const dx = state.targetX - state.x;
      const dy = state.targetY - state.y;

      const followGain = mode === "cursor" ? 0.24 : 0.16;
      const velBlend = mode === "cursor" ? 0.34 : 0.24;

      state.vx = lerp(state.vx, dx * followGain, velBlend * dt);
      state.vy = lerp(state.vy, dy * followGain, velBlend * dt);
      state.x += state.vx * dt;
      state.y += state.vy * dt;

      // Bank gently into movement vector
      const tiltFromMove = clamp(state.vx * 1.1 + state.vy * 0.45, -16, 16);
      state.tilt = lerp(state.tilt, tiltFromMove, 0.22 * dt);

      const speedMag = Math.hypot(state.vx, state.vy);
      const targetTrail = clamp(0.14 + speedMag / 14, 0.14, 0.95);
      state.trail = lerp(state.trail, targetTrail, 0.22 * dt);

      let nextFlight = "idle";
      if (state.vy > 0.7 || dy > 6) nextFlight = "down";
      else if (state.vy < -0.7 || dy < -6) nextFlight = "up";

      if (nextFlight !== currentFlight) {
        currentFlight = nextFlight;
        setFlightDir(nextFlight);
      }

      if (speedMag < 0.6 && Math.hypot(dx, dy) < 3) {
        craftEl.classList.add("is-hovering");
      } else {
        craftEl.classList.remove("is-hovering");
      }

      applyTransforms();

      const settled =
        Math.abs(dx) < 0.4 &&
        Math.abs(dy) < 0.4 &&
        Math.abs(state.vx) < 0.08 &&
        Math.abs(state.vy) < 0.08 &&
        Math.abs(state.tilt) < 0.18 &&
        Math.abs(scrollVelocity) < 0.15;

      if (settled) {
        state.x = state.targetX;
        state.y = state.targetY;
        state.vx = 0;
        state.vy = 0;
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

    const isMobileViewport = () =>
      window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;

    const handlePointerMove = (event) => {
      if (event.pointerType !== "mouse" || isMobileViewport()) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { w, h } = getDroneDimensions(vw);

      // Keep drone clear of typing inputs so it never covers typed text
      if (isTypingElement(event.target) || isTypingElement(document.activeElement)) {
        const field = (
          event.target?.closest?.(TYPING_SELECTOR) || document.activeElement
        )?.getBoundingClientRect?.();
        if (field) {
          mode = "cursor";
          setModeLabel("cursor-clear");
          const preferRight = field.right + 16;
          const safeX =
            preferRight + w <= vw - 8
              ? preferRight
              : clamp(field.left - w - 16, 8, vw - w - 8);
          state.targetX = safeX;
          state.targetY = clamp(field.top - 10, 88, vh - h - 12);
          scheduleFlight();
          return;
        }
      }

      mode = "cursor";
      setModeLabel("cursor");
      // Follow cursor closely with a subtle offset right & slightly below pointer
      const offsetX = 18;
      const offsetY = 14;
      state.targetX = clamp(event.clientX + offsetX, 8, vw - w - 8);
      state.targetY = clamp(event.clientY + offsetY, 8, vh - h - 8);
      scheduleFlight();
    };

    const handleClick = (event) => {
      if (isTypingElement(event.target)) {
        return;
      }
      // On desktop fine pointer, cursor-follow already handles mouse position cleanly;
      // on mobile/touch (or narrow viewports), fly directly to exact clicked point
      if (!isMobileViewport() && event.pointerType === "mouse") {
        return;
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { w, h } = getDroneDimensions(vw);

      mode = "tap";
      scrollAtTap = window.scrollY;
      setModeLabel("tap");
      state.targetX = clamp(event.clientX - w / 2, 8, vw - w - 8);
      state.targetY = clamp(event.clientY - h / 2, 74, vh - h - 12);
      scheduleFlight();
    };

    const handleScrollOrResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { w, h } = getDroneDimensions(vw);
      const nextScrollY = window.scrollY;
      const delta = nextScrollY - lastScrollY;
      lastScrollY = nextScrollY;
      scrollVelocity = clamp(scrollVelocity + delta * 0.45, -44, 44);

      const measured = measureScrollAnchor(vw, vh, w, h, scrollVelocity);
      if (measured.sectionId !== currentSection) {
        currentSection = measured.sectionId;
        setActiveSection(measured.sectionId);
      }

      // If user tapped a point on mobile and then scrolls noticeably, resume up/down patrol
      if (mode === "tap" && Math.abs(nextScrollY - scrollAtTap) > 32) {
        mode = "scroll";
        setModeLabel("scroll");
      }

      if (mode === "scroll") {
        state.targetX = measured.targetX;
        state.targetY = measured.targetY;
        scheduleFlight();
      } else {
        state.targetX = clamp(state.targetX, 8, vw - w - 8);
        state.targetY = clamp(state.targetY, 8, vh - h - 8);
        scheduleFlight();
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("click", handleClick, { passive: true });
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("click", handleClick);
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isReady, shouldReduceMotion]);

  if (!isReady) {
    return null;
  }

  return (
    <div
      className={`companion-drone-lane${isPaused ? " is-paused" : ""}`}
      aria-hidden="true"
      data-section={activeSection}
      data-flight={flightDir}
      data-mode={modeLabel}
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
                  <stop offset="0%" stopColor="#c4d0e4" />
                  <stop offset="44%" stopColor="#4f516a" />
                  <stop offset="100%" stopColor="#1b1b26" />
                </linearGradient>
                <linearGradient id="dronePodGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#94a1b8" />
                  <stop offset="100%" stopColor="#262636" />
                </linearGradient>
                <radialGradient id="droneCyanCore" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e0f9ff" />
                  <stop offset="45%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft outer cyan aura */}
              <circle cx="32" cy="35" r="20" fill="url(#droneCyanCore)" opacity="0.24" />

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
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              {/* Metallic top crest */}
              <path
                d="M27.5 21.5 C30.5 19.5 33.5 19.5 36.5 21.5"
                stroke="#e2e8f0"
                strokeOpacity="0.7"
                strokeWidth="1"
                strokeLinecap="round"
              />

              {/* Central Visor & Cyan Optic Core */}
              <rect x="24" y="28.5" width="16" height="8.5" rx="4.25" fill="#0d111a" stroke="#38bdf8" strokeOpacity="0.7" strokeWidth="0.8" />
              <circle cx="32" cy="32.75" r="5.5" fill="url(#droneCyanCore)" opacity="0.6" />
              <circle className="drone-optic-eye" cx="32" cy="32.75" r="2.6" fill="#7dd3fc" />
              <circle cx="31.2" cy="32" r="0.9" fill="#ffffff" />

              {/* Lower Vent & Thruster Accent */}
              <path d="M27.5 43.5 H36.5" stroke="#38bdf8" strokeOpacity="0.75" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="32" cy="48.5" r="2" fill="#38bdf8" opacity="0.95" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
