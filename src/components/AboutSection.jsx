import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { JOURNEY_MILESTONES } from "../data/aboutJourney";
import { getContactLinks, profile } from "../data/profile";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
  revealVariants,
} from "../motion/variants";

const STATIC_STARS = [
  { x: 6, y: 8, r: 1.1, o: 0.5 },
  { x: 14, y: 16, r: 1.4, o: 0.7 },
  { x: 24, y: 6, r: 0.9, o: 0.45 },
  { x: 37, y: 14, r: 1.2, o: 0.6 },
  { x: 64, y: 9, r: 1.5, o: 0.75 },
  { x: 78, y: 18, r: 1, o: 0.5 },
  { x: 91, y: 11, r: 1.3, o: 0.65 },
  { x: 10, y: 31, r: 1.2, o: 0.55 },
  { x: 29, y: 27, r: 0.9, o: 0.4 },
  { x: 71, y: 29, r: 1.3, o: 0.6 },
  { x: 88, y: 35, r: 1.1, o: 0.5 },
  { x: 7, y: 49, r: 1.4, o: 0.65 },
  { x: 21, y: 46, r: 1, o: 0.45 },
  { x: 77, y: 52, r: 1.4, o: 0.7 },
  { x: 94, y: 48, r: 0.9, o: 0.45 },
  { x: 15, y: 67, r: 1.2, o: 0.55 },
  { x: 34, y: 63, r: 1, o: 0.4 },
  { x: 68, y: 69, r: 1.5, o: 0.7 },
  { x: 85, y: 64, r: 1.1, o: 0.5 },
  { x: 9, y: 84, r: 1.3, o: 0.6 },
  { x: 26, y: 89, r: 1, o: 0.45 },
  { x: 74, y: 86, r: 1.2, o: 0.55 },
  { x: 90, y: 92, r: 1.4, o: 0.65 },
  { x: 52, y: 94, r: 0.9, o: 0.4 },
];

function buildWindingPath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midY = (p0.y + p1.y) / 2;
    d += ` C ${p0.x.toFixed(1)} ${midY.toFixed(1)}, ${p1.x.toFixed(1)} ${midY.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function findClosestPathLength(pathEl, targetPoint, totalLength) {
  const samples = 120;
  let bestLen = 0;
  let bestDist = Infinity;

  for (let i = 0; i <= samples; i++) {
    const len = (i / samples) * totalLength;
    const pt = pathEl.getPointAtLength(len);
    const dist = Math.hypot(pt.x - targetPoint.x, pt.y - targetPoint.y);
    if (dist < bestDist) {
      bestDist = dist;
      bestLen = len;
    }
  }
  return bestLen;
}

function PlanetCheckpoint({ milestone, isCurrent, isLanded }) {
  const { id, planet } = milestone;
  const gradId = `planet-grad-${id}`;

  return (
    <svg
      className="planet-svg"
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor={planet.core} />
          <stop offset="52%" stopColor={planet.mid} />
          <stop offset="100%" stopColor={planet.deep} />
        </radialGradient>
      </defs>

      {/* Atmospheric halo */}
      <circle
        cx="28"
        cy="28"
        r={isCurrent ? 22 : 19}
        fill={planet.atmosphere}
        opacity={isCurrent ? 0.55 : isLanded ? 0.3 : 0.14}
      />

      {/* Back arc of ring (behind planet body) */}
      {planet.hasRing && (
        <g transform={`rotate(${planet.ringAngle} 28 28)`}>
          <path
            d="M 4 28 A 24 7.5 0 0 1 52 28"
            stroke={planet.ringColor}
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity={isLanded ? 0.72 : 0.42}
          />
        </g>
      )}

      {/* Planet sphere */}
      <circle
        cx="28"
        cy="28"
        r="14.5"
        fill={`url(#${gradId})`}
        stroke={isCurrent ? "#f7f3ff" : "rgba(226, 206, 255, 0.38)"}
        strokeWidth={isCurrent ? 1.5 : 1}
      />

      {/* Craters */}
      {planet.craters.map((cr, idx) => (
        <circle
          key={idx}
          cx={cr.cx}
          cy={cr.cy}
          r={cr.r}
          fill="rgba(18, 12, 34, 0.24)"
          stroke="rgba(255, 255, 255, 0.16)"
          strokeWidth="0.6"
        />
      ))}

      {/* Front arc of ring (overlapping planet equator) */}
      {planet.hasRing && (
        <g transform={`rotate(${planet.ringAngle} 28 28)`}>
          <path
            d="M 52 28 A 24 7.5 0 0 1 4 28"
            stroke={planet.ringColor}
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity={isLanded ? 0.95 : 0.58}
          />
        </g>
      )}

      {/* Optional small companion moon */}
      {planet.hasMoon && (
        <circle
          cx="46"
          cy="13"
          r="2.6"
          fill="#e2ceff"
          stroke="rgba(49, 46, 129, 0.5)"
          strokeWidth="0.8"
        />
      )}
    </svg>
  );
}

