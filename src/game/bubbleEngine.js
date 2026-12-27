/**
 * Pure game engine for Space Bubble Shooter.
 * Handles staggered hex-grid math, wall bouncing, raycast aim preview,
 * BFS color matching, floating-cluster drops, and endless difficulty scaling.
 */
export const GAME_WIDTH = 420;
export const GAME_HEIGHT = 560;
export const WALL_LEFT = 12;
export const WALL_RIGHT = 408;
export const TOP_PAD = 28;
export const BUBBLE_RADIUS = 17;
export const COL_STEP = 36;
export const ROW_STEP = 31;
export const COLS_EVEN = 11;
export const COLS_ODD = 10;
export const DANGER_Y = 444;
export const LAUNCHER_X = GAME_WIDTH / 2;
export const LAUNCHER_Y = 514;
export const SHOT_SPEED = 740;
export const MIN_AIM_ANGLE = -Math.PI + 0.22; // ~-167 deg
export const MAX_AIM_ANGLE = -0.22; // ~-13 deg
export const BEST_SCORE_STORAGE_KEY = "jatin_space_bubble_best_score";

export function readStoredBestScore() {
  if (typeof window === "undefined") return 0;
  try {
    const raw = Number(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY) || "0");
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

export function saveStoredBestScore(score) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const BUBBLE_COLORS = [
  {
    id: "violet",
    name: "Nebula Violet",
    core: "#f2e8ff",
    mid: "#b496ff",
    edge: "#5930ac",
    glow: "rgba(180, 150, 255, 0.55)",
  },
  {
    id: "cyan",
    name: "Pulsar Cyan",
    core: "#e6fcff",
    mid: "#5eead4",
    edge: "#0f766e",
    glow: "rgba(94, 234, 212, 0.5)",
  },
  {
    id: "rose",
    name: "Nova Rose",
    core: "#ffe8f2",
    mid: "#fb7185",
    edge: "#9f1239",
    glow: "rgba(251, 113, 133, 0.5)",
  },
  {
    id: "amber",
    name: "Solar Gold",
    core: "#fff8db",
    mid: "#fbbf24",
    edge: "#b45309",
    glow: "rgba(251, 191, 36, 0.48)",
  },
  {
    id: "emerald",
    name: "Aurora Mint",
    core: "#e6ffef",
    mid: "#4ade80",
    edge: "#15803d",
    glow: "rgba(74, 222, 128, 0.48)",
  },
  {
    id: "indigo",
    name: "Astral Blue",
    core: "#e8eeff",
    mid: "#818cf8",
    edge: "#3730a3",
    glow: "rgba(129, 140, 248, 0.52)",
  },
];

export function isRowOdd(row, parityOffset = 0) {
  return ((row + parityOffset) & 1) === 1;
}

export function getColsForRow(row, parityOffset = 0) {
  return isRowOdd(row, parityOffset) ? COLS_ODD : COLS_EVEN;
}

export function getCellCenter(row, col, parityOffset = 0, scrollOffsetY = 0) {
  const odd = isRowOdd(row, parityOffset);
  return {
    x: WALL_LEFT + COL_STEP / 2 + (odd ? COL_STEP / 2 : 0) + col * COL_STEP,
    y: TOP_PAD + BUBBLE_RADIUS + row * ROW_STEP + scrollOffsetY,
  };
}

export function getNeighbors(row, col, parityOffset = 0, totalRows = 20) {
  const odd = isRowOdd(row, parityOffset);
  const deltas = odd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const result = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr < 0 || nr >= totalRows) continue;
    const maxCols = getColsForRow(nr, parityOffset);
    if (nc >= 0 && nc < maxCols) {
      result.push([nr, nc]);
    }
  }
  return result;
}

/** Computes endless difficulty parameters from the current score. */
export function getDifficultyConfig(score) {
  if (score >= 1600) {
    return { tier: 5, label: "Warp", activeColors: 6, shotsPerPush: 4, pushSeconds: 13 };
  }
  if (score >= 1000) {
    return { tier: 4, label: "Supernova", activeColors: 6, shotsPerPush: 5, pushSeconds: 15 };
  }
  if (score >= 550) {
    return { tier: 3, label: "Meteor", activeColors: 5, shotsPerPush: 5, pushSeconds: 17 };
  }
  if (score >= 220) {
    return { tier: 2, label: "Orbital", activeColors: 5, shotsPerPush: 6, pushSeconds: 20 };
  }
  return { tier: 1, label: "Cruiser", activeColors: 4, shotsPerPush: 7, pushSeconds: 24 };
}

export function getDescentSpeed(score = 0) {
  const safeScore = Math.max(0, Number.isFinite(score) ? score : 0);
  return Number((2.6 + Math.min(9.4, safeScore * 0.0042)).toFixed(2));
}

export function createIncomingRow(parityOffset, activeColors, rng = Math.random) {
  const cols = getColsForRow(0, parityOffset);
  return Array.from({ length: cols }, () => Math.floor(rng() * activeColors));
}

