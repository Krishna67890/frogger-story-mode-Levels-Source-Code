import {
  BASE_HOP_SPEED,
  CELL_SIZE,
  colToX,
  GRID_COLS,
  rowToY,
  VEHICLE_WIDTHS,
  WORLD_WIDTH,
  xToNearestCol,
} from './constants';
import {
  findSupportingPlatform,
  getPlatformsAtTime,
  getRiverPlatformCount,
  getRoadVehicleCount,
  getVehiclesAtTime,
  isPlayerHitByVehicle,
  LANE_SPAN,
} from './laneSim';
import type { LevelDef } from './types';

export interface LevelValidationResult {
  levelId: number;
  valid: boolean;
  errors: string[];
  fastestWinTime: number | null;
  checkpointWinTimes: number[];
  reachableCoins: number;
}

const STEP_DT = 0.14; // ~1 hop + tiny margin
const MAX_STEPS = 320; // ~44.8s horizon
const X_BUCKET_SIZE = 4;

function clampRiverX(x: number): number {
  return Math.max(-WORLD_WIDTH / 2 + 12, Math.min(WORLD_WIDTH / 2 - 12, x));
}

function encodeState(row: number, isRiver: boolean, x: number, step: number): number {
  const xb = isRiver
    ? Math.max(0, Math.min(90, Math.round((x + WORLD_WIDTH / 2) / X_BUCKET_SIZE)))
    : xToNearestCol(x);
  return ((step * 32 + row) * 96) + xb;
}

/**
 * Runs a time-dependent BFS across the exact deterministic vehicle/platform
 * trajectories from (startRow, startCol) at t = t0 to row 0 (goal).
 */