function SpaceshipSprite({ isMoving }) {
  return (
    <svg
      className="spaceship-svg"
      viewBox="0 0 40 48"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="shipHull" x1="20" y1="3" x2="20" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f7f3ff" />
          <stop offset="0.5" stopColor="#c7adff" />
          <stop offset="1" stopColor="#6c3fd1" />
        </linearGradient>
        <linearGradient id="shipFlame" x1="20" y1="33" x2="20" y2="47" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f5f3fa" />
          <stop offset="0.5" stopColor="#b496ff" />
          <stop offset="1" stopColor="#7c4dff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Engine plume (brighter while in flight, gentle idle when landed) */}
      <path
        className={`spaceship-plume${isMoving ? " is-thrusting" : ""}`}
        d="M15.5 32 L20 46 L24.5 32 Z"
        fill="url(#shipFlame)"
      />

      {/* Stabilizer wings */}
      <path
        d="M20 13 L7 30 L14.5 29 L20 33 L25.5 29 L33 30 Z"
        fill="#5930ac"
        stroke="#cbb4ff"
        strokeOpacity="0.65"
        strokeWidth="1.1"
      />
      {/* Main hull */}
      <path
        d="M20 3 C24.5 11, 26.2 22, 23.5 32 L16.5 32 C13.8 22, 15.5 11, 20 3 Z"
        fill="url(#shipHull)"
        stroke="#f7f3ff"
        strokeOpacity="0.7"
        strokeWidth="1"
      />
      {/* Cockpit */}
      <ellipse cx="20" cy="16.5" rx="2.7" ry="4.8" fill="#1d1333" stroke="#e2ceff" strokeWidth="1" />
    </svg>
  );
}

