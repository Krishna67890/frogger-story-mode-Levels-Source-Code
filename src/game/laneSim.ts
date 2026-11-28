import { VEHICLE_WIDTHS } from './constants';
import type { LevelRowDef, PlatformType, VehicleType } from './types';

export const LANE_SPAN = 520; // Wraps [-260, +260), well outside [-180, +180] visible world
export const TURTLE_SINK_PERIOD = 4.4;
export const TURTLE_SUBMERGE_COS = -0.62; // ~28% submerged
export const TURTLE_WARN_COS = -0.15;

export interface SimVehiclePose {
  index: number;
  x: number;
  dir: 1 | -1;
  speed: number;
  type: VehicleType;
  width: number;
}

export interface SimPlatformPose {
  index: number;
  x: number;
  dir: 1 | -1;
  speed: number;
  type: PlatformType;
  width: number;
  sinkCos: number;
  warning: boolean;
  submerged: boolean;
}

function wrapTrack(pos: number): number {
  const wrapped = ((pos % LANE_SPAN) + LANE_SPAN) % LANE_SPAN;
  return wrapped - LANE_SPAN / 2;
}

export function getRoadVehicleCount(row: Extract<LevelRowDef, { kind: 'road' }>): number {
  if (row.count && row.count >= 1) return row.count;
  const est = Math.round(LANE_SPAN / Math.max(85, row.spawnInterval * row.speed));
  return Math.max(1, Math.min(5, est));
}

export function getRiverPlatformCount(row: Extract<LevelRowDef, { kind: 'river' }>): number {
  if (row.count && row.count >= 1) return row.count;
  const est = Math.round(LANE_SPAN / Math.max(row.width + 32, row.spawnInterval * row.speed));
  return Math.max(2, Math.min(6, est));
}

export function getVehiclesAtTime(
  row: Extract<LevelRowDef, { kind: 'road' }>,
  rowIndex: number,
  t: number
): SimVehiclePose[] {
  const count = getRoadVehicleCount(row);
  const spacing = LANE_SPAN / count;
  const phase = row.phaseOffset ?? ((rowIndex * 97) % LANE_SPAN);
  const width = VEHICLE_WIDTHS[row.vehicleType];
  const out: SimVehiclePose[] = [];
  for (let k = 0; k < count; k++) {
    const x = wrapTrack(phase + k * spacing + row.dir * row.speed * t);
    out.push({
      index: k,
      x,
      dir: row.dir,
      speed: row.speed,
      type: row.vehicleType,
      width,
    });
  }
  return out;
}

export function getPlatformsAtTime(
  row: Extract<LevelRowDef, { kind: 'river' }>,
  rowIndex: number,
  t: number
): SimPlatformPose[] {
  const count = getRiverPlatformCount(row);
  const spacing = LANE_SPAN / count;
  const phase = row.phaseOffset ?? ((rowIndex * 113) % LANE_SPAN);
  const out: SimPlatformPose[] = [];
  for (let k = 0; k < count; k++) {
    const x = wrapTrack(phase + k * spacing + row.dir * row.speed * t);
    let sinkCos = 1;
    let submerged = false;
    let warning = false;
    if (row.platformType === 'turtle') {
      // Stagger turtle dive phases across groups so an entire lane never vanishes simultaneously
      const sinkTime = t + phase * 0.015 + k * 1.15;
      sinkCos = Math.cos((sinkTime * Math.PI * 2) / TURTLE_SINK_PERIOD);
      submerged = sinkCos < TURTLE_SUBMERGE_COS;
      warning = !submerged && sinkCos < TURTLE_WARN_COS;
    }
    out.push({
      index: k,
      x,
      dir: row.dir,
      speed: row.speed,
      type: row.platformType,
      width: row.width,
      sinkCos,
      warning,
      submerged,
    });
  }
  return out;
}

/**
 * Matches visible vehicle sprites closely so edge-clipping never causes unfair deaths.
 */
export function isPlayerHitByVehicle(
  playerX: number,
  playerY: number,
  vehX: number,
  vehY: number,
  vehType: VehicleType
): boolean {
  const halfW = VEHICLE_WIDTHS[vehType] * 0.42 + 4.5;
  const halfH = 8.5;
  return Math.abs(vehX - playerX) < halfW && Math.abs(vehY - playerY) < halfH;
}

export function findSupportingPlatform(
  playerX: number,
  platforms: SimPlatformPose[]
): SimPlatformPose | null {
  for (const p of platforms) {
    if (p.submerged) continue;
    if (Math.abs(p.x - playerX) <= p.width * 0.5 + 4.5) {
      return p;
    }
  }
  return null;
}
