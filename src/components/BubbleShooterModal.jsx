import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BEST_SCORE_STORAGE_KEY,
  BUBBLE_COLORS,
  BUBBLE_RADIUS,
  DANGER_Y,
  GAME_HEIGHT,
  GAME_WIDTH,
  LAUNCHER_X,
  LAUNCHER_Y,
  MAX_AIM_ANGLE,
  MIN_AIM_ANGLE,
  ROW_STEP,
  SHOT_SPEED,
  TOP_PAD,
  WALL_LEFT,
  WALL_RIGHT,
  advanceContinuousDescent,
  computeAimTrajectory,
  createIncomingRow,
  createInitialGrid,
  findBestSnapCell,
  getCellCenter,
  getDescentSpeed,
  getDifficultyConfig,
  hasReachedDangerLine,
  pickShooterColor,
  readStoredBestScore,
  resolveBubbleLanding,
  saveStoredBestScore,
} from "../game/bubbleEngine";
import { soundFX } from "../game/soundEffects";
import { EASE_OUT_EXPO, SPRING_SNAPPY } from "../motion/variants";
import { isLowPowerDevice } from "../utils/devicePerf";

export { BEST_SCORE_STORAGE_KEY, readStoredBestScore };

function createStarField(count = isLowPowerDevice() ? 20 : 44) {
  let seed = 51093;
  const rand = () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: rand() * GAME_WIDTH,
    y: rand() * GAME_HEIGHT,
    r: 0.6 + rand() * 1.4,
    speed: 6 + rand() * 16,
    phase: rand() * Math.PI * 2,
    alpha: 0.28 + rand() * 0.55,
  }));
}

function drawBubble(ctx, x, y, colorIdx, radius = BUBBLE_RADIUS, alpha = 1) {
  const palette = BUBBLE_COLORS[colorIdx] || BUBBLE_COLORS[0];
  ctx.save();
  ctx.globalAlpha = alpha;

  // Outer aura
  const aura = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 1.38);
  aura.addColorStop(0, palette.glow);
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.38, 0, Math.PI * 2);
  ctx.fill();

  // Main cosmic sphere
  const grad = ctx.createRadialGradient(
    x - radius * 0.34,
    y - radius * 0.36,
    radius * 0.08,
    x,
    y,
    radius,
  );
  grad.addColorStop(0, palette.core);
  grad.addColorStop(0.42, palette.mid);
  grad.addColorStop(1, palette.edge);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Crisp specular glint
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.32,
    y - radius * 0.34,
    radius * 0.22,
    radius * 0.13,
    -0.55,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  ctx.restore();
}

function drawSpaceshipLauncher(ctx, aimAngle, loadedColor, isFiring) {
  ctx.save();
  ctx.translate(LAUNCHER_X, LAUNCHER_Y);

  // Subtle launch pad ring
  ctx.strokeStyle = "rgba(180, 150, 255, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 29, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(aimAngle + Math.PI / 2);

  // Thruster glow
  const thruster = ctx.createRadialGradient(0, 22, 1, 0, 24, 16);
  thruster.addColorStop(0, "rgba(226, 206, 255, 0.85)");
  thruster.addColorStop(0.5, "rgba(180, 150, 255, 0.35)");
  thruster.addColorStop(1, "rgba(180, 150, 255, 0)");
  ctx.fillStyle = thruster;
  ctx.beginPath();
  ctx.arc(0, 24, 16, 0, Math.PI * 2);
  ctx.fill();

  // Wings
  ctx.fillStyle = "#5930ac";
  ctx.strokeStyle = "rgba(203, 180, 255, 0.65)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(-22, 16);
  ctx.lineTo(-9, 13);
  ctx.lineTo(0, 20);
  ctx.lineTo(9, 13);
  ctx.lineTo(22, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fuselage
  const hullGrad = ctx.createLinearGradient(0, -28, 0, 18);
  hullGrad.addColorStop(0, "#f7f3ff");
  hullGrad.addColorStop(0.5, "#c7adff");
  hullGrad.addColorStop(1, "#6c3fd1");
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, -29);
  ctx.quadraticCurveTo(10, -12, 8, 16);
  ctx.lineTo(-8, 16);
  ctx.quadraticCurveTo(-10, -12, 0, -29);
  ctx.closePath();
  ctx.fill();

  // Loaded bubble inside launch cradle when idle
  if (!isFiring && loadedColor !== null) {
    drawBubble(ctx, 0, -4, loadedColor, BUBBLE_RADIUS * 0.72, 0.98);
  }

  ctx.restore();
}