export default function AboutSection() {
  const shouldReduceMotion = useReducedMotion();
  const stageRef = useRef(null);
  const pathRef = useRef(null);
  const trailGlowRef = useRef(null);
  const trailCoreRef = useRef(null);
  const shipRef = useRef(null);
  const progressBarRef = useRef(null);
  const progressTextRef = useRef(null);
  const missionNavRef = useRef(null);
  const missionNavBtnRefs = useRef([]);
  const nodeRefs = useRef([]);
  const rowRefs = useRef([]);

  const geometryRef = useRef({
    totalLength: 0,
    nodeProgresses: JOURNEY_MILESTONES.map((m) => m.progress),
  });
  const animStateRef = useRef({
    currentProgress: 0,
    targetProgress: 0,
    rafId: 0,
    isVisible: true,
    isMoving: false,
    activeIndex: 0,
    maxReachedIndex: 0,
  });

  const [pathD, setPathD] = useState("");
  const [stageSize, setStageSize] = useState({ width: 800, height: 920 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [maxReachedIndex, setMaxReachedIndex] = useState(0);
  const [isShipMoving, setIsShipMoving] = useState(false);

  const contactLinks = getContactLinks(profile);

  const applyVisualProgress = useCallback(
    (progress) => {
      const clamped = Math.min(1, Math.max(0, progress));
      const { totalLength, nodeProgresses } = geometryRef.current;

      // Update HUD progress bar & label directly without React re-render
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.03, clamped)})`;
      }
      if (progressTextRef.current) {
        progressTextRef.current.textContent = `${Math.round(clamped * 100)}%`;
      }

      const pathEl = pathRef.current;
      if (pathEl && totalLength > 0) {
        const len = clamped * totalLength;
        const pt = pathEl.getPointAtLength(len);
        const before = pathEl.getPointAtLength(Math.max(0, len - 3));
        const after = pathEl.getPointAtLength(Math.min(totalLength, len + 3));
        const deg =
          (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI +
          90;

        if (shipRef.current) {
          shipRef.current.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) rotate(${deg.toFixed(1)}deg)`;
        }

        const offset = Math.max(0, totalLength - len).toFixed(1);
        if (trailGlowRef.current) {
          trailGlowRef.current.style.strokeDashoffset = offset;
        }
        if (trailCoreRef.current) {
          trailCoreRef.current.style.strokeDashoffset = offset;
        }
      }

      // Only trigger React state updates when the active/landed checkpoint index changes
      let closestIdx = 0;
      let minDiff = Infinity;
      let highestPassed = 0;

      nodeProgresses.forEach((np, idx) => {
        const diff = Math.abs(clamped - np);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = idx;
        }
        if (clamped >= np - 0.04) {
          highestPassed = idx;
        }
      });

      if (animStateRef.current.activeIndex !== closestIdx) {
        animStateRef.current.activeIndex = closestIdx;
        setActiveIndex(closestIdx);
        const navEl = missionNavRef.current;
        const btnEl = missionNavBtnRefs.current[closestIdx];
        if (navEl && btnEl && navEl.scrollWidth > navEl.clientWidth) {
          const targetLeft = btnEl.offsetLeft - (navEl.clientWidth - btnEl.offsetWidth) / 2;
          navEl.scrollTo({
            left: Math.max(0, targetLeft),
            behavior: "auto",
          });
        }
      }

      if (highestPassed > animStateRef.current.maxReachedIndex) {
        animStateRef.current.maxReachedIndex = highestPassed;
        setMaxReachedIndex(highestPassed);
      }
    },
    [],
  );

  const computeScrollTarget = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return 0;
    const rect = stageEl.getBoundingClientRect();
    const anchorY = window.innerHeight * 0.52;
    const travel = Math.max(1, rect.height - 80);
    const raw = (anchorY - (rect.top + 40)) / travel;
    return Math.min(1, Math.max(0, raw));
  }, []);

  const stopRaf = useCallback(() => {
    if (animStateRef.current.rafId) {
      cancelAnimationFrame(animStateRef.current.rafId);
      animStateRef.current.rafId = 0;
    }
    if (animStateRef.current.isMoving) {
      animStateRef.current.isMoving = false;
      setIsShipMoving(false);
    }
  }, []);

  const startDemandRaf = useCallback(() => {
    const state = animStateRef.current;
    if (state.rafId || !state.isVisible || document.hidden) return;

    const tick = () => {
      state.rafId = 0;
      if (!state.isVisible || document.hidden) {
        if (state.isMoving) {
          state.isMoving = false;
          setIsShipMoving(false);
        }
        return;
      }

      const diff = state.targetProgress - state.currentProgress;
      if (shouldReduceMotion || Math.abs(diff) <= 0.0008) {
        state.currentProgress = state.targetProgress;
        applyVisualProgress(state.currentProgress);
        if (state.isMoving) {
          state.isMoving = false;
          setIsShipMoving(false);
        }
        return;
      }

      state.currentProgress += diff * 0.16;
      applyVisualProgress(state.currentProgress);

      if (!state.isMoving && Math.abs(diff) > 0.006) {
        state.isMoving = true;
        setIsShipMoving(true);
      }

      state.rafId = requestAnimationFrame(tick);
    };

    state.rafId = requestAnimationFrame(tick);
  }, [applyVisualProgress, shouldReduceMotion]);

  const measureStage = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    const width = stageEl.clientWidth || 800;
    const height = stageEl.clientHeight || 920;

    const points = JOURNEY_MILESTONES.map((_, idx) => {
      const nodeEl = nodeRefs.current[idx];
      if (!nodeEl) {
        return { x: width / 2, y: ((idx + 0.5) / JOURNEY_MILESTONES.length) * height };
      }
      const r = nodeEl.getBoundingClientRect();
      return {
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2,
      };
    });

    setStageSize({ width, height });
    setPathD(buildWindingPath(points));
  }, []);

  useLayoutEffect(() => {
    measureStage();
    const stageEl = stageRef.current;
    if (!stageEl) return undefined;

    const ro = new ResizeObserver(() => measureStage());
    ro.observe(stageEl);
    window.addEventListener("resize", measureStage);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureStage);
    };
  }, [measureStage]);

  useLayoutEffect(() => {
    const pathEl = pathRef.current;
    const stageEl = stageRef.current;
    if (!pathEl || !stageEl || !pathD) return;

    const totalLength = pathEl.getTotalLength();
    if (!totalLength) return;

    const stageRect = stageEl.getBoundingClientRect();
    const nodeProgresses = JOURNEY_MILESTONES.map((milestone, idx) => {
      const nodeEl = nodeRefs.current[idx];
      if (!nodeEl) return milestone.progress;
      const r = nodeEl.getBoundingClientRect();
      const pt = {
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2,
      };
      return findClosestPathLength(pathEl, pt, totalLength) / totalLength;
    });

    geometryRef.current = { totalLength, nodeProgresses };

    if (trailGlowRef.current) {
      trailGlowRef.current.style.strokeDasharray = `${totalLength}`;
    }
    if (trailCoreRef.current) {
      trailCoreRef.current.style.strokeDasharray = `${totalLength}`;
    }

    const target = computeScrollTarget();
    animStateRef.current.currentProgress = target;
    animStateRef.current.targetProgress = target;
    applyVisualProgress(target);
  }, [applyVisualProgress, computeScrollTarget, pathD]);

  // Scroll, IntersectionObserver, and tab visibility orchestration
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return undefined;

    const syncTargetFromScroll = () => {
      if (!animStateRef.current.isVisible || document.hidden) return;
      animStateRef.current.targetProgress = computeScrollTarget();
      if (shouldReduceMotion) {
        animStateRef.current.currentProgress = animStateRef.current.targetProgress;
        applyVisualProgress(animStateRef.current.currentProgress);
      } else {
        startDemandRaf();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        animStateRef.current.isVisible = visible;
        if (!visible) {
          stopRaf();
        } else {
          syncTargetFromScroll();
        }
      },
      { rootMargin: "120px 0px", threshold: 0.01 },
    );
    observer.observe(stageEl);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopRaf();
      } else {
        syncTargetFromScroll();
      }
    };

    window.addEventListener("scroll", syncTargetFromScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopRaf();
      observer.disconnect();
      window.removeEventListener("scroll", syncTargetFromScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [applyVisualProgress, computeScrollTarget, shouldReduceMotion, startDemandRaf, stopRaf]);

  const jumpToMilestone = (index) => {
    const rowEl = rowRefs.current[index];
    if (!rowEl) return;

    animStateRef.current.activeIndex = index;
    setActiveIndex(index);
    if (index > animStateRef.current.maxReachedIndex) {
      animStateRef.current.maxReachedIndex = index;
      setMaxReachedIndex(index);
    }

    rowEl.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
      block: "center",
    });
  };

  const activeMilestone = JOURNEY_MILESTONES[activeIndex] || JOURNEY_MILESTONES[0];

  return (
    <section className="section" id="about" aria-labelledby="about-heading">
      <motion.div
        className="section-head"
        variants={revealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        custom={0}
      >
        <div>
          <div className="eyebrow">Interactive Mission · About Me</div>
          <h2 id="about-heading">Journey through space</h2>
        </div>
        <span className="section-note">Scroll or select a planet</span>
      </motion.div>

      <div className="card space-journey-card">
        {/* Sticky Mission HUD & Clickable Planet Checkpoints */}
        <div className="mission-hud">
          <div className="mission-hud-top">
            <div className="mission-sector-readout" aria-live="polite">
              <span className="mission-status-dot" aria-hidden="true" />
              <span>{activeMilestone.sector}</span>
            </div>
            <div className="mission-progress-meta">
              <span>Mission progress</span>
              <strong ref={progressTextRef}>0%</strong>
            </div>
          </div>

          <div
            className="mission-progress-track"
            role="progressbar"
            aria-label="About Me journey progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(
              (JOURNEY_MILESTONES[activeIndex]?.progress ?? 0) * 100,
            )}
          >
            <div ref={progressBarRef} className="mission-progress-fill" />
          </div>

          <div
            ref={missionNavRef}
            className="mission-nav"
            role="navigation"
            aria-label="Journey planet checkpoints"
          >
            {JOURNEY_MILESTONES.map((milestone, idx) => {
              const isCurrent = activeIndex === idx;
              const isVisited = idx <= maxReachedIndex;
              return (
                <button
                  key={milestone.id}
                  ref={(el) => {
                    missionNavBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  className={[
                    "mission-nav-btn",
                    isCurrent ? "is-current" : "",
                    isVisited ? "is-visited" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => jumpToMilestone(idx)}
                >
                  <span
                    className="mission-nav-planet-dot"
                    style={{ backgroundColor: milestone.planet.mid }}
                    aria-hidden="true"
                  />
                  <span>{milestone.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Winding Flight Stage */}
        <div className="space-stage" ref={stageRef}>
          {/* Lightweight static SVG starfield (zero continuous rAF) */}
          <svg
            className="space-stars-svg"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {STATIC_STARS.map((s, idx) => (
              <circle
                key={idx}
                cx={s.x}
                cy={s.y}
                r={s.r * 0.16}
                fill="#e2ceff"
                opacity={s.o}
              />
            ))}
          </svg>

          {/* Winding SVG Flight Path & Dual-Stroke Engine Trail (no SVG filter blur) */}
          {pathD && (
            <svg
              className="flight-path-svg"
              viewBox={`0 0 ${stageSize.width} ${stageSize.height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="flightTrailGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e2ceff" />
                  <stop offset="50%" stopColor="#b496ff" />
                  <stop offset="100%" stopColor="#7c4dff" />
                </linearGradient>
              </defs>

              <path
                ref={pathRef}
                className="flight-path-base"
                d={pathD}
                fill="none"
              />

              <path
                ref={trailGlowRef}
                className="flight-path-halo"
                d={pathD}
                fill="none"
              />

              <path
                ref={trailCoreRef}
                className="flight-path-trail"
                d={pathD}
                fill="none"
                stroke="url(#flightTrailGrad)"
              />
            </svg>
          )}

          {/* Animated Spaceship driven directly via transform3d */}
          <div
            ref={shipRef}
            className={`spaceship-carrier${shouldReduceMotion ? " is-reduced" : ""}`}
            aria-hidden="true"
          >
            <SpaceshipSprite isMoving={isShipMoving && !shouldReduceMotion} />
          </div>

          {/* 5 Planet Checkpoints */}
          <ol className="milestone-list">
            {JOURNEY_MILESTONES.map((milestone, idx) => {
              const isCurrent = activeIndex === idx;
              const isLanded = idx <= maxReachedIndex || Boolean(shouldReduceMotion);

              return (
                <li
                  key={milestone.id}
                  ref={(el) => {
                    rowRefs.current[idx] = el;
                  }}
                  className={`milestone-row is-${milestone.side}${
                    isCurrent ? " is-current" : ""
                  }${isLanded ? " is-landed" : ""}`}
                >
                  <div className="milestone-lane">
                    <button
                      ref={(el) => {
                        nodeRefs.current[idx] = el;
                      }}
                      type="button"
                      className="milestone-planet-btn"
                      aria-label={`Jump to planet ${milestone.step}: ${milestone.title}`}
                      onClick={() => jumpToMilestone(idx)}
                    >
                      {!shouldReduceMotion && isCurrent && (
                        <span className="planet-landing-ring" aria-hidden="true" />
                      )}
                      <PlanetCheckpoint
                        milestone={milestone}
                        isCurrent={isCurrent}
                        isLanded={isLanded}
                      />
                    </button>
                  </div>

                  <article className="milestone-panel">
                    <div className="milestone-panel-top">
                      <span className="tag">{milestone.title}</span>
                      {isCurrent && (
                        <span className="milestone-arrived-badge">
                          <span className="live-badge-dot" aria-hidden="true" />
                          Landed
                        </span>
                      )}
                    </div>

                    <h3>{milestone.subtitle}</h3>
                    <p>{milestone.description}</p>

                    <div className="chips">
                      {milestone.chips.map((chip) => (
                        <span key={chip} className="chip">
                          {chip}
                        </span>
                      ))}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Quick Connect Strip */}
        <div className="mission-footer">
          <div className="mission-footer-copy">
            <strong>Ready for the next mission?</strong>
            <span>Available for opportunities, freelance projects, and collaboration.</span>
          </div>

          {contactLinks.length > 0 && (
            <div className="actions">
              {contactLinks.map((contact) => (
                <motion.a
                  key={contact.label}
                  className="btn"
                  href={contact.href}
                  target={contact.isExternal ? "_blank" : undefined}
                  rel={contact.isExternal ? "noopener noreferrer" : undefined}
                  initial="rest"
                  whileHover="hover"
                  whileTap={{ scale: 0.98 }}
                  variants={{
                    rest: { y: 0 },
                    hover: {
                      y: -2,
                      transition: { duration: 0.18, ease: EASE_OUT_EXPO },
                    },
                  }}
                >
                  {contact.label}{" "}
                  <motion.span
                    className="arrow-nudge"
                    aria-hidden="true"
                    variants={arrowDiagonalVariants}
                  >
                    ↗
                  </motion.span>
                </motion.a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
