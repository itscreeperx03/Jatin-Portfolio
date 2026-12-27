import { useEffect, useRef } from "react";

const LOGICAL_WIDTH = 360;
const LOGICAL_HEIGHT = 300;
const CENTER_X = LOGICAL_WIDTH / 2;
const CENTER_Y = LOGICAL_HEIGHT / 2;
const ORB_RADIUS = 58;
const FOV = 420;
const STATIC_TIME = 4.2;

const PARTICLE_COLORS = [
  [247, 243, 255], // #f7f3ff
  [226, 206, 255], // #e2ceff
  [203, 180, 255], // #cbb4ff
  [180, 150, 255], // #b496ff
  [167, 135, 255], // #a787ff
];

const ORBIT_PLANES = [
  {
    rx: 134,
    rz: 108,
    tiltX: 0.44,
    tiltY: 0.1,
    tiltZ: -0.48,
    drawRing: true,
    ringAlpha: 0.38,
    dashed: false,
    ringSpin: 0.02,
  },
  {
    rx: 132,
    rz: 104,
    tiltX: 0.4,
    tiltY: -0.14,
    tiltZ: 0.5,
    drawRing: true,
    ringAlpha: 0.34,
    dashed: false,
    ringSpin: -0.018,
  },
  {
    rx: 118,
    rz: 92,
    tiltX: 0.48,
    tiltY: 0.22,
    tiltZ: 1.48,
    drawRing: true,
    ringAlpha: 0.28,
    dashed: false,
    ringSpin: 0.015,
  },
  {
    rx: 90,
    rz: 78,
    tiltX: 0.34,
    tiltY: -0.08,
    tiltZ: 0.12,
    drawRing: true,
    ringAlpha: 0.34,
    dashed: true,
    ringSpin: 0.06,
  },
  {
    rx: 144,
    rz: 118,
    tiltX: 0.36,
    tiltY: 0.06,
    tiltZ: -0.16,
    drawRing: false,
    ringAlpha: 0,
    dashed: false,
    ringSpin: 0.01,
  },
];

/** Deterministic PRNG (Mulberry32) so the cosmic layout is balanced on every load. */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rotates a 3D point sequentially around X, Y, then Z axes. */
function rotate3D(x, y, z, rx, ry, rz) {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = y * cosX - z * sinX;
  const z1 = y * sinX + z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = x * cosY + z1 * sinY;
  const z2 = -x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  return {
    x: x2 * cosZ - y1 * sinZ,
    y: x2 * sinZ + y1 * cosZ,
    z: z2,
  };
}

function project3D(x, y, z, cx, cy) {
  const scale = FOV / (FOV - z);
  return {
    x: cx + x * scale,
    y: cy + y * scale,
    z,
    scale,
  };
}

function rgbString(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
}

