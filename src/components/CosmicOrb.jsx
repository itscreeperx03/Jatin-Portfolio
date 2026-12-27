import { useEffect, useRef } from "react";
import heroPortraitCutoutUrl from "../../assets/images/hero-portrait-cutout.webp";
import { isLowPowerDevice } from "../utils/devicePerf";

const STAGE_W = 600;
const STAGE_H = 480;

// Sci-fi planet center positioned naturally above the open palm in 600x480 stage
const PLANET_CX = 156;
const PLANET_CY = 198;
const PLANET_RADIUS = 84;
const PALM_X = 156;
const PALM_Y = 328;
const FOV = 520;
const DEG = Math.PI / 180;

// Original procedural alien landmasses [lonDeg, latDeg] across 360 deg longitude
const ALIEN_CONTINENTS = [
  {
    color: [34, 211, 238], // electric cyan ridge
    rim: [165, 243, 252],
    pts: [
      [-155, 28], [-132, 46], [-102, 42], [-88, 18], [-98, -6], [-126, -18],
      [-148, -4], [-162, 12],
    ],
  },
  {
    color: [167, 139, 250], // bioluminescent cosmic violet basin
    rim: [221, 214, 254],
    pts: [
      [-58, -12], [-34, -4], [-18, -26], [-28, -48], [-54, -44], [-68, -28],
    ],
  },
  {
    color: [56, 189, 248], // alien turquoise archipelago
    rim: [186, 230, 253],
    pts: [
      [-16, 48], [16, 56], [42, 38], [32, 14], [4, 8], [-18, 22],
    ],
  },
  {
    color: [139, 92, 246], // crystalline violet continent
    rim: [196, 181, 253],
    pts: [
      [58, 14], [92, 26], [116, 4], [104, -26], [74, -34], [52, -10],
    ],
  },
  {
    color: [34, 211, 238], // northern polar rift
    rim: [165, 243, 252],
    pts: [
      [126, 44], [156, 54], [176, 36], [164, 18], [134, 22],
    ],
  },
  {
    color: [56, 189, 248], // southern glowing basin
    rim: [224, 242, 254],
    pts: [
      [-115, -36], [-85, -32], [-78, -56], [-108, -62], [-128, -48],
    ],
  },
];

// Alien crater / vortex highlights [lonDeg, latDeg, radiusFactor]
const ALIEN_NODES = [
  [-122, 20, 4.2],
  [-44, -28, 3.6],
  [18, 32, 4.5],
  [88, -4, 4.0],
  [148, 34, 3.2],
  [-98, -46, 3.4],
];

const RING_SPECS = [
  {
    rx: 138,
    rz: 112,
    tiltX: 0.36,
    tiltY: 0.08,
    tiltZ: -0.26,
    alpha: 0.72,
    widthFront: 1.8,
    widthBack: 1.0,
    dashed: false,
    spin: 0.14,
    color: [103, 232, 249], // cyan
  },
  {
    rx: 120,
    rz: 96,
    tiltX: 0.44,
    tiltY: -0.12,
    tiltZ: 0.36,
    alpha: 0.62,
    widthFront: 1.55,
    widthBack: 0.9,
    dashed: false,
    spin: -0.18,
    color: [180, 150, 255], // cosmic violet
  },
  {
    rx: 156,
    rz: 126,
    tiltX: 0.3,
    tiltY: 0.04,
    tiltZ: -0.14,
    alpha: 0.42,
    widthFront: 1.15,
    widthBack: 0.75,
    dashed: true,
    spin: 0.24,
    color: [56, 189, 248], // electric blue telemetry arc
  },
];

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
  return { x: cx + x * scale, y: cy + y * scale, z, scale };
}

function easeOutCubic(t) {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv;
}

