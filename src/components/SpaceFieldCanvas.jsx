import { useEffect, useRef } from "react";

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createStarfield(count) {
  const rand = createRng(73109);
  const colors = [
    [247, 243, 255],
    [226, 206, 255],
    [180, 150, 255],
    [167, 135, 255],
  ];

  return Array.from({ length: count }, () => {
    const depth = 0.25 + rand() * 0.75;
    return {
      nx: rand(),
      ny: rand(),
      depth,
      radius: 0.65 + depth * 1.15,
      speedY: (0.002 + depth * 0.006) * (rand() > 0.5 ? 1 : -0.4),
      speedX: (rand() - 0.5) * 0.003 * depth,
      twinkleSpeed: 0.8 + rand() * 1.8,
      twinklePhase: rand() * Math.PI * 2,
      alpha: 0.24 + depth * 0.52,
      color: colors[Math.floor(rand() * colors.length)],
    };
  });
}

export default function SpaceFieldCanvas({ progressRef, reducedMotion = false }) {
  const canvasRef = useRef(null);
  const starsRef = useRef(null);

  if (!starsRef.current) {
    starsRef.current = createStarfield(54);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let osReduced = motionQuery.matches;
    let isVisible = true;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;
    let width = 800;
    let height = 960;
    let dpr = 1;

    const isReduced = () => reducedMotion || osReduced;

    const syncSize = () => {
      width = host.clientWidth || 800;
      height = host.clientHeight || 960;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    };

    const drawPlanet = (cx, cy, r, ringTilt, hasRing) => {
      // Soft outer atmosphere
      const aura = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 2.1);
      aura.addColorStop(0, "rgba(174, 131, 255, 0.2)");
      aura.addColorStop(1, "rgba(174, 131, 255, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Planet sphere
      const grad = ctx.createRadialGradient(
        cx - r * 0.35,
        cy - r * 0.35,
        r * 0.1,
        cx,
        cy,
        r,
      );
      grad.addColorStop(0, "rgba(226, 206, 255, 0.55)");
      grad.addColorStop(0.5, "rgba(128, 92, 214, 0.4)");
      grad.addColorStop(1, "rgba(32, 24, 52, 0.85)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      if (hasRing) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ringTilt);
        ctx.strokeStyle = "rgba(199, 173, 255, 0.28)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.85, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };

    const draw = (time, dt) => {
      const stars = starsRef.current;
      const scrollP = progressRef?.current ?? 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle parallax distant planets
      const parallaxShift = isReduced() ? 0 : (scrollP - 0.5) * 34;
      drawPlanet(width * 0.14, height * 0.19 - parallaxShift * 0.8, 22, -0.35, true);
      drawPlanet(width * 0.87, height * 0.48 + parallaxShift * 0.65, 16, 0.25, false);
      drawPlanet(width * 0.18, height * 0.79 - parallaxShift * 0.9, 19, 0.3, true);

      // Twinkling moving starfield
      for (const star of stars) {
        if (!isReduced() && dt > 0) {
          star.nx = (star.nx + star.speedX * dt + 1) % 1;
          star.ny = (star.ny + star.speedY * dt + 1) % 1;
        }

        const x = star.nx * width;
        const rawY = star.ny * height - (isReduced() ? 0 : parallaxShift * star.depth * 0.9);
        const y = ((rawY % height) + height) % height;

        const twinkle = isReduced()
          ? 0.82
          : 0.5 + 0.5 * Math.sin(time * star.twinkleSpeed + star.twinklePhase);
        const alpha = star.alpha * (0.55 + 0.45 * twinkle);

        const glowR = star.radius * 2.8;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
        glow.addColorStop(
          0,
          `rgba(${star.color[0]}, ${star.color[1]}, ${star.color[2]}, ${alpha.toFixed(3)})`,
        );
        glow.addColorStop(1, `rgba(${star.color[0]}, ${star.color[1]}, ${star.color[2]}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(247, 243, 255, ${(alpha * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, star.radius * 0.55, 0, Math.PI * 2);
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
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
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
      { threshold: 0.02 },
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
  }, [progressRef, reducedMotion]);

  return <canvas ref={canvasRef} className="space-field-canvas" aria-hidden="true" />;
}