export default function BubbleShooterModal({
  isOpen,
  onClose,
  returnFocusRef,
  bestScore,
  onBestScoreChange,
}) {
  const shouldReduceMotion = useReducedMotion();
  const canvasRef = useRef(null);
  const closeBtnRef = useRef(null);
  const wasOpenRef = useRef(false);
  const bestScoreRef = useRef(bestScore);

  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  const initialSpeed = getDescentSpeed(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [hud, setHud] = useState({
    score: 0,
    best: bestScore,
    combo: 0,
    tierLabel: "Cruiser",
    activeColors: 4,
    nextColor: 0,
    descentSpeed: initialSpeed,
    nextRowSeconds: Math.ceil(ROW_STEP / initialSpeed),
    isNewBest: false,
  });

  const keysPressedRef = useRef({ left: false, right: false });
  const pointerAimingRef = useRef(false);
  const stateRef = useRef(null);

  const initGameState = useCallback(
    (currentBest) => {
      const diff = getDifficultyConfig(0);
      const { grid, parityOffset } = createInitialGrid(5, diff.activeColors);
      const pendingTopRow = createIncomingRow((parityOffset + 1) & 1, diff.activeColors);
      const currentColor = pickShooterColor(grid, diff.activeColors, Math.random, pendingTopRow);
      const nextColor = pickShooterColor(grid, diff.activeColors, Math.random, pendingTopRow);
      const speed = getDescentSpeed(0);

      stateRef.current = {
        grid,
        parityOffset,
        scrollOffsetY: 0,
        pendingTopRow,
        aimAngle: -Math.PI / 2,
        currentColor,
        nextColor,
        projectile: null,
        trail: [],
        particles: [],
        fallingBubbles: [],
        floatingTexts: [],
        stars: createStarField(),
        score: 0,
        best: currentBest,
        isNewBest: false,
        combo: 0,
        elapsed: 0,
        gameOver: false,
      };

      setIsPaused(false);
      setIsGameOver(false);
      setHud({
        score: 0,
        best: currentBest,
        combo: 0,
        tierLabel: diff.label,
        activeColors: diff.activeColors,
        nextColor,
        descentSpeed: speed,
        nextRowSeconds: Math.ceil(ROW_STEP / speed),
        isNewBest: false,
      });
    },
    [],
  );

  // Sync mute state to audio synth
  useEffect(() => {
    soundFX.setMuted(isMuted);
  }, [isMuted]);

  // Initialize state & manage body scroll + focus on modal open/close
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      initGameState(bestScoreRef.current);
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      closeBtnRef.current?.focus();
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus({ preventScroll: true });
    }
    return undefined;
  }, [isOpen, initGameState, returnFocusRef]);

  const syncHudFromState = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    const diff = getDifficultyConfig(st.score);
    const speed = getDescentSpeed(st.score);
    setHud({
      score: st.score,
      best: st.best,
      combo: st.combo,
      tierLabel: diff.label,
      activeColors: diff.activeColors,
      nextColor: st.nextColor,
      descentSpeed: speed,
      nextRowSeconds: Math.max(1, Math.ceil((ROW_STEP - st.scrollOffsetY) / speed)),
      isNewBest: st.isNewBest,
    });
  }, []);

  const fireBubble = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.gameOver || isPaused || st.projectile) return;

    st.projectile = {
      x: LAUNCHER_X,
      y: LAUNCHER_Y,
      vx: Math.cos(st.aimAngle) * SHOT_SPEED,
      vy: Math.sin(st.aimAngle) * SHOT_SPEED,
      color: st.currentColor,
    };
    st.trail = [];

    const diff = getDifficultyConfig(st.score);
    st.currentColor = st.nextColor;
    st.nextColor = pickShooterColor(st.grid, diff.activeColors, Math.random, st.pendingTopRow);

    soundFX.playShoot();
    syncHudFromState();
  }, [isPaused, syncHudFromState]);

  const handleRestart = useCallback(() => {
    const currentBest = Math.max(bestScoreRef.current, stateRef.current?.best || 0);
    initGameState(currentBest);
  }, [initGameState]);

  // Keyboard controls while modal is open
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "p" || e.key === "P") {
        if (!stateRef.current?.gameOver) {
          setIsPaused((p) => !p);
        }
        return;
      }
      if (e.key === "m" || e.key === "M") {
        setIsMuted((m) => !m);
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        keysPressedRef.current.left = true;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        keysPressedRef.current.right = true;
      } else if (e.key === " " || e.key === "ArrowUp" || e.key === "Enter") {
        if (document.activeElement?.tagName === "BUTTON" && e.key === "Enter") {
          return;
        }
        e.preventDefault();
        fireBubble();
      }
    };

    const onKeyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysPressedRef.current.left = false;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysPressedRef.current.right = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      keysPressedRef.current = { left: false, right: false };
    };
  }, [isOpen, fireBubble, onClose]);

  const updateAimFromClientPoint = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st || st.gameOver || isPaused) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = ((clientX - rect.left) / rect.width) * GAME_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * GAME_HEIGHT;

    const dx = x - LAUNCHER_X;
    const dy = Math.min(-24, y - LAUNCHER_Y);
    const angle = Math.atan2(dy, dx);
    st.aimAngle = Math.min(MAX_AIM_ANGLE, Math.max(MIN_AIM_ANGLE, angle));
  };

  // Main animation & physics loop
  useEffect(() => {
    if (!isOpen) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const lowPower = isLowPowerDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2);
    canvas.width = GAME_WIDTH * dpr;
    canvas.height = GAME_HEIGHT * dpr;

    let rafId = 0;
    let lastTs = 0;
    let hudTimer = 0;

    const spawnPopParticles = (x, y, colorIdx, count = lowPower ? 5 : 9) => {
      if (shouldReduceMotion) return;
      const st = stateRef.current;
      const palette = BUBBLE_COLORS[colorIdx] || BUBBLE_COLORS[0];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 45 + Math.random() * 110;
        st.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 1.8 + Math.random() * 2.2,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.65,
          color: palette.mid,
        });
      }
    };

    const handleLanding = (snapX, snapY, hitCell) => {
      const st = stateRef.current;
      const proj = st.projectile;
      st.projectile = null;
      st.trail = [];

      const snap = findBestSnapCell(
        st.grid,
        snapX,
        snapY,
        st.parityOffset,
        hitCell,
        st.scrollOffsetY,
      );
      if (!snap) {
        st.gameOver = true;
        setIsGameOver(true);
        soundFX.playGameOver();
        return;
      }

      const outcome = resolveBubbleLanding(
        st.grid,
        snap.row,
        snap.col,
        proj.color,
        st.parityOffset,
        st.combo,
        st.scrollOffsetY,
      );

      st.combo = outcome.nextCombo;

      if (outcome.popped.length > 0) {
        st.score += outcome.pointsEarned;
        if (st.score > st.best) {
          st.best = st.score;
          st.isNewBest = true;
          saveStoredBestScore(st.best);
          onBestScoreChange?.(st.best);
        }

        soundFX.playPop(st.combo);
        outcome.popped.forEach((b) => spawnPopParticles(b.x, b.y, b.color));

        if (outcome.dropped.length > 0) {
          soundFX.playDrop(outcome.dropped.length);
          outcome.dropped.forEach((b) => {
            st.fallingBubbles.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 70,
              vy: -45 - Math.random() * 40,
              color: b.color,
              alpha: 1,
            });
          });
        }

        const anchor = outcome.popped[0];
        st.floatingTexts.push({
          x: anchor.x,
          y: anchor.y - 8,
          text:
            st.combo >= 2
              ? `+${outcome.pointsEarned} · ${st.combo}x`
              : `+${outcome.pointsEarned}`,
          life: 0.95,
          maxLife: 0.95,
        });
      } else {
        soundFX.playSnap();
      }

      // Refresh shooter colors if current/next no longer exists on board
      const diff = getDifficultyConfig(st.score);
      const boardColors = new Set();
      st.grid.forEach((row) => row.forEach((c) => c !== null && boardColors.add(c)));
      if (boardColors.size > 0) {
        if (!boardColors.has(st.currentColor)) {
          st.currentColor = pickShooterColor(st.grid, diff.activeColors, Math.random, st.pendingTopRow);
        }
        if (!boardColors.has(st.nextColor)) {
          st.nextColor = pickShooterColor(st.grid, diff.activeColors, Math.random, st.pendingTopRow);
        }
      }

      if (hasReachedDangerLine(st.grid, st.parityOffset, st.scrollOffsetY)) {
        st.gameOver = true;
        setIsGameOver(true);
        soundFX.playGameOver();
      }
      syncHudFromState();
    };

    const stepPhysics = (dt) => {
      const st = stateRef.current;
      if (!st) return;

      st.elapsed += dt;

      if (!shouldReduceMotion) {
        for (const s of st.stars) {
          s.y = (s.y + s.speed * dt) % GAME_HEIGHT;
        }
      }

      if (isPaused || st.gameOver) return;

      // Keyboard aiming
      const aimSpeed = 1.65;
      if (keysPressedRef.current.left) {
        st.aimAngle = Math.max(MIN_AIM_ANGLE, st.aimAngle - aimSpeed * dt);
      }
      if (keysPressedRef.current.right) {
        st.aimAngle = Math.min(MAX_AIM_ANGLE, st.aimAngle + aimSpeed * dt);
      }

      // Continuous score-scaled downward movement & incoming top rows
      const descent = advanceContinuousDescent(
        {
          grid: st.grid,
          parityOffset: st.parityOffset,
          scrollOffsetY: st.scrollOffsetY,
          pendingTopRow: st.pendingTopRow,
          score: st.score,
        },
        dt,
      );
      st.grid = descent.grid;
      st.parityOffset = descent.parityOffset;
      st.scrollOffsetY = descent.scrollOffsetY;
      st.pendingTopRow = descent.pendingTopRow;

      hudTimer += dt;
      if (hudTimer >= 0.35 || descent.rowsEntered > 0) {
        hudTimer = 0;
        syncHudFromState();
      }

      // Active projectile sub-stepped collision
      if (st.projectile) {
        const substeps = 3;
        const subDt = dt / substeps;
        const hitDist = BUBBLE_RADIUS * 1.88;
        const ceilingY = TOP_PAD + BUBBLE_RADIUS + st.scrollOffsetY;

        for (let step = 0; step < substeps; step++) {
          const proj = st.projectile;
          if (!proj) break;

          proj.x += proj.vx * subDt;
          proj.y += proj.vy * subDt;

          if (!shouldReduceMotion) {
            st.trail.push({ x: proj.x, y: proj.y, life: 0.22, maxLife: 0.22 });
          }

          if (proj.x <= WALL_LEFT + BUBBLE_RADIUS) {
            proj.x = WALL_LEFT + BUBBLE_RADIUS;
            proj.vx = Math.abs(proj.vx);
            soundFX.playBounce();
          } else if (proj.x >= WALL_RIGHT - BUBBLE_RADIUS) {
            proj.x = WALL_RIGHT - BUBBLE_RADIUS;
            proj.vx = -Math.abs(proj.vx);
            soundFX.playBounce();
          }

          if (proj.y <= ceilingY) {
            handleLanding(proj.x, ceilingY, null);
            break;
          }

          let collided = null;
          let closestDist = hitDist;
          for (let r = 0; r < st.grid.length; r++) {
            for (let c = 0; c < st.grid[r].length; c++) {
              if (st.grid[r][c] === null) continue;
              const center = getCellCenter(r, c, st.parityOffset, st.scrollOffsetY);
              const d = Math.hypot(proj.x - center.x, proj.y - center.y);
              if (d <= closestDist) {
                closestDist = d;
                collided = { row: r, col: c };
              }
            }
          }

          if (collided) {
            handleLanding(proj.x, proj.y, collided);
            break;
          }
        }
      }

      if (!st.gameOver && hasReachedDangerLine(st.grid, st.parityOffset, st.scrollOffsetY)) {
        st.gameOver = true;
        setIsGameOver(true);
        soundFX.playGameOver();
        syncHudFromState();
      }

      // Shooting trail decay
      for (let i = st.trail.length - 1; i >= 0; i--) {
        st.trail[i].life -= dt;
        if (st.trail[i].life <= 0) st.trail.splice(i, 1);
      }

      // Pop burst particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) st.particles.splice(i, 1);
      }

      // Disconnected falling bubbles
      for (let i = st.fallingBubbles.length - 1; i >= 0; i--) {
        const fb = st.fallingBubbles[i];
        fb.vy += 460 * dt;
        fb.x += fb.vx * dt;
        fb.y += fb.vy * dt;
        fb.alpha = Math.max(0, 1 - Math.max(0, fb.y - DANGER_Y) / 110);
        if (fb.y > GAME_HEIGHT + 30 || fb.alpha <= 0) {
          st.fallingBubbles.splice(i, 1);
        }
      }

      // Floating score text
      for (let i = st.floatingTexts.length - 1; i >= 0; i--) {
        const ft = st.floatingTexts[i];
        ft.y -= 28 * dt;
        ft.life -= dt;
        if (ft.life <= 0) st.floatingTexts.splice(i, 1);
      }
    };

    const renderScene = () => {
      const st = stateRef.current;
      if (!st) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // Deep space background gradient
      const bg = ctx.createRadialGradient(
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.35,
        20,
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.45,
        360,
      );
      bg.addColorStop(0, "#271b3d");
      bg.addColorStop(0.55, "#191624");
      bg.addColorStop(1, "#121117");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // Distant soft planet & ring
      ctx.save();
      const planetGrad = ctx.createRadialGradient(72, 148, 4, 80, 156, 26);
      planetGrad.addColorStop(0, "rgba(226, 206, 255, 0.35)");
      planetGrad.addColorStop(0.6, "rgba(116, 78, 202, 0.22)");
      planetGrad.addColorStop(1, "rgba(32, 24, 52, 0)");
      ctx.fillStyle = planetGrad;
      ctx.beginPath();
      ctx.arc(80, 156, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(80, 156);
      ctx.rotate(-0.35);
      ctx.strokeStyle = "rgba(199, 173, 255, 0.2)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Secondary moon
      const moonGrad = ctx.createRadialGradient(342, 286, 2, 346, 290, 15);
      moonGrad.addColorStop(0, "rgba(199, 173, 255, 0.28)");
      moonGrad.addColorStop(1, "rgba(32, 24, 52, 0)");
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(346, 290, 15, 0, Math.PI * 2);
      ctx.fill();

      // Moving twinkling stars
      for (const s of st.stars) {
        const twinkle = shouldReduceMotion
          ? 0.8
          : 0.5 + 0.5 * Math.sin(st.elapsed * 2.2 + s.phase);
        ctx.fillStyle = `rgba(235, 224, 255, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Playfield side walls & top rail
      ctx.strokeStyle = "rgba(180, 150, 255, 0.18)";
      ctx.lineWidth = 1;
      ctx.strokeRect(WALL_LEFT, TOP_PAD, WALL_RIGHT - WALL_LEFT, DANGER_Y - TOP_PAD);

      // Danger line
      const dangerPulse = shouldReduceMotion
        ? 0.45
        : 0.35 + 0.25 * Math.sin(st.elapsed * 4);
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = `rgba(251, 113, 133, ${dangerPulse.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(WALL_LEFT, DANGER_Y);
      ctx.lineTo(WALL_RIGHT, DANGER_Y);
      ctx.stroke();
      ctx.restore();

      // Aiming preview ray with wall bounce
      if (!st.projectile && !st.gameOver && !isPaused) {
        const { points, impact } = computeAimTrajectory(
          st.grid,
          st.aimAngle,
          st.parityOffset,
          2,
          st.scrollOffsetY,
        );
        const aimColor = BUBBLE_COLORS[st.currentColor] || BUBBLE_COLORS[0];

        ctx.save();
        ctx.setLineDash([4, 7]);
        ctx.strokeStyle = aimColor.glow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();

        if (impact) {
          ctx.strokeStyle = aimColor.mid;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(impact.x, impact.y, BUBBLE_RADIUS * 0.72, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Clipped playfield bubbles (incoming top row emerges smoothly from above TOP_PAD)
      ctx.save();
      ctx.beginPath();
      ctx.rect(WALL_LEFT, TOP_PAD, WALL_RIGHT - WALL_LEFT, LAUNCHER_Y - TOP_PAD);
      ctx.clip();

      if (st.pendingTopRow) {
        for (let c = 0; c < st.pendingTopRow.length; c++) {
          const color = st.pendingTopRow[c];
          if (color === null) continue;
          const { x, y } = getCellCenter(-1, c, st.parityOffset, st.scrollOffsetY);
          drawBubble(ctx, x, y, color);
        }
      }

      // Grid bubbles
      for (let r = 0; r < st.grid.length; r++) {
        for (let c = 0; c < st.grid[r].length; c++) {
          const color = st.grid[r][c];
          if (color === null) continue;
          const { x, y } = getCellCenter(r, c, st.parityOffset, st.scrollOffsetY);
          drawBubble(ctx, x, y, color);
        }
      }
      ctx.restore();

      // Disconnected falling bubbles
      for (const fb of st.fallingBubbles) {
        drawBubble(ctx, fb.x, fb.y, fb.color, BUBBLE_RADIUS, fb.alpha);
      }

      // Shooting trail
      if (st.projectile) {
        const trailPalette = BUBBLE_COLORS[st.projectile.color] || BUBBLE_COLORS[0];
        for (const t of st.trail) {
          const ratio = Math.max(0, t.life / t.maxLife);
          ctx.fillStyle = trailPalette.glow;
          ctx.globalAlpha = ratio * 0.5;
          ctx.beginPath();
          ctx.arc(t.x, t.y, BUBBLE_RADIUS * 0.55 * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawBubble(ctx, st.projectile.x, st.projectile.y, st.projectile.color);
      }

      // Pop particles
      for (const p of st.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating score popups
      for (const ft of st.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life / ft.maxLife);
        ctx.font = "700 13px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#f7f3ff";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Spaceship launcher
      drawSpaceshipLauncher(ctx, st.aimAngle, st.currentColor, Boolean(st.projectile));
    };

    const loop = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;

      stepPhysics(dt);
      renderScene();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isPaused, onBestScoreChange, shouldReduceMotion, syncHudFromState]);

  const nextPalette = BUBBLE_COLORS[hud.nextColor] || BUBBLE_COLORS[0];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop arcade-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="modal-dialog arcade-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="arcade-modal-title"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.28, ease: EASE_OUT_EXPO },
            }}
            exit={{
              opacity: 0,
              y: 10,
              scale: 0.97,
              transition: { duration: 0.18 },
            }}
          >
            {/* Header & Controls */}
            <div className="arcade-topbar">
              <div>
                <span className="tag">Endless Arcade</span>
                <h2 id="arcade-modal-title">Space Bubble Shooter</h2>
              </div>

              <div className="arcade-controls">
                <motion.button
                  type="button"
                  className="arcade-ctrl-btn"
                  onClick={() => !isGameOver && setIsPaused((p) => !p)}
                  disabled={isGameOver}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                >
                  {isPaused ? "Resume" : "Pause"}
                </motion.button>

                <motion.button
                  type="button"
                  className="arcade-ctrl-btn"
                  onClick={handleRestart}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                >
                  Restart
                </motion.button>

                <motion.button
                  type="button"
                  className={`arcade-ctrl-btn${isMuted ? " is-muted" : ""}`}
                  onClick={() => setIsMuted((m) => !m)}
                  aria-pressed={isMuted}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                >
                  {isMuted ? "Muted" : "Sound"}
                </motion.button>

                <motion.button
                  ref={closeBtnRef}
                  type="button"
                  className="close arcade-close-btn"
                  aria-label="Close Space Bubble Shooter"
                  onClick={onClose}
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                >
                  ×
                </motion.button>
              </div>
            </div>

            {/* Live HUD */}
            <div className="arcade-hud">
              <div className="arcade-stat">
                <span>Score</span>
                <strong>{hud.score}</strong>
              </div>
              <div className="arcade-stat">
                <span>Best</span>
                <strong>{hud.best}</strong>
              </div>
              <div className="arcade-stat">
                <span>Combo</span>
                <strong>{hud.combo > 0 ? `${hud.combo}x` : "—"}</strong>
              </div>
              <div className="arcade-stat">
                <span>Sector</span>
                <strong>{hud.tierLabel}</strong>
              </div>
              <div className="arcade-stat arcade-next-stat">
                <span>Next</span>
                <span
                  className="arcade-next-orb"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, ${nextPalette.core}, ${nextPalette.mid} 55%, ${nextPalette.edge})`,
                    boxShadow: `0 0 12px ${nextPalette.glow}`,
                  }}
                  title={nextPalette.name}
                  aria-label={`Next bubble: ${nextPalette.name}`}
                />
              </div>
            </div>

            {/* Game Canvas & Overlays */}
            <div className="arcade-canvas-wrap">
              <canvas
                ref={canvasRef}
                className="arcade-canvas"
                aria-label="Space Bubble Shooter playfield"
                onPointerDown={(e) => {
                  pointerAimingRef.current = true;
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  updateAimFromClientPoint(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse" || pointerAimingRef.current) {
                    updateAimFromClientPoint(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={(e) => {
                  if (!pointerAimingRef.current && e.pointerType !== "mouse") return;
                  updateAimFromClientPoint(e.clientX, e.clientY);
                  pointerAimingRef.current = false;
                  if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  fireBubble();
                }}
                onPointerCancel={() => {
                  pointerAimingRef.current = false;
                }}
              />

              {isPaused && !isGameOver && (
                <div className="arcade-overlay" role="status">
                  <h3>Mission Paused</h3>
                  <p>Take a breather or resume your flight.</p>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => setIsPaused(false)}
                  >
                    Resume Game
                  </button>
                </div>
              )}

              {isGameOver && (
                <div className="arcade-overlay" role="alert">
                  <span className="tag">
                    {hud.isNewBest ? "New Personal Best!" : "Danger Line Reached"}
                  </span>
                  <h3>Game Over</h3>
                  <p>
                    Final Score: <strong>{hud.score}</strong> · Best:{" "}
                    <strong>{hud.best}</strong>
                  </p>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={handleRestart}
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>

            {/* Mobile & Keyboard Friendly Quick Controls + Hint */}
            <div className="arcade-footer-bar">
              <div className="arcade-touch-pad">
                <button
                  type="button"
                  className="arcade-ctrl-btn"
                  aria-label="Aim left"
                  onPointerDown={() => {
                    if (!isPaused && !isGameOver) {
                      keysPressedRef.current.left = true;
                    }
                  }}
                  onPointerUp={() => {
                    keysPressedRef.current.left = false;
                  }}
                  onPointerCancel={() => {
                    keysPressedRef.current.left = false;
                  }}
                  onPointerLeave={() => {
                    keysPressedRef.current.left = false;
                  }}
                  onClick={(e) => {
                    if (e.detail === 0 && stateRef.current && !isPaused && !isGameOver) {
                      stateRef.current.aimAngle = Math.max(
                        MIN_AIM_ANGLE,
                        stateRef.current.aimAngle - 0.14,
                      );
                    }
                  }}
                >
                  ◀ Aim
                </button>
                <button
                  type="button"
                  className="btn primary arcade-fire-btn"
                  onClick={fireBubble}
                  disabled={isPaused || isGameOver}
                >
                  Shoot
                </button>
                <button
                  type="button"
                  className="arcade-ctrl-btn"
                  aria-label="Aim right"
                  onPointerDown={() => {
                    if (!isPaused && !isGameOver) {
                      keysPressedRef.current.right = true;
                    }
                  }}
                  onPointerUp={() => {
                    keysPressedRef.current.right = false;
                  }}
                  onPointerCancel={() => {
                    keysPressedRef.current.right = false;
                  }}
                  onPointerLeave={() => {
                    keysPressedRef.current.right = false;
                  }}
                  onClick={(e) => {
                    if (e.detail === 0 && stateRef.current && !isPaused && !isGameOver) {
                      stateRef.current.aimAngle = Math.min(
                        MAX_AIM_ANGLE,
                        stateRef.current.aimAngle + 0.14,
                      );
                    }
                  }}
                >
                  Aim ▶
                </button>
              </div>
              <span className="arcade-hint">
                Drift {hud.descentSpeed.toFixed(1)} px/s · Next row {hud.nextRowSeconds}s · Drag/Tap canvas or hold Aim
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