function createParticlesData(lowPower = false) {
  const rand = createRng(48291);
  const orbitCount = lowPower ? 12 : 24;
  const palette = [
    [103, 232, 249], // cyan
    [56, 189, 248],  // electric blue
    [180, 150, 255], // violet
    [224, 250, 255], // starlight cyan
  ];

  // Revolving particles at varying orbital radii, tilts, and independent speeds
  const orbitingParticles = Array.from({ length: orbitCount }, (_, i) => {
    const dir = i % 3 === 1 ? -1 : 1;
    const plane = i % RING_SPECS.length;
    const spec = RING_SPECS[plane];
    return {
      rx: spec.rx * (0.86 + rand() * 0.28),
      rz: spec.rz * (0.86 + rand() * 0.28),
      tiltX: spec.tiltX + (rand() - 0.5) * 0.34,
      tiltY: spec.tiltY + (rand() - 0.5) * 0.22,
      tiltZ: spec.tiltZ + (rand() - 0.5) * 0.34,
      yOffset: (rand() - 0.5) * 18,
      angle0: (i / orbitCount) * Math.PI * 2 + rand() * 0.6,
      speed: (0.36 + rand() * 0.72) * dir,
      size: 1.1 + rand() * 1.65,
      color: palette[i % palette.length],
      twinkleSpeed: 1.2 + rand() * 2,
      twinklePhase: rand() * Math.PI * 2,
      baseAlpha: 0.64 + rand() * 0.34,
    };
  });

  // Subtle particles rising from the open palm into the holographic beam
  const palmSparks = Array.from({ length: lowPower ? 6 : 12 }, (_, i) => ({
    phase: i / (lowPower ? 6 : 12) + rand() * 0.08,
    speed: 0.24 + rand() * 0.16,
    spreadX: (rand() - 0.5) * 1.6,
    swirlFreq: 2 + rand() * 2,
    swirlAmp: 3 + rand() * 6,
    size: 1 + rand() * 1.25,
    color: i % 2 === 0 ? [103, 232, 249] : [180, 150, 255],
  }));

  return { orbitingParticles, palmSparks };
}

function drawParticle(ctx, x, y, size, rgb, alpha, lowPower) {
  if (alpha <= 0.02) return;
  const glowR = size * 3;
  if (!lowPower) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, glowR);
    grad.addColorStop(0, `rgba(232, 253, 255, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.4, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.55).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.34).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, size * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = `rgba(240, 254, 255, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.7, size * 0.7), 0, Math.PI * 2);
  ctx.fill();
}