export function findWinningTimeBFS(
  level: LevelDef,
  fromRow: number,
  fromCol: number,
  t0 = 0
): { winTime: number | null; visitedCoins: Set<string> } {
  const totalRows = level.rows.length;
  const hopDuration = Math.min(STEP_DT, 1 / BASE_HOP_SPEED);
  const visited = new Set<number>();
  const visitedCoins = new Set<string>();

  interface Node {
    row: number;
    x: number;
    step: number;
  }

  // Precompute road vehicles & river platforms at each step and sub-step
  // Cache per (row, subTimeKey)
  const vehCache = new Map<string, ReturnType<typeof getVehiclesAtTime>>();
  const platCache = new Map<string, ReturnType<typeof getPlatformsAtTime>>();

  const getVeh = (r: number, t: number) => {
    const key = `${r}:${Math.round(t * 1000)}`;
    let hit = vehCache.get(key);
    if (!hit) {
      const rowDef = level.rows[r];
      hit = rowDef.kind === 'road' ? getVehiclesAtTime(rowDef, r, t) : [];
      vehCache.set(key, hit);
    }
    return hit;
  };

  const getPlat = (r: number, t: number) => {
    const key = `${r}:${Math.round(t * 1000)}`;
    let hit = platCache.get(key);
    if (!hit) {
      const rowDef = level.rows[r];
      hit = rowDef.kind === 'river' ? getPlatformsAtTime(rowDef, r, t) : [];
      platCache.set(key, hit);
    }
    return hit;
  };

  const isRoadSafeAt = (r: number, px: number, py: number, t: number): boolean => {
    if (r < 0 || r >= totalRows) return true;
    const rowDef = level.rows[r];
    if (rowDef.kind !== 'road') return true;
    const ry = rowToY(r, totalRows);
    const vehs = getVeh(r, t);
    for (const v of vehs) {
      if (isPlayerHitByVehicle(px, py, v.x, ry, v.type)) {
        return false;
      }
    }
    return true;
  };

  const startX = colToX(fromCol);
  const queue: Node[] = [{ row: fromRow, x: startX, step: 0 }];
  visited.add(encodeState(fromRow, level.rows[fromRow].kind === 'river', startX, 0));

  let head = 0;
  let winTime: number | null = null;

  const actions: Array<[number, number]> = [
    [0, -1],
    [-1, 0],
    [1, 0],
    [0, 0],
    [0, 1],
  ];

  while (head < queue.length) {
    const cur = queue[head++];
    const t = t0 + cur.step * STEP_DT;

    // Track coins reachable along valid states
    const curCol = xToNearestCol(cur.x);
    for (const coin of level.coins) {
      if (coin.rowIndex === cur.row && Math.abs(colToX(coin.col) - cur.x) <= 14) {
        visitedCoins.add(coin.id);
      } else if (coin.rowIndex === cur.row && coin.col === curCol) {
        visitedCoins.add(coin.id);
      }
    }

    if (cur.row === 0) {
      const elapsed = cur.step * STEP_DT;
      if (winTime === null || elapsed < winTime) {
        winTime = Number(elapsed.toFixed(2));
      }
      // Continue slightly only if collecting coin data? Once winning time is found and we want full coin scan we could continue,
      // but breaking early after finding win is fast; let's return immediately on first win!
      return { winTime, visitedCoins };
    }

    if (cur.step >= MAX_STEPS) continue;

    const curRowDef = level.rows[cur.row];
    const nextStep = cur.step + 1;
    const tEnd = t0 + nextStep * STEP_DT;

    for (const [dx, dy] of actions) {
      if (dx === 0 && dy === 0) {
        // WAIT in place
        let nextX = cur.x;
        if (curRowDef.kind === 'river') {
          const platsStart = getPlat(cur.row, t);
          const support = findSupportingPlatform(cur.x, platsStart);
          if (!support) continue;
          nextX = cur.x + support.dir * support.speed * STEP_DT;
          if (nextX < -WORLD_WIDTH / 2 + 8 || nextX > WORLD_WIDTH / 2 - 8) continue;
          const platsEnd = getPlat(cur.row, tEnd);
          if (!findSupportingPlatform(nextX, platsEnd)) continue;
        } else if (curRowDef.kind === 'road') {
          const py = rowToY(cur.row, totalRows);
          if (
            !isRoadSafeAt(cur.row, cur.x, py, t + STEP_DT * 0.33) ||
            !isRoadSafeAt(cur.row, cur.x, py, t + STEP_DT * 0.67) ||
            !isRoadSafeAt(cur.row, cur.x, py, tEnd)
          ) {
            continue;
          }
        }
        const code = encodeState(cur.row, curRowDef.kind === 'river', nextX, nextStep);
        if (!visited.has(code)) {
          visited.add(code);
          queue.push({ row: cur.row, x: nextX, step: nextStep });
        }
      } else {
        // HOP to neighbor
        const nextRow = cur.row + dy;
        if (nextRow < 0 || nextRow >= totalRows) continue;

        const nextCol = Math.max(0, Math.min(GRID_COLS - 1, curCol + dx));
        const targetRowDef = level.rows[nextRow];

        if (dy === 0 && targetRowDef.kind !== 'river' && nextCol === curCol) continue;

        if (targetRowDef.kind === 'goal' && !targetRowDef.goalCols.includes(nextCol)) {
          continue;
        }
        if (
          targetRowDef.kind === 'safe' &&
          targetRowDef.obstacles?.some((o) => o.col === nextCol)
        ) {
          continue;
        }

        const targetX =
          targetRowDef.kind === 'river'
            ? dy === 0
              ? clampRiverX(cur.x + dx * CELL_SIZE)
              : clampRiverX(cur.x)
            : colToX(nextCol);

        if (Math.hypot(targetX - cur.x, dy * CELL_SIZE) < 2) continue;

        const startY = rowToY(cur.row, totalRows);
        const endY = rowToY(nextRow, totalRows);

        // Sub-sample road safety along hop arc
        let hit = false;
        for (const u of [0.25, 0.5, 0.75, 1.0]) {
          const sx = cur.x + (targetX - cur.x) * u;
          const sy = startY + (endY - startY) * u;
          const st = t + hopDuration * u;
          if (!isRoadSafeAt(cur.row, sx, sy, st) || !isRoadSafeAt(nextRow, sx, sy, st)) {
            hit = true;
            break;
          }
        }
        if (hit) continue;

        // If landing on a river row, check platform at landing time AND at end of step
        if (targetRowDef.kind === 'river') {
          const tLand = t + hopDuration;
          const pLand = findSupportingPlatform(targetX, getPlat(nextRow, tLand));
          if (!pLand) continue;
          const remainDt = Math.max(0, STEP_DT - hopDuration);
          const endX = targetX + pLand.dir * pLand.speed * remainDt;
          if (endX < -WORLD_WIDTH / 2 + 8 || endX > WORLD_WIDTH / 2 - 8) continue;
          if (!findSupportingPlatform(endX, getPlat(nextRow, tEnd))) continue;

          const code = encodeState(nextRow, true, endX, nextStep);
          if (!visited.has(code)) {
            visited.add(code);
            queue.push({ row: nextRow, x: endX, step: nextStep });
          }
        } else {
          // Safe/Road/Goal/Start end-of-step road check
          if (
            targetRowDef.kind === 'road' &&
            !isRoadSafeAt(nextRow, targetX, endY, tEnd)
          ) {
            continue;
          }
          const code = encodeState(nextRow, false, targetX, nextStep);
          if (!visited.has(code)) {
            visited.add(code);
            queue.push({ row: nextRow, x: targetX, step: nextStep });
          }
        }
      }
    }
  }

  return { winTime: null, visitedCoins };
}