export function createEmptyGrid(rows = 15, parityOffset = 0) {
  return Array.from({ length: rows }, (_, r) =>
    Array(getColsForRow(r, parityOffset)).fill(null),
  );
}

export function createInitialGrid(initialRows = 5, activeColors = 4, rng = Math.random) {
  const parityOffset = 0;
  const grid = createEmptyGrid(16, parityOffset);

  for (let r = 0; r < initialRows; r++) {
    const cols = getColsForRow(r, parityOffset);
    for (let c = 0; c < cols; c++) {
      // Gentle clustering bias makes opening shots rewarding
      const leftColor = c > 0 ? grid[r][c - 1] : null;
      const useLeft = leftColor !== null && rng() < 0.34;
      grid[r][c] = useLeft ? leftColor : Math.floor(rng() * activeColors);
    }
  }

  return { grid, parityOffset };
}

export function getActiveBoardColors(grid, fallbackCount = 4) {
  const present = new Set();
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) present.add(cell);
    }
  }
  if (present.size === 0) {
    return Array.from({ length: fallbackCount }, (_, i) => i);
  }
  return Array.from(present);
}

export function pickShooterColor(grid, activeColors, rng = Math.random, pendingTopRow = null) {
  let pool = getActiveBoardColors(grid, activeColors);
  if (
    pendingTopRow &&
    grid.every((row) => row.every((cell) => cell === null))
  ) {
    const incoming = Array.from(new Set(pendingTopRow.filter((c) => c !== null)));
    if (incoming.length > 0) pool = incoming;
  }
  return pool[Math.floor(rng() * pool.length)];
}

/** Finds all connected same-color cells starting from (startRow, startCol). */
export function findMatchingCluster(grid, startRow, startCol, parityOffset = 0) {
  const targetColor = grid[startRow]?.[startCol];
  if (targetColor === null || targetColor === undefined) return [];

  const visited = new Set([`${startRow},${startCol}`]);
  const queue = [[startRow, startCol]];
  const cluster = [];

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    cluster.push([r, c]);

    for (const [nr, nc] of getNeighbors(r, c, parityOffset, grid.length)) {
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      if (grid[nr]?.[nc] === targetColor) {
        visited.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  return cluster;
}

/** Finds all occupied cells that are no longer anchored to the top ceiling (row 0). */
export function findDisconnectedClusters(grid, parityOffset = 0) {
  const anchored = new Set();
  const queue = [];

  const topCols = grid[0]?.length || 0;
  for (let c = 0; c < topCols; c++) {
    if (grid[0][c] !== null) {
      anchored.add(`0,${c}`);
      queue.push([0, c]);
    }
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    for (const [nr, nc] of getNeighbors(r, c, parityOffset, grid.length)) {
      const key = `${nr},${nc}`;
      if (anchored.has(key)) continue;
      if (grid[nr]?.[nc] !== null && grid[nr]?.[nc] !== undefined) {
        anchored.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  const disconnected = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
        disconnected.push([r, c]);
      }
    }
  }
  return disconnected;
}

/** Snaps a projectile position (x, y) to the closest valid empty grid cell. */
export function findBestSnapCell(
  grid,
  x,
  y,
  parityOffset = 0,
  hitCell = null,
  scrollOffsetY = 0,
) {
  const candidates = [];

  if (hitCell) {
    for (const [nr, nc] of getNeighbors(hitCell.row, hitCell.col, parityOffset, grid.length)) {
      if (grid[nr]?.[nc] === null) {
        candidates.push([nr, nc]);
      }
    }
  } else if (grid[0]) {
    // Ceiling collision: prefer open cells along the top ceiling row first
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[0][c] === null) {
        candidates.push([0, c]);
      }
    }
  }

  // Fallback: any empty cell anchored to row 0 or adjacent to an occupied cell
  if (candidates.length === 0) {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] !== null) continue;
        const isAnchored =
          r === 0 ||
          getNeighbors(r, c, parityOffset, grid.length).some(
            ([nr, nc]) => grid[nr]?.[nc] !== null,
          );
        if (isAnchored) {
          candidates.push([r, c]);
        }
      }
    }
  }

  if (candidates.length === 0) {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === null) {
          candidates.push([r, c]);
        }
      }
    }
  }

  let best = null;
  let bestDist = Infinity;

  for (const [r, c] of candidates) {
    const center = getCellCenter(r, c, parityOffset, scrollOffsetY);
    const dist = Math.hypot(x - center.x, y - center.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = { row: r, col: c };
    }
  }

  return best;
}

