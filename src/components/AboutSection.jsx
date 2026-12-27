import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import SpaceFieldCanvas from "./SpaceFieldCanvas";
import { JOURNEY_MILESTONES } from "../data/aboutJourney";
import { getContactLinks, profile } from "../data/profile";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
  revealVariants,
} from "../motion/variants";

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
  const samples = 140;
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

function SpaceshipSprite({ reducedMotion }) {
  return (
    <svg
      className="spaceship-svg"
      viewBox="0 0 44 52"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="shipHull" x1="22" y1="4" x2="22" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f7f3ff" />
          <stop offset="0.45" stopColor="#c7adff" />
          <stop offset="1" stopColor="#6c3fd1" />
        </linearGradient>
        <linearGradient id="shipFlame" x1="22" y1="36" x2="22" y2="51" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f5f3fa" />
          <stop offset="0.45" stopColor="#b496ff" />
          <stop offset="1" stopColor="#7c4dff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Thruster plasma plume (points upward/backward relative to +Y nose) */}
      <motion.path
        d="M17 35 L22 50 L27 35 Z"
        fill="url(#shipFlame)"
        style={{ transformOrigin: "22px 35px" }}
        animate={
          reducedMotion
            ? { opacity: 0.85, scaleY: 1 }
            : { opacity: [0.65, 1, 0.72], scaleY: [0.85, 1.18, 0.9] }
        }
        transition={
          reducedMotion
            ? undefined
            : { duration: 0.48, repeat: Infinity, ease: "easeInOut" }
        }
      />

      {/* Side stabilizer wings */}
      <path
        d="M22 14 L8 33 L16 32 L22 36 L28 32 L36 33 Z"
        fill="#5930ac"
        stroke="#cbb4ff"
        strokeOpacity="0.55"
        strokeWidth="1.1"
      />
      {/* Main fuselage */}
      <path
        d="M22 3 C27 12, 29 24, 26 35 L18 35 C15 24, 17 12, 22 3 Z"
        fill="url(#shipHull)"
        stroke="#f7f3ff"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      {/* Cockpit canopy */}
      <ellipse cx="22" cy="18" rx="3" ry="5.5" fill="#1d1333" stroke="#e2ceff" strokeWidth="1" />
    </svg>
  );
}

