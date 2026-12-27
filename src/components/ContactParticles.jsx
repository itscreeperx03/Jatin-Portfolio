import { useEffect, useRef } from "react";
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

function createParticles(count) {
  const rand = createRng(91823);
  const colors = [
    [247, 243, 255],
    [226, 206, 255],
    [180, 150, 255],
    [167, 135, 255],
  ];

  return Array.from({ length: count }, () => ({
    nx: 0.04 + rand() * 0.92,
    ny: 0.06 + rand() * 0.88,
    vx: (rand() - 0.5) * 0.014,
    vy: (rand() - 0.5) * 0.014,
    ox: 0,
    oy: 0,
    radius: 0.9 + rand() * 1.4,
    alpha: 0.22 + rand() * 0.42,
    twinkleSpeed: 0.9 + rand() * 1.6,
    twinklePhase: rand() * Math.PI * 2,
    color: colors[Math.floor(rand() * colors.length)],
  }));
}

export default function ContactParticles({ pointerRef, reducedMotion = false }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef(null);
  const lowPowerRef = useRef(null);

  if (lowPowerRef.current === null) {
    lowPowerRef.current = isLowPowerDevice();
  }
  if (!particlesRef.current) {
    particlesRef.current = createParticles(lowPowerRef.current ? 12 : 26);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const lowPower = lowPowerRef.current;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let osReduced = motionQuery.matches;
    let isVisible = true;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;
    let width = 600;
    let height = 420;
    let dpr = 1;
    const minFrameMs = lowPower ? 32 : 0;

    const isReduced = () => reducedMotion || osReduced;

    const syncSize = () => {
      width = host.clientWidth || 600;
      height = host.clientHeight || 420;
      dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.35 : 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    };

    const draw = (time, dt) => {
      const particles = particlesRef.current;
      const pointer = pointerRef?.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle mouse spotlight when pointer is active inside card
      if (!isReduced() && pointer?.active) {
        const spot = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          170,
        );
        spot.addColorStop(0, "rgba(180, 150, 255, 0.11)");
        spot.addColorStop(0.55, "rgba(167, 135, 255, 0.04)");
        spot.addColorStop(1, "rgba(167, 135, 255, 0)");
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, width, height);
      }

      for (const p of particles) {
        if (!isReduced() && dt > 0) {
          p.nx += p.vx * dt;
          p.ny += p.vy * dt;
          if (p.nx < 0.02 || p.nx > 0.98) p.vx *= -1;
          if (p.ny < 0.03 || p.ny > 0.97) p.vy *= -1;
          p.nx = Math.min(0.98, Math.max(0.02, p.nx));
          p.ny = Math.min(0.97, Math.max(0.03, p.ny));
        }

        const baseX = p.nx * width;
        const baseY = p.ny * height;

        // Subtle magnetic repulsion + glow boost near cursor
        let targetOx = 0;
        let targetOy = 0;
        let proximityBoost = 0;

        if (!isReduced() && pointer?.active) {
          const dx = baseX - pointer.x;
          const dy = baseY - pointer.y;
          const dist = Math.hypot(dx, dy);
          const maxDist = 130;
          if (dist > 0.5 && dist < maxDist) {
            const strength = (1 - dist / maxDist) * 18;
            targetOx = (dx / dist) * strength;
            targetOy = (dy / dist) * strength;
            proximityBoost = (1 - dist / maxDist) * 0.35;
          }
        }

        if (!isReduced() && dt > 0) {
          const lerp = Math.min(1, dt * 6);
          p.ox += (targetOx - p.ox) * lerp;
          p.oy += (targetOy - p.oy) * lerp;
        } else {
          p.ox = 0;
          p.oy = 0;
        }

        const px = baseX + p.ox;
        const py = baseY + p.oy;
        const twinkle = isReduced()
          ? 0.85
          : 0.58 + 0.42 * (0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.twinklePhase));
        const alpha = Math.min(0.9, p.alpha * twinkle + proximityBoost);

        const glowR = p.radius * 3.4;
        if (lowPower) {
          ctx.fillStyle = `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, ${(alpha * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, glowR * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
          grad.addColorStop(
            0,
            `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, ${alpha.toFixed(3)})`,
          );
          grad.addColorStop(
            1,
            `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, 0)`,
          );
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(247, 243, 255, ${(alpha * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = 0;
    };

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const deltaMs = ts - lastTs;
      if (minFrameMs > 0 && deltaMs < minFrameMs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, deltaMs / 1000);
      lastTs = ts;
      elapsed += dt;
      draw(elapsed, dt);
      rafId = requestAnimationFrame(tick);
    };

    const syncState = () => {
      if (isReduced() || !isVisible || document.hidden) {
        stopLoop();
        draw(elapsed, 0);
        return;
      }
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    syncSize();
    syncState();

    const resizeObserver = new ResizeObserver(() => {
      syncSize();
      if (isReduced() || !isVisible || document.hidden) {
        draw(elapsed, 0);
      }
    });
    resizeObserver.observe(host);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncState();
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(host);

    const onMotionChange = (ev) => {
      osReduced = ev.matches;
      syncState();
    };
    motionQuery.addEventListener("change", onMotionChange);

    const onVisibilityChange = () => syncState();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pointerRef, reducedMotion]);

  return <canvas ref={canvasRef} className="contact-particles-canvas" aria-hidden="true" />;
}