/** Builds static scene data once: surface nodes, orbiting particles, and ambient stars. */
function createSceneData() {
  const rand = createRng(42091);

  // Uniformly distributed surface stardust on the central 3D sphere via Fibonacci lattice
  const surfaceNodeCount = 44;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const surfaceNodes = Array.from({ length: surfaceNodeCount }, (_, i) => {
    const t = (i + 0.5) / surfaceNodeCount;
    const lat = Math.asin(1 - 2 * t) + (rand() - 0.5) * 0.14;
    const lon = i * goldenAngle + (rand() - 0.5) * 0.2;
    return {
      lat,
      lon,
      size: 0.75 + rand() * 1.15,
      brightness: 0.45 + rand() * 0.55,
      twinkleSpeed: 1.1 + rand() * 1.8,
      twinklePhase: rand() * Math.PI * 2,
      color: PARTICLE_COLORS[Math.floor(rand() * 3)],
    };
  });

  // Orbiting stars & particles distributed across the 5 elliptical planes
  const orbitingParticles = [];
  const countsPerPlane = [11, 10, 9, 8, 10];

  ORBIT_PLANES.forEach((plane, planeIndex) => {
    const count = countsPerPlane[planeIndex];
    const baseSpeed = 0.42 - planeIndex * 0.045;

    for (let i = 0; i < count; i++) {
      const isHeroStar = (planeIndex < 3 && i % 4 === 0) || (planeIndex === 4 && i === 2);
      const radiusFactor = 0.9 + rand() * 0.2;
      const speedJitter = 0.78 + rand() * 0.44;
      const direction = planeIndex === 1 && i % 3 === 0 ? -1 : 1;

      orbitingParticles.push({
        planeIndex,
        rx: plane.rx * radiusFactor,
        rz: plane.rz * radiusFactor,
        tiltOffsetX: (rand() - 0.5) * 0.16,
        tiltOffsetZ: (rand() - 0.5) * 0.16,
        yOffset: (rand() - 0.5) * 6,
        angle0: (i / count) * Math.PI * 2 + rand() * 0.45,
        speed: baseSpeed * speedJitter * direction,
        size: isHeroStar ? 1.7 + rand() * 0.85 : 0.75 + rand() * 1.15,
        isStar: isHeroStar,
        color: PARTICLE_COLORS[Math.floor(rand() * PARTICLE_COLORS.length)],
        twinkleSpeed: 1.2 + rand() * 2.2,
        twinklePhase: rand() * Math.PI * 2,
        baseAlpha: isHeroStar ? 0.92 : 0.58 + rand() * 0.36,
      });
    }
  });

  // Subtle distant stars drifting slowly around the outer halo
  const ambientStars = Array.from({ length: 16 }, () => {
    const angle = rand() * Math.PI * 2;
    const distX = 115 + rand() * 52;
    const distY = 86 + rand() * 44;
    return {
      x: CENTER_X + Math.cos(angle) * distX,
      y: CENTER_Y + Math.sin(angle) * distY,
      size: 0.7 + rand() * 1.1,
      driftAmpX: 1.5 + rand() * 2.5,
      driftAmpY: 1.5 + rand() * 2.5,
      driftSpeed: 0.22 + rand() * 0.35,
      driftPhase: rand() * Math.PI * 2,
      twinkleSpeed: 0.9 + rand() * 1.7,
      twinklePhase: rand() * Math.PI * 2,
      isCross: rand() > 0.76,
      color: PARTICLE_COLORS[Math.floor(rand() * 3)],
    };
  });

  return { surfaceNodes, orbitingParticles, ambientStars };
}

