import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE_OUT_EXPO } from "../motion/variants";
import { isLowPowerDevice } from "../utils/devicePerf";

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCockpitStars(count) {
  const rand = createRng(90421);
  // Cosmic palette: soft starlight, portfolio violet, and warp blue
  const palette = [
    "245, 243, 250", // #f5f3fa starlight
    "216, 194, 255", // bright cosmic lavender
    "180, 150, 255", // #b496ff primary violet
    "124, 77, 255",  // deep warp violet
    "96, 165, 250",  // #60a5fa cosmic blue
    "56, 189, 248",  // #38bdf8 ion cyan-blue
  ];

  return Array.from({ length: count }, (_, i) => {
    const angle = rand() * Math.PI * 2;
    const radial = 0.025 + Math.pow(rand(), 0.85) * 0.62;
    return {
      dx: Math.cos(angle) * radial,
      dy: Math.sin(angle) * radial,
      z: 0.06 + rand() * 0.94,
      prevZ: 1,
      speedBias: 0.8 + rand() * 0.65,
      size: 0.85 + rand() * 1.45,
      tint: palette[i % palette.length],
      isWarpAccent: i % 2 === 0,
    };
  });
}

function CockpitStarfield({ reducedMotion, lowPower, isExiting }) {
  const canvasRef = useRef(null);
  const starsRef = useRef(null);
  const exitingRef = useRef(isExiting);
  exitingRef.current = isExiting;

  if (!starsRef.current) {
    starsRef.current = createCockpitStars(lowPower ? 72 : 150);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 800;
    let dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.35 : 2);
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;

    const syncSize = () => {
      width = window.innerWidth || 1280;
      height = window.innerHeight || 800;
      dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.35 : 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    };

    const drawFrame = (dt, time) => {
      const stars = starsRef.current;
      const cx = width / 2;
      const cy = height * 0.48;
      const spread = Math.max(width, height) * 0.64;

      // Progressive launch acceleration curve:
      // 0..0.4s gentle drift -> 0.4..1.15s stretching streaks -> 1.15s+ blue/purple warp climax
      const rawRamp = reducedMotion ? 0 : Math.min(1, time / 1.15);
      const accelCurve = rawRamp * rawRamp;
      const speedScale = exitingRef.current
        ? 3.2
        : 0.2 + accelCurve * 2.45;
      const streakFactor = reducedMotion
        ? 0
        : exitingRef.current
          ? 2.9
          : accelCurve * 2.55;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle central blue-violet warp glow intensifying during acceleration
      if (!reducedMotion && accelCurve > 0.12) {
        const warpStrength = Math.min(1, accelCurve * 1.15);
        const haloRadius = Math.max(width, height) * 0.46;
        const warpHalo = ctx.createRadialGradient(cx, cy, 4, cx, cy, haloRadius);
        warpHalo.addColorStop(0, `rgba(147, 197, 253, ${(0.12 * warpStrength).toFixed(3)})`);
        warpHalo.addColorStop(0.35, `rgba(167, 135, 255, ${(0.14 * warpStrength).toFixed(3)})`);
        warpHalo.addColorStop(1, "rgba(12, 11, 18, 0)");
        ctx.fillStyle = warpHalo;
        ctx.fillRect(0, 0, width, height);
      }

      for (const s of stars) {
        const stepZ = s.speedBias * speedScale * dt;
        let wrapped = false;

        if (!reducedMotion && dt > 0) {
          s.z -= stepZ;
          if (s.z <= 0.04) {
            s.z = 0.96 + (s.speedBias % 0.04);
            wrapped = true;
          }
        }

        const prevZ = wrapped
          ? s.z
          : Math.min(1.1, s.z + stepZ * (1 + streakFactor * 2.3));

        const sx = cx + (s.dx / s.z) * spread;
        const sy = cy + (s.dy / s.z) * spread;
        const px = cx + (s.dx / prevZ) * spread;
        const py = cy + (s.dy / prevZ) * spread;

        if (
          sx < -60 ||
          sx > width + 60 ||
          sy < -60 ||
          sy > height + 60
        ) {
          continue;
        }

        const depth = Math.max(0, Math.min(1, 1 - s.z));
        const alpha = Math.min(0.95, 0.22 + depth * 0.75);
        const radius = s.size * (0.55 + depth * 1.3);

        if (!reducedMotion && streakFactor > 0.04) {
          ctx.strokeStyle = `rgba(${s.tint}, ${(alpha * (s.isWarpAccent ? 0.85 : 0.65)).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, radius * 0.95);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(247, 243, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    syncSize();
    drawFrame(0, 0);

    if (!reducedMotion) {
      const tick = (ts) => {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        elapsed += dt;
        drawFrame(dt, elapsed);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener("resize", syncSize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncSize);
    };
  }, [lowPower, reducedMotion]);

  return <canvas ref={canvasRef} className="cosmic-loader-canvas" aria-hidden="true" />;
}

export default function CosmicLoader({ isVisible, onFinish }) {
  const shouldReduceMotion = useReducedMotion();
  const lowPowerRef = useRef(null);
  if (lowPowerRef.current === null) {
    lowPowerRef.current = isLowPowerDevice();
  }
  const lowPower = lowPowerRef.current;

  useEffect(() => {
    if (!isVisible) return undefined;

    const handleKey = (e) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        onFinish();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isVisible, onFinish]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="cosmic-loader"
          role="status"
          aria-live="polite"
          aria-label="Launching portfolio cockpit view"
          onClick={onFinish}
          initial={{ opacity: 1 }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, pointerEvents: "none", transition: { duration: 0.22 } }
              : {
                  opacity: 0,
                  pointerEvents: "none",
                  transition: { duration: 0.58, ease: EASE_OUT_EXPO },
                }
          }
        >
          {/* Deep space & warp streaks seen through front cockpit glass */}
          <CockpitStarfield
            reducedMotion={Boolean(shouldReduceMotion)}
            lowPower={lowPower}
            isExiting={!isVisible}
          />

          {/* First-person cockpit window canopy & subtle engine instrumentation */}
          <motion.div
            className={`cockpit-shell${
              !shouldReduceMotion && !lowPower ? " has-thrust-tremor" : ""
            }`}
            aria-hidden="true"
            initial={{ scale: 1, opacity: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0.2 } }
                : {
                    scale: 1.54,
                    opacity: 0,
                    transition: { duration: 0.58, ease: EASE_OUT_EXPO },
                  }
            }
          >
            {/* Perimeter cockpit canopy pillars (transparent center windshield) */}
            <svg
              className="cockpit-canopy-svg"
              viewBox="0 0 1200 800"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="cockpitBezel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14111d" />
                  <stop offset="55%" stopColor="#110f19" />
                  <stop offset="100%" stopColor="#0a0910" />
                </linearGradient>
                <linearGradient id="cockpitTrim" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#b496ff" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.35" />
                </linearGradient>
              </defs>

              {/* Outer dark hull frame leaving central trapezoidal cockpit glass open */}
              <path
                fill="url(#cockpitBezel)"
                fillRule="evenodd"
                d="M0 0 H1200 V800 H0 Z M175 88 H1025 L1145 640 L895 705 H305 L55 640 Z"
              />

              {/* Subtle cockpit window rim glow */}
              <path
                fill="none"
                stroke="url(#cockpitTrim)"
                strokeWidth="2.5"
                d="M175 88 H1025 L1145 640 L895 705 H305 L55 640 Z"
              />

              {/* Side canopy structural struts */}
              <path
                stroke="#2f2744"
                strokeWidth="3"
                d="M0 160 L175 88 M1200 160 L1025 88 M0 685 L55 640 M1200 685 L1145 640"
              />

              {/* Subtle upper visor & lower console panel accents */}
              <path
                fill="#1b1629"
                stroke="#393152"
                strokeWidth="1.5"
                d="M340 705 H860 L905 796 H295 Z"
              />
            </svg>

            {/* Top overhead cockpit status indicators */}
            <div className="cockpit-overhead-bar">
              <span className="cockpit-led is-blue" />
              <span className="cockpit-led is-violet" />
              <span className="cockpit-callsign">JR-01 · COCKPIT</span>
              <span className="cockpit-led is-violet" />
              <span className="cockpit-led is-blue" />
            </div>

            {/* Subtle central launch HUD reticle & name inside windshield */}
            <motion.div
              className="cockpit-hud-center"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
            >
              <div className="cockpit-reticle" />
              <div className="cockpit-hud-name">Jatin Rabha</div>
              <div className="cockpit-hud-sub">Engaging Warp Drive</div>
            </motion.div>

            {/* Lower console telemetry bar */}
            <div className="cockpit-console-bar">
              <span className="cockpit-telemetry-pill">
                <span className="cockpit-led is-blue" />
                <span>THRUST ONLINE</span>
              </span>
              <div className="cockpit-warp-meter">
                <span className="cockpit-warp-fill" />
              </div>
              <span className="cockpit-telemetry-pill">
                <span className="cockpit-led is-violet" />
                <span>WARP READY</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