/** Resolves a snapped shot: pops >=3 same-color bubbles, drops floating ones, computes score. */
export function resolveBubbleLanding(
  grid,
  row,
  col,
  color,
  parityOffset = 0,
  currentCombo = 0,
  scrollOffsetY = 0,
) {
  grid[row][col] = color;

  const matched = findMatchingCluster(grid, row, col, parityOffset);
  if (matched.length < 3) {
    return {
      popped: [],
      dropped: [],
      pointsEarned: 0,
      nextCombo: 0,
    };
  }

  const popped = matched.map(([r, c]) => {
    const center = getCellCenter(r, c, parityOffset, scrollOffsetY);
    const bubbleColor = grid[r][c];
    grid[r][c] = null;
    return { row: r, col: c, color: bubbleColor, x: center.x, y: center.y };
  });

  const floating = findDisconnectedClusters(grid, parityOffset);
  const dropped = floating.map(([r, c]) => {
    const center = getCellCenter(r, c, parityOffset, scrollOffsetY);
    const bubbleColor = grid[r][c];
    grid[r][c] = null;
    return { row: r, col: c, color: bubbleColor, x: center.x, y: center.y };
  });

  const nextCombo = currentCombo + 1;
  const comboMultiplier = 1 + (nextCombo - 1) * 0.5;
  const popPoints = Math.round(popped.length * 10 * comboMultiplier);
  const dropPoints = Math.round(dropped.length * 25 * comboMultiplier);

  return {
    popped,
    dropped,
    pointsEarned: popPoints + dropPoints,
    nextCombo,
  };
}

/** Pushes a new staggered row onto the top of the board without shifting existing X coords. */
export function pushIncomingRow(
  grid,
  parityOffset,
  activeColors,
  rng = Math.random,
  prebuiltRow = null,
) {
  const nextParityOffset = (parityOffset + 1) & 1;
  const newTopRow = prebuiltRow || createIncomingRow(nextParityOffset, activeColors, rng);

  const nextGrid = [newTopRow, ...grid.slice(0, grid.length - 1)];
  return {
    grid: nextGrid,
    parityOffset: nextParityOffset,
  };
}

/** Advances continuous downward bubble drift and smoothly enters pending top rows. */
export function advanceContinuousDescent(
  { grid, parityOffset = 0, scrollOffsetY = 0, pendingTopRow = null, score = 0 },
  dt,
  rng = Math.random,
) {
  const diff = getDifficultyConfig(score);
  const speed = getDescentSpeed(score);
  let nextGrid = grid;
  let nextParity = parityOffset;
  let nextScrollY = scrollOffsetY + speed * Math.max(0, dt);
  let nextPending =
    pendingTopRow || createIncomingRow((nextParity + 1) & 1, diff.activeColors, rng);
  let rowsEntered = 0;

  while (nextScrollY >= ROW_STEP) {
    nextScrollY -= ROW_STEP;
    const pushed = pushIncomingRow(
      nextGrid,
      nextParity,
      diff.activeColors,
      rng,
      nextPending,
    );
    nextGrid = pushed.grid;
    nextParity = pushed.parityOffset;
    nextPending = createIncomingRow((nextParity + 1) & 1, diff.activeColors, rng);
    rowsEntered += 1;
  }

  return {
    grid: nextGrid,
    parityOffset: nextParity,
    scrollOffsetY: nextScrollY,
    pendingTopRow: nextPending,
    rowsEntered,
    speed,
  };
}

export function hasReachedDangerLine(grid, parityOffset = 0, scrollOffsetY = 0) {
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null) {
        const { y } = getCellCenter(r, c, parityOffset, scrollOffsetY);
        if (y + BUBBLE_RADIUS >= DANGER_Y) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Checks if the board currently has no bubbles on screen. */
export function isBoardEmpty(grid) {
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) return false;
    }
  }
  return true;
}

/** Computes a predicted aiming trajectory with wall bounces up to the first collision. */
export function computeAimTrajectory(
  grid,
  aimAngle,
  parityOffset = 0,
  maxBounces = 2,
  scrollOffsetY = 0,
) {
  const step = 6;
  let x = LAUNCHER_X;
  let y = LAUNCHER_Y;
  let dx = Math.cos(aimAngle) * step;
  let dy = Math.sin(aimAngle) * step;
  let bounces = 0;

  const points = [{ x, y }];
  const hitThresholdSq = (BUBBLE_RADIUS * 1.88) ** 2;
  const ceilingY = TOP_PAD + BUBBLE_RADIUS + scrollOffsetY;

  for (let i = 0; i < 180; i++) {
    x += dx;
    y += dy;

    if (x <= WALL_LEFT + BUBBLE_RADIUS) {
      x = WALL_LEFT + BUBBLE_RADIUS;
      dx = Math.abs(dx);
      points.push({ x, y });
      bounces++;
      if (bounces > maxBounces) break;
    } else if (x >= WALL_RIGHT - BUBBLE_RADIUS) {
      x = WALL_RIGHT - BUBBLE_RADIUS;
      dx = -Math.abs(dx);
      points.push({ x, y });
      bounces++;
      if (bounces > maxBounces) break;
    }

    if (y <= ceilingY) {
      points.push({ x, y: ceilingY });
      return { points, impact: { x, y: ceilingY } };
    }

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === null) continue;
        const center = getCellCenter(r, c, parityOffset, scrollOffsetY);
        const distSq = (x - center.x) ** 2 + (y - center.y) ** 2;
        if (distSq <= hitThresholdSq) {
          points.push({ x, y });
          return { points, impact: { x, y } };
        }
      }
    }
  }

  points.push({ x, y });
  return { points, impact: null };
}