function drawStarFlare(ctx, x, y, size, color, alpha, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // Soft outer aura
  const glowRadius = size * 3.3;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
  glow.addColorStop(0, rgbString(color, alpha * 0.72));
  glow.addColorStop(0.4, rgbString(color, alpha * 0.2));
  glow.addColorStop(1, rgbString(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 4-point diamond flare
  const arm = size * 2.15;
  const waist = size * 0.28;
  ctx.fillStyle = rgbString([247, 243, 255], Math.min(1, alpha * 1.05));
  ctx.beginPath();
  ctx.moveTo(0, -arm);
  ctx.quadraticCurveTo(waist, -waist, arm, 0);
  ctx.quadraticCurveTo(waist, waist, 0, arm);
  ctx.quadraticCurveTo(-waist, waist, -arm, 0);
  ctx.quadraticCurveTo(-waist, -waist, 0, -arm);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawGlowingParticle(ctx, x, y, size, color, alpha) {
  const glowRadius = size * 2.9;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
  glow.addColorStop(0, rgbString([247, 243, 255], Math.min(1, alpha)));
  glow.addColorStop(0.32, rgbString(color, alpha * 0.52));
  glow.addColorStop(1, rgbString(color, 0));

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgbString([247, 243, 255], Math.min(1, alpha * 0.98));
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.65, size * 0.65), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws the front or back half of the elliptical orbital rings using z-sorted segments.
 */
function drawOrbitRingsPass(ctx, cx, cy, time, pass) {
  const segments = 88;
  const drawFront = pass === "front";

  ORBIT_PLANES.forEach((plane) => {
    if (!plane.drawRing) return;

    ctx.save();
    ctx.lineCap = "round";
    if (plane.dashed) {
      ctx.setLineDash([2.5, 6.5]);
      ctx.lineDashOffset = -time * 10;
    }

    const spin = time * plane.ringSpin;
    let prev = null;

    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2 + spin;
      const lx = plane.rx * Math.cos(a);
      const lz = plane.rz * Math.sin(a);
      const r = rotate3D(lx, 0, lz, plane.tiltX, plane.tiltY, plane.tiltZ);
      const p = project3D(r.x, r.y, r.z, cx, cy);

      if (prev) {
        const midZ = (prev.z + p.z) * 0.5;
        const isFront = midZ >= 0;
        if (isFront === drawFront) {
          const depthFactor = isFront
            ? 0.65 + 0.35 * Math.min(1, midZ / 110)
            : 0.38 + 0.2 * (1 - Math.min(1, Math.abs(midZ) / 110));
          const alpha = plane.ringAlpha * depthFactor;

          ctx.strokeStyle = `rgba(176, 146, 240, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isFront ? 1.05 : 0.85;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
      prev = p;
    }

    ctx.restore();
  });
}

/**
 * Draws the slowly rotating 3D cosmic orb with volumetric shading,
 * tilted 3D meridian/latitude arcs, and rotating surface stardust.
 */
function drawCentralOrb(ctx, cx, cy, time, surfaceNodes) {
  const orbTiltX = 0.36;
  const orbTiltZ = -0.38;
  const spin = time * 0.19;

  // Breathing outer cosmic halo
  const haloBreath = 1 + 0.04 * Math.sin(time * 0.95);
  const haloRadius = 144 * haloBreath;
  const halo = ctx.createRadialGradient(cx, cy, ORB_RADIUS * 0.45, cx, cy, haloRadius);
  halo.addColorStop(0, "rgba(174, 131, 255, 0.32)");
  halo.addColorStop(0.5, "rgba(145, 98, 238, 0.12)");
  halo.addColorStop(1, "rgba(174, 131, 255, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ORB_RADIUS, 0, Math.PI * 2);
  ctx.clip();

  // 3D volumetric sphere gradient (top-left primary illumination)
  const sphereGrad = ctx.createRadialGradient(
    cx - ORB_RADIUS * 0.36,
    cy - ORB_RADIUS * 0.38,
    ORB_RADIUS * 0.06,
    cx - ORB_RADIUS * 0.08,
    cy - ORB_RADIUS * 0.08,
    ORB_RADIUS * 1.18,
  );
  sphereGrad.addColorStop(0, "#f2e8ff");
  sphereGrad.addColorStop(0.22, "#cfafff");
  sphereGrad.addColorStop(0.52, "#9f70ff");
  sphereGrad.addColorStop(0.82, "#542ca0");
  sphereGrad.addColorStop(1, "#211140");
  ctx.fillStyle = sphereGrad;
  ctx.fillRect(cx - ORB_RADIUS, cy - ORB_RADIUS, ORB_RADIUS * 2, ORB_RADIUS * 2);

  // Subtle lower-right atmospheric bounce light for deeper 3D contour
  const rimLight = ctx.createRadialGradient(
    cx + ORB_RADIUS * 0.58,
    cy + ORB_RADIUS * 0.58,
    ORB_RADIUS * 0.05,
    cx + ORB_RADIUS * 0.35,
    cy + ORB_RADIUS * 0.35,
    ORB_RADIUS * 0.95,
  );
  rimLight.addColorStop(0, "rgba(199, 173, 255, 0.24)");
  rimLight.addColorStop(0.6, "rgba(140, 96, 232, 0.06)");
  rimLight.addColorStop(1, "rgba(140, 96, 232, 0)");
  ctx.fillStyle = rimLight;
  ctx.fillRect(cx - ORB_RADIUS, cy - ORB_RADIUS, ORB_RADIUS * 2, ORB_RADIUS * 2);

  // Rotating 3D meridian arcs
  const meridianCount = 6;
  const latSteps = 32;
  for (let m = 0; m < meridianCount; m++) {
    const lon = (m / meridianCount) * Math.PI + spin;
    let prev = null;

    for (let s = 0; s <= latSteps; s++) {
      const lat = -Math.PI / 2 + (s / latSteps) * Math.PI;
      const sx = ORB_RADIUS * Math.cos(lat) * Math.cos(lon);
      const sy = ORB_RADIUS * Math.sin(lat);
      const sz = ORB_RADIUS * Math.cos(lat) * Math.sin(lon);
      const r = rotate3D(sx, sy, sz, orbTiltX, 0, orbTiltZ);

      if (prev) {
        const midZ = (prev.z + r.z) * 0.5;
        if (midZ > 0) {
          const frontFade = 0.08 + 0.26 * (midZ / ORB_RADIUS);
          ctx.strokeStyle = `rgba(236, 224, 255, ${frontFade.toFixed(3)})`;
          ctx.lineWidth = 1.05;
        } else {
          ctx.strokeStyle = "rgba(54, 24, 108, 0.22)";
          ctx.lineWidth = 0.85;
        }
        ctx.beginPath();
        ctx.moveTo(cx + prev.x, cy + prev.y);
        ctx.lineTo(cx + r.x, cy + r.y);
        ctx.stroke();
      }
      prev = r;
    }
  }

  // Tilted latitude bands including luminous equator
  const latitudes = [
    { lat: -0.78, isEquator: false },
    { lat: -0.36, isEquator: false },
    { lat: 0, isEquator: true },
    { lat: 0.36, isEquator: false },
    { lat: 0.78, isEquator: false },
  ];
  const lonSteps = 40;
  latitudes.forEach(({ lat, isEquator }) => {
    let prev = null;
    const ringRadius = ORB_RADIUS * Math.cos(lat);
    const ringY = ORB_RADIUS * Math.sin(lat);

    for (let s = 0; s <= lonSteps; s++) {
      const lon = (s / lonSteps) * Math.PI * 2 + spin * 0.65;
      const sx = ringRadius * Math.cos(lon);
      const sz = ringRadius * Math.sin(lon);
      const r = rotate3D(sx, ringY, sz, orbTiltX, 0, orbTiltZ);

      if (prev) {
        const midZ = (prev.z + r.z) * 0.5;
        if (midZ > 0) {
          const base = isEquator ? 0.42 : 0.24;
          const alpha = base * (0.35 + 0.65 * (midZ / ORB_RADIUS));
          ctx.strokeStyle = `rgba(239, 228, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isEquator ? 1.35 : 0.95;
        } else {
          ctx.strokeStyle = "rgba(54, 24, 108, 0.2)";
          ctx.lineWidth = 0.8;
        }
        ctx.beginPath();
        ctx.moveTo(cx + prev.x, cy + prev.y);
        ctx.lineTo(cx + r.x, cy + r.y);
        ctx.stroke();
      }
      prev = r;
    }
  });

  // Rotating surface stardust nodes on the sphere
  surfaceNodes.forEach((node) => {
    const lon = node.lon + spin;
    const rSphere = ORB_RADIUS * 0.96;
    const sx = rSphere * Math.cos(node.lat) * Math.cos(lon);
    const sy = rSphere * Math.sin(node.lat);
    const sz = rSphere * Math.cos(node.lat) * Math.sin(lon);
    const r = rotate3D(sx, sy, sz, orbTiltX, 0, orbTiltZ);

    if (r.z <= -3) return;
    const limbFade = Math.min(1, Math.max(0, (r.z + 3) / 26));
    const twinkle = 0.6 + 0.4 * Math.sin(time * node.twinkleSpeed + node.twinklePhase);
    const alpha = node.brightness * limbFade * twinkle;
    if (alpha <= 0.04) return;

    drawGlowingParticle(ctx, cx + r.x, cy + r.y, node.size * 0.85, node.color, alpha);
  });

  // Soft inner Fresnel rim highlight
  const fresnel = ctx.createRadialGradient(cx, cy, ORB_RADIUS * 0.72, cx, cy, ORB_RADIUS);
  fresnel.addColorStop(0, "rgba(226, 206, 255, 0)");
  fresnel.addColorStop(0.84, "rgba(199, 173, 255, 0.06)");
  fresnel.addColorStop(1, "rgba(235, 220, 255, 0.34)");
  ctx.fillStyle = fresnel;
  ctx.fillRect(cx - ORB_RADIUS, cy - ORB_RADIUS, ORB_RADIUS * 2, ORB_RADIUS * 2);

  ctx.restore();

  // Subtle crisp outer rim definition
  ctx.strokeStyle = "rgba(226, 206, 255, 0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, ORB_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
}

export default function CosmicOrb({ reducedMotion = false }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);

  if (!sceneRef.current) {
    sceneRef.current = createSceneData();
  }

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let osReducedMotion = motionQuery.matches;
    let isVisible = true;
    let rafId = 0;
    let lastTimestamp = 0;
    let elapsed = 0;
    let renderScale = 1;
    let dpr = 1;

    const isMotionReduced = () => reducedMotion || osReducedMotion;

    const syncCanvasSize = () => {
      const width = container.clientWidth || LOGICAL_WIDTH;
      const height = container.clientHeight || width * (LOGICAL_HEIGHT / LOGICAL_WIDTH);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      renderScale = width / LOGICAL_WIDTH;
    };

    const drawFrame = (time) => {
      const { surfaceNodes, orbitingParticles, ambientStars } = sceneRef.current;

      ctx.setTransform(dpr * renderScale, 0, 0, dpr * renderScale, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Gentle vertical levitation inside the canvas bounds
      const floatY = isMotionReduced() ? 0 : Math.sin(time * 0.95) * 3.5;
      const cx = CENTER_X;
      const cy = CENTER_Y + floatY;

      // 1. Distant ambient twinkling stars
      ambientStars.forEach((star) => {
        const driftX = isMotionReduced()
          ? 0
          : Math.sin(time * star.driftSpeed + star.driftPhase) * star.driftAmpX;
        const driftY = isMotionReduced()
          ? 0
          : Math.cos(time * star.driftSpeed * 0.85 + star.driftPhase) * star.driftAmpY;
        const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(time * star.twinkleSpeed + star.twinklePhase));
        const sx = star.x + driftX;
        const sy = star.y + driftY;

        if (star.isCross) {
          drawStarFlare(ctx, sx, sy, star.size * 0.95, star.color, twinkle * 0.72, time * 0.15);
        } else {
          drawGlowingParticle(ctx, sx, sy, star.size, star.color, twinkle * 0.65);
        }
      });

      // 2. Compute current 3D positions for all orbiting particles & sort into back/front
      const backParticles = [];
      const frontParticles = [];

      orbitingParticles.forEach((p) => {
        const plane = ORBIT_PLANES[p.planeIndex];
        const angle = p.angle0 + time * p.speed;
        const lx = p.rx * Math.cos(angle);
        const lz = p.rz * Math.sin(angle);
        const rotated = rotate3D(
          lx,
          p.yOffset,
          lz,
          plane.tiltX + p.tiltOffsetX,
          plane.tiltY,
          plane.tiltZ + p.tiltOffsetZ,
        );
        const projected = project3D(rotated.x, rotated.y, rotated.z, cx, cy);
        const twinkle =
          0.56 + 0.44 * (0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.twinklePhase));

        const item = {
          ...projected,
          size: p.size * projected.scale,
          color: p.color,
          isStar: p.isStar,
          alpha: p.baseAlpha * twinkle,
        };

        if (rotated.z < 0) {
          backParticles.push(item);
        } else {
          frontParticles.push(item);
        }
      });

      backParticles.sort((a, b) => a.z - b.z);
      frontParticles.sort((a, b) => a.z - b.z);

      // 3. Back half of orbital rings + back-hemisphere particles (occluded behind orb)
      drawOrbitRingsPass(ctx, cx, cy, time, "back");

      backParticles.forEach((item) => {
        const dx = item.x - cx;
        const dy = item.y - cy;
        if (dx * dx + dy * dy < (ORB_RADIUS - 1) * (ORB_RADIUS - 1)) return;

        const depthDim = 0.42 + 0.38 * (1 - Math.min(1, Math.abs(item.z) / 135));
        const alpha = item.alpha * depthDim;

        if (item.isStar) {
          drawStarFlare(ctx, item.x, item.y, item.size * 0.9, item.color, alpha, time * 0.25);
        } else {
          drawGlowingParticle(ctx, item.x, item.y, item.size, item.color, alpha);
        }
      });

      // 4. Slowly rotating 3D cosmic orb
      drawCentralOrb(ctx, cx, cy, time, surfaceNodes);

      // 5. Front half of orbital rings + front-hemisphere glowing stars & particles
      drawOrbitRingsPass(ctx, cx, cy, time, "front");

      frontParticles.forEach((item) => {
        const depthBoost = 0.86 + 0.24 * Math.min(1, item.z / 120);
        const alpha = Math.min(1, item.alpha * depthBoost);

        if (item.isStar) {
          drawStarFlare(ctx, item.x, item.y, item.size, item.color, alpha, time * 0.25);
        } else {
          drawGlowingParticle(ctx, item.x, item.y, item.size, item.color, alpha);
        }
      });
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTimestamp = 0;
    };

    const tick = (timestamp) => {
      if (!lastTimestamp) {
        lastTimestamp = timestamp;
      }
      const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;
      elapsed += dt;

      drawFrame(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    const syncLoopState = () => {
      if (isMotionReduced() || !isVisible || document.hidden) {
        stopLoop();
        drawFrame(isMotionReduced() ? STATIC_TIME : elapsed);
        return;
      }
      if (!rafId) {
        lastTimestamp = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    syncCanvasSize();
    syncLoopState();

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (isMotionReduced() || !isVisible || document.hidden) {
        drawFrame(isMotionReduced() ? STATIC_TIME : elapsed);
      }
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncLoopState();
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    const handleMotionChange = (event) => {
      osReducedMotion = event.matches;
      syncLoopState();
    };
    motionQuery.addEventListener("change", handleMotionChange);

    const handleVisibilityChange = () => {
      syncLoopState();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motionQuery.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="art cosmic-orb"
      role="img"
      aria-label="Animated 3D cosmic orb with glowing stars and particles orbiting around it"
    >
      <canvas ref={canvasRef} className="cosmic-orb-canvas" aria-hidden="true" />
    </div>
  );
}