export default function AboutSection() {
  const shouldReduceMotion = useReducedMotion();
  const stageRef = useRef(null);
  const pathRef = useRef(null);
  const nodeRefs = useRef([]);
  const rowRefs = useRef([]);
  const progressValueRef = useRef(0);

  const [stageLayout, setStageLayout] = useState({
    width: 800,
    height: 920,
    pathD: "",
    totalLength: 0,
    nodeProgresses: JOURNEY_MILESTONES.map((m) => m.progress),
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const [maxReachedIndex, setMaxReachedIndex] = useState(0);
  const [hudProgress, setHudProgress] = useState(0);

  const shipX = useMotionValue(0);
  const shipY = useMotionValue(0);
  const shipAngle = useMotionValue(180);
  const trailLength = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start 72%", "end 62%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.5,
  });

  const contactLinks = getContactLinks(profile);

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

    const pathD = buildWindingPath(points);

    setStageLayout((prev) => ({
      ...prev,
      width,
      height,
      pathD,
    }));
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

  // Compute exact normalized path progress for each node once SVG pathD updates
  useLayoutEffect(() => {
    const pathEl = pathRef.current;
    const stageEl = stageRef.current;
    if (!pathEl || !stageEl || !stageLayout.pathD) return;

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
      const len = findClosestPathLength(pathEl, pt, totalLength);
      return len / totalLength;
    });

    setStageLayout((prev) => ({
      ...prev,
      totalLength,
      nodeProgresses,
    }));
  }, [stageLayout.pathD]);

  const updateShipFromProgress = useCallback(
    (rawProgress) => {
      const clamped = Math.min(1, Math.max(0, rawProgress));
      progressValueRef.current = clamped;
      setHudProgress(Math.round(clamped * 100));

      const pathEl = pathRef.current;
      const { totalLength, nodeProgresses } = stageLayout;

      if (pathEl && totalLength > 0) {
        const len = clamped * totalLength;
        const pt = pathEl.getPointAtLength(len);
        const before = pathEl.getPointAtLength(Math.max(0, len - 4));
        const after = pathEl.getPointAtLength(Math.min(totalLength, len + 4));
        const deg =
          (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI +
          90;

        shipX.set(pt.x);
        shipY.set(pt.y);
        shipAngle.set(deg);
        trailLength.set(Math.max(0, totalLength - len));
      }

      // Determine active & landed milestone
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

      setActiveIndex(closestIdx);
      setMaxReachedIndex((prev) => Math.max(prev, highestPassed));
    },
    [shipAngle, shipX, shipY, stageLayout, trailLength],
  );

  useMotionValueEvent(
    shouldReduceMotion ? scrollYProgress : smoothProgress,
    "change",
    updateShipFromProgress,
  );

  useEffect(() => {
    const initial = (shouldReduceMotion ? scrollYProgress : smoothProgress).get();
    updateShipFromProgress(initial);
  }, [shouldReduceMotion, scrollYProgress, smoothProgress, updateShipFromProgress]);

  const jumpToMilestone = (index) => {
    const rowEl = rowRefs.current[index];
    if (!rowEl) return;
    setActiveIndex(index);
    setMaxReachedIndex((prev) => Math.max(prev, index));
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
        <span className="section-note">Scroll or select a milestone</span>
      </motion.div>

      <div className="card space-journey-card">
        {/* Sticky Mission HUD & Clickable Milestones */}
        <div className="mission-hud">
          <div className="mission-hud-top">
            <div className="mission-sector-readout" aria-live="polite">
              <span className="mission-status-dot" aria-hidden="true" />
              <span>{activeMilestone.sector}</span>
            </div>
            <div className="mission-progress-meta">
              <span>Mission progress</span>
              <strong>{hudProgress}%</strong>
            </div>
          </div>

          <div
            className="mission-progress-track"
            role="progressbar"
            aria-label="About Me journey progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={hudProgress}
          >
            <div
              className="mission-progress-fill"
              style={{ width: `${Math.max(4, hudProgress)}%` }}
            />
          </div>

          <div
            className="mission-nav"
            role="navigation"
            aria-label="Journey milestones"
          >
            {JOURNEY_MILESTONES.map((milestone, idx) => {
              const isCurrent = activeIndex === idx;
              const isVisited = idx <= maxReachedIndex;
              return (
                <button
                  key={milestone.id}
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
                  <span className="mission-nav-step">{milestone.step}</span>
                  <span>{milestone.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Winding Flight Stage */}
        <div className="space-stage" ref={stageRef}>
          <SpaceFieldCanvas
            progressRef={progressValueRef}
            reducedMotion={Boolean(shouldReduceMotion)}
          />

          {/* Winding SVG Flight Path & Glowing Engine Trail */}
          {stageLayout.pathD && (
            <svg
              className="flight-path-svg"
              viewBox={`0 0 ${stageLayout.width} ${stageLayout.height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="flightTrailGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e2ceff" />
                  <stop offset="50%" stopColor="#b496ff" />
                  <stop offset="100%" stopColor="#7c4dff" />
                </linearGradient>
                <filter id="trailGlow" x="-30%" y="-10%" width="160%" height="120%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <path
                ref={pathRef}
                className="flight-path-base"
                d={stageLayout.pathD}
                fill="none"
              />

              {stageLayout.totalLength > 0 && (
                <motion.path
                  className="flight-path-trail"
                  d={stageLayout.pathD}
                  fill="none"
                  stroke="url(#flightTrailGrad)"
                  filter="url(#trailGlow)"
                  strokeDasharray={stageLayout.totalLength}
                  style={{ strokeDashoffset: trailLength }}
                />
              )}
            </svg>
          )}

          {/* Animated Spaceship gliding along the winding path */}
          {stageLayout.totalLength > 0 && (
            <motion.div
              className="spaceship-carrier"
              aria-hidden="true"
              style={{
                x: shipX,
                y: shipY,
                rotate: shipAngle,
              }}
            >
              <SpaceshipSprite reducedMotion={Boolean(shouldReduceMotion)} />
            </motion.div>
          )}

          {/* 5 Milestone Stations */}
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
                      className="milestone-node"
                      aria-label={`Jump to milestone ${milestone.step}: ${milestone.title}`}
                      onClick={() => jumpToMilestone(idx)}
                    >
                      {!shouldReduceMotion && isCurrent && (
                        <motion.span
                          key={`pulse-${milestone.id}-${activeIndex}`}
                          className="node-shockwave"
                          initial={{ scale: 0.7, opacity: 0.85 }}
                          animate={{ scale: 2.15, opacity: 0 }}
                          transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="node-core">{milestone.step}</span>
                    </button>
                  </div>

                  <motion.article
                    className="milestone-panel"
                    initial={shouldReduceMotion ? false : { opacity: 0.45, y: 14 }}
                    animate={
                      isLanded
                        ? {
                            opacity: 1,
                            y: 0,
                            scale: isCurrent && !shouldReduceMotion ? 1.01 : 1,
                          }
                        : { opacity: 0.45, y: 14, scale: 0.99 }
                    }
                    transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                  >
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
                        <motion.span
                          key={chip}
                          className="chip"
                          whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.03 }}
                          transition={SPRING_SNAPPY}
                        >
                          {chip}
                        </motion.span>
                      ))}
                    </div>
                  </motion.article>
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
