import type { BindableAction, Difficulty, VehicleType } from './types';

export const TOTAL_LEVELS = 50;
export const CELL_SIZE = 24;
export const GRID_COLS = 15;
export const WORLD_WIDTH = GRID_COLS * CELL_SIZE; // 360px
export const BASE_HOP_SPEED = 11.5; // tiles per second
export const ROW_HEIGHT_PAD = 18;

export const DIFFICULTY_EASY: Difficulty = 0;
export const DIFFICULTY_NORMAL: Difficulty = 1;
export const DIFFICULTY_HARD: Difficulty = 2;
export const DIFFICULTY_EXPERT: Difficulty = 3;

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  0: 'EASY',
  1: 'NORMAL',
  2: 'HARD',
  3: 'EXPERT',
};

export const TIER_NAMES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '1–10: Easy Tutorials',
  2: '11–20: River & Road',
  3: '21–30: Medium Tactics',
  4: '31–40: Hard Gauntlet',
  5: '41–50: Expert Finale',
};

export const VEHICLE_WIDTHS: Record<VehicleType, number> = {
  car: 26,
  racer: 28,
  truck: 48,
  bus: 58,
};

export function xpNeededForLevel(xpLevel: number): number {
  return 50 + 25 * Math.max(xpLevel - 1, 0);
}

export function difficultyForLevel(level: number): Difficulty {
  if (level >= 41) return 3;
  if (level >= 26) return 2;
  if (level >= 11) return 1;
  return 0;
}

export function colToX(col: number): number {
  return (col - Math.floor(GRID_COLS / 2)) * CELL_SIZE;
}

export function xToNearestCol(x: number): number {
  return Math.max(0, Math.min(GRID_COLS - 1, Math.round(x / CELL_SIZE + Math.floor(GRID_COLS / 2))));
}

export function rowToY(rowIndex: number, totalRows: number): number {
  return (rowIndex - totalRows / 2 + 0.5) * CELL_SIZE;
}

export const DEFAULT_CONTROLS: Record<BindableAction, string[]> = {
  ui_left: ['ArrowLeft', 'KeyA'],
  ui_right: ['ArrowRight', 'KeyD'],
  ui_up: ['ArrowUp', 'KeyW'],
  ui_down: ['ArrowDown', 'KeyS'],
  ui_accept: ['Space', 'Enter'],
  ui_cancel: ['Escape'],
};

export function formatKeyCode(code: string): string {
  if (!code) return 'UNBOUND';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  switch (code) {
    case 'ArrowLeft': return 'ARROW LEFT';
    case 'ArrowRight': return 'ARROW RIGHT';
    case 'ArrowUp': return 'ARROW UP';
    case 'ArrowDown': return 'ARROW DOWN';
    case 'Space': return 'SPACE';
    case 'Enter': return 'ENTER';
    case 'Escape': return 'ESCAPE';
    default: return code.toUpperCase();
  }
}