export function validateLevel(level: LevelDef): LevelValidationResult {
  const errors: string[] = [];
  const totalRows = level.rows.length;

  if (totalRows < 5) {
    errors.push(`Too few rows (${totalRows})`);
  }
  if (level.cols !== GRID_COLS) {
    errors.push(`Expected ${GRID_COLS} cols, got ${level.cols}`);
  }
  if (level.startCol < 0 || level.startCol >= GRID_COLS) {
    errors.push(`startCol out of bounds: ${level.startCol}`);
  }

  const goalRow = level.rows[0];
  if (!goalRow || goalRow.kind !== 'goal' || goalRow.goalCols.length === 0) {
    errors.push('Row 0 must be goal with at least 1 goalCol');
  }

  const lastRow = level.rows[totalRows - 1];
  if (!lastRow || lastRow.kind !== 'start') {
    errors.push('Last row must be start');
  }

  // Row 1 below goal: ensure every goalCol is open AND not walled off on both sides
  if (goalRow?.kind === 'goal' && level.rows[1]?.kind === 'safe') {
    const obsCols = new Set((level.rows[1].obstacles ?? []).map((o) => o.col));
    for (const gc of goalRow.goalCols) {
      if (obsCols.has(gc)) {
        errors.push(`Row 1 obstacle directly blocks goalCol ${gc}`);
      }
      if (obsCols.has(gc - 1) && obsCols.has(gc + 1)) {
        errors.push(`Row 1 obstacles trap goalCol ${gc} from both flanks`);
      }
    }
  }

  // Check each row's fairness invariants
  for (let r = 0; r < totalRows; r++) {
    const row = level.rows[r];
    if (row.kind === 'safe') {
      const obs = row.obstacles ?? [];
      const openCount = GRID_COLS - obs.length;
      if (openCount < 7) {
        errors.push(`Row ${r} has only ${openCount} open columns`);
      }
      if (row.checkpoint && obs.some((o) => o.col === 7)) {
        errors.push(`Row ${r} checkpoint flag col 7 is blocked by an obstacle`);
      }
    } else if (row.kind === 'road') {
      const count = getRoadVehicleCount(row);
      const spacing = LANE_SPAN / count;
      const gap = spacing - VEHICLE_WIDTHS[row.vehicleType];
      if (gap < 60) {
        errors.push(`Row ${r} road gap too tight (${gap.toFixed(1)}px)`);
      }
    } else if (row.kind === 'river') {
      if (row.width < 46) {
        errors.push(`Row ${r} river platform too narrow (${row.width}px)`);
      }
      const count = getRiverPlatformCount(row);
      const spacing = LANE_SPAN / count;
      const gap = spacing - row.width;
      if (gap > 118) {
        errors.push(`Row ${r} river gap too wide (${gap.toFixed(1)}px)`);
      }
    }
  }

  // Check coins
  if (level.coins.length < 3) {
    errors.push(`Only ${level.coins.length} coins (< 3)`);
  }
  const seenCoinPos = new Set<string>();
  const seenCoinIds = new Set<string>();
  for (const c of level.coins) {
    if (seenCoinIds.has(c.id)) errors.push(`Duplicate coin id ${c.id}`);
    seenCoinIds.add(c.id);
    if (c.rowIndex <= 0 || c.rowIndex >= totalRows - 1) {
      errors.push(`Coin ${c.id} on start or goal row (${c.rowIndex})`);
    }
    if (c.col < 0 || c.col >= GRID_COLS) {
      errors.push(`Coin ${c.id} col out of bounds (${c.col})`);
    }
    const posKey = `${c.rowIndex}:${c.col}`;
    if (seenCoinPos.has(posKey)) errors.push(`Overlapping coins at ${posKey}`);
    seenCoinPos.add(posKey);
    const rowDef = level.rows[c.rowIndex];
    if (rowDef?.kind === 'safe' && rowDef.obstacles?.some((o) => o.col === c.col)) {
      errors.push(`Coin ${c.id} placed inside obstacle at ${posKey}`);
    }
  }

  // Time-dependent BFS from Start
  const startRes = findWinningTimeBFS(level, totalRows - 1, level.startCol, 0);
  if (startRes.winTime === null) {
    errors.push('Time-dependent BFS found NO winning path from start');
  }

  // Time-dependent BFS from every checkpoint (using center col 7 or nearest open col)
  const checkpointWinTimes: number[] = [];
  for (let r = 1; r < totalRows - 1; r++) {
    const row = level.rows[r];
    if (row.kind === 'safe' && row.checkpoint) {
      const cpRes = findWinningTimeBFS(level, r, 7, 1.5);
      if (cpRes.winTime === null) {
        errors.push(`No winning path from checkpoint row ${r}`);
      } else {
        checkpointWinTimes.push(cpRes.winTime);
      }
    }
  }

  return {
    levelId: level.id,
    valid: errors.length === 0,
    errors,
    fastestWinTime: startRes.winTime,
    checkpointWinTimes,
    reachableCoins: startRes.visitedCoins.size,
  };
}

export function validateAllLevels(levels: LevelDef[]): {
  allValid: boolean;
  uniqueCount: number;
  results: LevelValidationResult[];
} {
  const sigs = new Set<string>();
  const results = levels.map((lvl) => {
    sigs.add(
      JSON.stringify({
        startCol: lvl.startCol,
        rows: lvl.rows,
      })
    );
    return validateLevel(lvl);
  });

  const allValid =
    levels.length === 50 &&
    sigs.size === 50 &&
    results.every((r) => r.valid);

  return {
    allValid,
    uniqueCount: sigs.size,
    results,
  };
}