function drawRingPass(ctx, cx, cy, time, pass, scale, holoAlpha, lowPower) {
  const segments = lowPower ? 52 : 84;
  const drawFront = pass === "front";

  RING_SPECS.forEach((spec) => {
    ctx.save();
    ctx.lineCap = "round";
    if (spec.dashed) {
      ctx.setLineDash([3, 7]);
      ctx.lineDashOffset = -time * 14;
    }

    const spin = time * spec.spin;
    const rx = spec.rx * scale;
    const rz = spec.rz * scale;
    let prev = null;

    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2 + spin;
      const r = rotate3D(
        rx * Math.cos(a),
        0,
        rz * Math.sin(a),
        spec.tiltX,
        spec.tiltY,
        spec.tiltZ,
      );
      const p = project3D(r.x, r.y, r.z, cx, cy);

      if (prev) {
        const midZ = (prev.z + p.z) * 0.5;
        const isFront = midZ >= 0;
        if (isFront === drawFront) {
          const depthFactor = isFront ? 0.72 + 0.28 * Math.min(1, midZ / 120) : 0.32;
          const alpha = spec.alpha * depthFactor * holoAlpha;
          ctx.strokeStyle = `rgba(${spec.color[0]}, ${spec.color[1]}, ${spec.color[2]}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isFront ? spec.widthFront : spec.widthBack;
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

/** Renders the independent continuously rotating sci-fi alien planet on its own canvas layer. */
function drawAlienPlanet(ctx, cx, cy, time, scale, alpha, lowPower, reduced) {
  const radius = PLANET_RADIUS * scale;
  if (radius <= 4 || alpha <= 0.02) return;

  const tiltX = 0.28;
  const tiltZ = -0.22;
  const surfaceSpin = reduced ? 0.6 : 0.6 + time * 0.28;
  const atmosSpin = reduced ? 0.6 : 0.6 + time * 0.42;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Dual cyan + cosmic violet atmospheric glow
  const haloR = radius * 1.85;
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, haloR);
  halo.addColorStop(0, "rgba(103, 232, 249, 0.42)");
  halo.addColorStop(0.45, "rgba(167, 139, 250, 0.2)");
  halo.addColorStop(0.8, "rgba(56, 189, 248, 0.06)");
  halo.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Clip sphere interior
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Deep alien ocean / crust shading
  const baseGrad = ctx.createRadialGradient(
    cx - radius * 0.32,
    cy - radius * 0.34,
    radius * 0.08,
    cx + radius * 0.22,
    cy + radius * 0.24,
    radius * 1.25,
  );
  baseGrad.addColorStop(0, "#155e75");
  baseGrad.addColorStop(0.38, "#0c3554");
  baseGrad.addColorStop(0.75, "#1e1b4b");
  baseGrad.addColorStop(1, "#09071a");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Rotating bioluminescent alien continents & crystalline ridges
  for (const poly of ALIEN_CONTINENTS) {
    let visible = 0;
    const pts = [];

    for (const [lonDeg, latDeg] of poly.pts) {
      const lon = lonDeg * DEG + surfaceSpin;
      const lat = latDeg * DEG;
      const sx = radius * Math.cos(lat) * Math.cos(lon);
      const sy = -radius * Math.sin(lat);
      const sz = radius * Math.cos(lat) * Math.sin(lon);
      const r = rotate3D(sx, sy, sz, tiltX, 0, tiltZ);

      if (r.z > -radius * 0.08) visible++;

      if (r.z >= 0) {
        pts.push({ x: cx + r.x, y: cy + r.y });
      } else {
        const len2D = Math.hypot(r.x, r.y) || 1;
        pts.push({
          x: cx + (r.x / len2D) * radius * 1.07,
          y: cy + (r.y / len2D) * radius * 1.07,
        });
      }
    }

    if (visible < 2) continue;
    ctx.beginPath();
    // Smooth closed spline through polygon midpoints for organic alien landforms
    const lastPt = pts[pts.length - 1];
    const firstMidX = (lastPt.x + pts[0].x) * 0.5;
    const firstMidY = (lastPt.y + pts[0].y) * 0.5;
    ctx.moveTo(firstMidX, firstMidY);
    for (let idx = 0; idx < pts.length; idx++) {
      const curr = pts[idx];
      const next = pts[(idx + 1) % pts.length];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(${poly.color[0]}, ${poly.color[1]}, ${poly.color[2]}, 0.52)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${poly.rim[0]}, ${poly.rim[1]}, ${poly.rim[2]}, 0.65)`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Rotating glowing alien surface vortices / energy cores
  for (const [lonDeg, latDeg, nodeR] of ALIEN_NODES) {
    const lon = lonDeg * DEG + surfaceSpin;
    const lat = latDeg * DEG;
    const sx = radius * 0.98 * Math.cos(lat) * Math.cos(lon);
    const sy = -radius * 0.98 * Math.sin(lat);
    const sz = radius * 0.98 * Math.cos(lat) * Math.sin(lon);
    const r = rotate3D(sx, sy, sz, tiltX, 0, tiltZ);
    if (r.z <= 2) continue;
    const limbFade = Math.min(1, r.z / (radius * 0.45));
    drawParticle(ctx, cx + r.x, cy + r.y, nodeR * 0.55, [165, 243, 252], limbFade * 0.85, lowPower);
  }

  // Faster-rotating translucent atmospheric cloud bands (layered parallax)
  [-0.45, -0.1, 0.28, 0.58].forEach((lat, idx) => {
    const ringR = radius * Math.cos(lat);
    const ringY = -radius * Math.sin(lat);
    const arcSpan = idx % 2 === 0 ? Math.PI * 0.72 : Math.PI * 0.55;
    const startLon = atmosSpin + idx * 1.45;
    ctx.strokeStyle =
      idx % 2 === 0 ? "rgba(165, 243, 252, 0.26)" : "rgba(196, 181, 253, 0.24)";
    ctx.lineWidth = idx === 1 ? 2.6 : 1.7;
    ctx.lineCap = "round";
    ctx.beginPath();
    let started = false;
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const a = startLon + (s / steps) * arcSpan;
      const r = rotate3D(ringR * Math.cos(a), ringY, ringR * Math.sin(a), tiltX, 0, tiltZ);
      if (r.z > 0) {
        if (!started) {
          ctx.moveTo(cx + r.x, cy + r.y);
          started = true;
        } else {
          ctx.lineTo(cx + r.x, cy + r.y);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();
  });

  // Soft nightside terminator shadow + cyan-violet atmospheric rim glow
  const terminator = ctx.createRadialGradient(
    cx - radius * 0.42,
    cy - radius * 0.38,
    radius * 0.15,
    cx - radius * 0.15,
    cy - radius * 0.1,
    radius * 1.15,
  );
  terminator.addColorStop(0, "rgba(224, 253, 255, 0.14)");
  terminator.addColorStop(0.58, "rgba(15, 23, 42, 0)");
  terminator.addColorStop(1, "rgba(9, 7, 26, 0.62)");
  ctx.fillStyle = terminator;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Fresnel atmospheric cyan & violet edge glow
  const fresnel = ctx.createRadialGradient(cx, cy, radius * 0.66, cx, cy, radius);
  fresnel.addColorStop(0, "rgba(103, 232, 249, 0)");
  fresnel.addColorStop(0.8, "rgba(167, 139, 250, 0.22)");
  fresnel.addColorStop(1, "rgba(165, 243, 252, 0.78)");
  ctx.fillStyle = fresnel;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  ctx.restore();

  // Outer crisp atmospheric ring highlight
  ctx.strokeStyle = "rgba(165, 243, 252, 0.75)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export default function CosmicOrb({ reducedMotion = false }) {
  const containerRef = useRef(null);
  const backCanvasRef = useRef(null);
  const planetCanvasRef = useRef(null);
  const frontCanvasRef = useRef(null);
  const dataRef = useRef(null);
  const lowPowerRef = useRef(null);

  if (lowPowerRef.current === null) {
    lowPowerRef.current = isLowPowerDevice();
  }
  if (!dataRef.current) {
    dataRef.current = createParticlesData(lowPowerRef.current);
  }

  useEffect(() => {
    const container = containerRef.current;
    const backCanvas = backCanvasRef.current;
    const planetCanvas = planetCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!container || !backCanvas || !planetCanvas || !frontCanvas) return;

    const bctx = backCanvas.getContext("2d");
    const pctx = planetCanvas.getContext("2d");
    const fctx = frontCanvas.getContext("2d");
    if (!bctx || !pctx || !fctx) return;

    const lowPower = lowPowerRef.current;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let osReducedMotion = motionQuery.matches;
    let isVisible = true;
    let rafId = 0;
    let lastTimestamp = 0;
    let elapsed = 0;
    let renderScale = 1;
    let dpr = 1;
    const minFrameMs = lowPower ? 28 : 0;

    const isMotionReduced = () => reducedMotion || osReducedMotion;

    const syncSizes = () => {
      const width = container.clientWidth || STAGE_W;
      dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.35 : 2);
      const cw = Math.max(1, Math.round(width * dpr));
      const ch = Math.max(1, Math.round(width * (STAGE_H / STAGE_W) * dpr));
      renderScale = width / STAGE_W;

      [backCanvas, planetCanvas, frontCanvas].forEach((cvs) => {
        cvs.width = cw;
        cvs.height = ch;
      });
    };

    const drawAllLayers = (time) => {
      const { orbitingParticles, palmSparks } = dataRef.current;
      const reduced = isMotionReduced();

      // Entrance materialization: palm projection -> planet -> rings & particles
      const beamAlpha = reduced ? 1 : easeOutCubic(time / 0.55);
      const holoAlpha = reduced ? 1 : easeOutCubic((time - 0.18) / 0.95);
      const holoScale = reduced ? 1 : 0.8 + 0.2 * holoAlpha;

      // Gentle planetary hovering above the open palm
      const floatY = reduced ? 0 : Math.sin(time * 1.25) * 4.5;
      const cy = PLANET_CY + floatY;

      [bctx, pctx, fctx].forEach((ctx) => {
        ctx.setTransform(dpr * renderScale, 0, 0, dpr * renderScale, 0, 0);
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      });

      // --- LAYER 2 (Back Canvas): Palm holographic projection beam + back rings + z < 0 particles ---
      if (beamAlpha > 0.02) {
        const beamBaseY = PALM_Y + 6;
        const coneTopY = cy + PLANET_RADIUS * holoScale * 0.16;
        const topW = PLANET_RADIUS * holoScale * 1.05;
        const coneGrad = bctx.createLinearGradient(PALM_X, beamBaseY, PLANET_CX, coneTopY);
        coneGrad.addColorStop(0, "rgba(103, 232, 249, 0)");
        coneGrad.addColorStop(0.14, `rgba(103, 232, 249, ${(0.3 * beamAlpha).toFixed(3)})`);
        coneGrad.addColorStop(0.55, `rgba(180, 150, 255, ${(0.14 * beamAlpha).toFixed(3)})`);
        coneGrad.addColorStop(1, "rgba(14, 165, 233, 0)");

        bctx.fillStyle = coneGrad;
        bctx.beginPath();
        bctx.moveTo(PALM_X - 42, beamBaseY);
        bctx.lineTo(PLANET_CX - topW, coneTopY);
        bctx.lineTo(PLANET_CX + topW, coneTopY);
        bctx.lineTo(PALM_X + 42, beamBaseY);
        bctx.closePath();
        bctx.fill();

        // Soft glowing emitter ellipse cradled naturally above the cupped palm
        const palmGlow = bctx.createRadialGradient(PALM_X, PALM_Y - 2, 2, PALM_X, PALM_Y - 2, 46);
        palmGlow.addColorStop(0, `rgba(224, 253, 255, ${(0.48 * beamAlpha).toFixed(3)})`);
        palmGlow.addColorStop(0.5, `rgba(103, 232, 249, ${(0.18 * beamAlpha).toFixed(3)})`);
        palmGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
        bctx.fillStyle = palmGlow;
        bctx.beginPath();
        bctx.ellipse(PALM_X, PALM_Y - 2, 46, 14, 0, 0, Math.PI * 2);
        bctx.fill();
      }

      // Compute 3D orbiting particle positions & depth-sort into Back vs Front layers
      const backParticles = [];
      const frontParticles = [];
      if (holoAlpha > 0.02) {
        orbitingParticles.forEach((p) => {
          const angle = p.angle0 + time * p.speed;
          const rotated = rotate3D(
            p.rx * holoScale * Math.cos(angle),
            p.yOffset,
            p.rz * holoScale * Math.sin(angle),
            p.tiltX,
            p.tiltY,
            p.tiltZ,
          );
          const projected = project3D(rotated.x, rotated.y, rotated.z, PLANET_CX, cy);
          const twinkle =
            0.54 + 0.46 * (0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.twinklePhase));
          const item = {
            ...projected,
            size: p.size * projected.scale,
            color: p.color,
            alpha: p.baseAlpha * twinkle * holoAlpha,
          };
          if (rotated.z < 0) backParticles.push(item);
          else frontParticles.push(item);
        });

        drawRingPass(bctx, PLANET_CX, cy, time, "back", holoScale, holoAlpha, lowPower);
        backParticles.forEach((item) => {
          drawParticle(bctx, item.x, item.y, item.size, item.color, item.alpha * 0.72, lowPower);
        });

        // --- LAYER 3 (Independent Planet Canvas): Continuously rotating alien surface & atmosphere ---
        drawAlienPlanet(pctx, PLANET_CX, cy, time, holoScale, holoAlpha, lowPower, reduced);

        // --- LAYER 4 (Front Canvas): Cyan/violet front rings, z >= 0 particles & palm rising sparks ---
        drawRingPass(fctx, PLANET_CX, cy, time, "front", holoScale, holoAlpha, lowPower);
        frontParticles.forEach((item) => {
          drawParticle(fctx, item.x, item.y, item.size, item.color, item.alpha, lowPower);
        });
      }

      if (beamAlpha > 0.04) {
        const startY = PALM_Y - 6;
        const travel = startY - (cy - PLANET_RADIUS * 0.4);
        palmSparks.forEach((sp) => {
          const t = (sp.phase + time * sp.speed) % 1;
          const sy = startY - t * travel;
          const spread = 20 + t * 68;
          const sx =
            PLANET_CX +
            sp.spreadX * spread * 0.5 +
            Math.sin(t * Math.PI * sp.swirlFreq + time) * sp.swirlAmp;
          const fade = t < 0.16 ? t / 0.16 : t > 0.72 ? (1 - t) / 0.28 : 1;
          drawParticle(fctx, sx, sy, sp.size, sp.color, fade * beamAlpha * 0.85, lowPower);
        });
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTimestamp = 0;
    };

    const tick = (timestamp) => {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const deltaMs = timestamp - lastTimestamp;
      if (minFrameMs > 0 && deltaMs < minFrameMs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, deltaMs / 1000);
      lastTimestamp = timestamp;
      elapsed += dt;

      drawAllLayers(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    const syncLoopState = () => {
      if (isMotionReduced() || !isVisible || document.hidden) {
        stopLoop();
        drawAllLayers(isMotionReduced() ? 0 : elapsed);
        return;
      }
      if (!rafId) {
        lastTimestamp = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    syncSizes();
    syncLoopState();

    const resizeObserver = new ResizeObserver(() => {
      syncSizes();
      if (isMotionReduced() || !isVisible || document.hidden) {
        drawAllLayers(isMotionReduced() ? 0 : elapsed);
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

    const handleVisibilityChange = () => syncLoopState();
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
      className="art hero-portrait-stage is-cutout"
      role="img"
      aria-label="Portrait of Jatin Rabha looking toward a rotating glowing sci-fi planet with cyan and violet rings hovering above his open palm"
    >
      {/* Layer 1: Stationary isolated portrait & upward open palm (zero stretching or facial animation) */}
      <img
        className="hero-portrait-img"
        src={heroPortraitCutoutUrl}
        alt=""
        width={1200}
        height={960}
        decoding="async"
        fetchPriority="high"
      />
      {/* Layer 2: Soft palm projection beam, back rings, & particles behind the planet */}
      <canvas ref={backCanvasRef} className="hero-holo-canvas layer-back" aria-hidden="true" />
      {/* Layer 3: Independent continuously rotating & hovering sci-fi alien planet */}
      <canvas ref={planetCanvasRef} className="hero-holo-canvas layer-planet" aria-hidden="true" />
      {/* Layer 4: Front cyan/violet rings, revolving particles, & palm sparks */}
      <canvas ref={frontCanvasRef} className="hero-holo-canvas layer-front" aria-hidden="true" />
    </div>
  );
}
