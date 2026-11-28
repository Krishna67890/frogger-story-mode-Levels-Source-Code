import { CELL_SIZE, colToX, GRID_COLS, rowToY, WORLD_WIDTH } from './constants';
import type {
  EnemyAIState,
  EnemyType,
  LevelDef,
  LevelEnemyDef,
  LevelPowerUpDef,
  PowerUpType,
} from './types';

export interface EnemyArchetype {
  type: EnemyType;
  label: string;
  hp: number;
  speed: number;
  damage: number;
  detectRange: number;
  attackRange: number;
  attackCooldown: number;
  projectileSpeed: number;
  coinReward: number;
  scoreReward: number;
  radius: number;
  canDodge: boolean;
  canShield: boolean;
  canChase: boolean;
  canShoot: boolean;
  canSummon: boolean;
}

export const ENEMY_ARCHETYPES: Record<EnemyType, EnemyArchetype> = {
  slime: {
    type: 'slime',
    label: 'Bog Slime',
    hp: 2,
    speed: 26,
    damage: 1,
    detectRange: 95,
    attackRange: 0,
    attackCooldown: 2.2,
    projectileSpeed: 0,
    coinReward: 1,
    scoreReward: 50,
    radius: 9,
    canDodge: false,
    canShield: false,
    canChase: false,
    canShoot: false,
    canSummon: false,
  },
  beetle: {
    type: 'beetle',
    label: 'Road Beetle',
    hp: 2,
    speed: 44,
    damage: 1,
    detectRange: 120,
    attackRange: 0,
    attackCooldown: 1.8,
    projectileSpeed: 0,
    coinReward: 1,
    scoreReward: 75,
    radius: 9,
    canDodge: false,
    canShield: false,
    canChase: false,
    canShoot: false,
    canSummon: false,
  },
  spitter: {
    type: 'spitter',
    label: 'Spit Toad',
    hp: 2,
    speed: 20,
    damage: 1,
    detectRange: 165,
    attackRange: 155,
    attackCooldown: 2.4,
    projectileSpeed: 88,
    coinReward: 2,
    scoreReward: 90,
    radius: 9,
    canDodge: false,
    canShield: false,
    canChase: false,
    canShoot: true,
    canSummon: false,
  },
  hunter: {
    type: 'hunter',
    label: 'Stalker',
    hp: 3,
    speed: 58,
    damage: 1,
    detectRange: 145,
    attackRange: 30,
    attackCooldown: 1.6,
    projectileSpeed: 0,
    coinReward: 2,
    scoreReward: 120,
    radius: 9,
    canDodge: false,
    canShield: false,
    canChase: true,
    canShoot: false,
    canSummon: false,
  },
  sniper: {
    type: 'sniper',
    label: 'Pond Sniper',
    hp: 3,
    speed: 28,
    damage: 1,
    detectRange: 210,
    attackRange: 195,
    attackCooldown: 2.0,
    projectileSpeed: 128,
    coinReward: 2,
    scoreReward: 135,
    radius: 9,
    canDodge: false,
    canShield: false,
    canChase: false,
    canShoot: true,
    canSummon: false,
  },
  guard: {
    type: 'guard',
    label: 'Iron Guard',
    hp: 4,
    speed: 36,
    damage: 1,
    detectRange: 130,
    attackRange: 110,
    attackCooldown: 2.1,
    projectileSpeed: 96,
    coinReward: 3,
    scoreReward: 150,
    radius: 10,
    canDodge: false,
    canShield: true,
    canChase: false,
    canShoot: true,
    canSummon: false,
  },
  dasher: {
    type: 'dasher',
    label: 'Shadow Hopper',
    hp: 3,
    speed: 72,
    damage: 1,
    detectRange: 160,
    attackRange: 140,
    attackCooldown: 1.7,
    projectileSpeed: 115,
    coinReward: 3,
    scoreReward: 160,
    radius: 9,
    canDodge: true,
    canShield: false,
    canChase: true,
    canShoot: true,
    canSummon: false,
  },
  berserker: {
    type: 'berserker',
    label: 'Rage Stalker',
    hp: 5,
    speed: 82,
    damage: 1,
    detectRange: 180,
    attackRange: 120,
    attackCooldown: 1.35,
    projectileSpeed: 135,
    coinReward: 3,
    scoreReward: 200,
    radius: 10,
    canDodge: false,
    canShield: false,
    canChase: true,
    canShoot: true,
    canSummon: false,
  },
  tank: {
    type: 'tank',
    label: 'Armored Brute',
    hp: 8,
    speed: 32,
    damage: 1,
    detectRange: 165,
    attackRange: 150,
    attackCooldown: 2.0,
    projectileSpeed: 110,
    coinReward: 4,
    scoreReward: 250,
    radius: 11,
    canDodge: false,
    canShield: true,
    canChase: true,
    canShoot: true,
    canSummon: false,
  },
  summoner: {
    type: 'summoner',
    label: 'Swamp Caller',
    hp: 5,
    speed: 34,
    damage: 1,
    detectRange: 200,
    attackRange: 185,
    attackCooldown: 3.4,
    projectileSpeed: 105,
    coinReward: 4,
    scoreReward: 240,
    radius: 10,
    canDodge: false,
    canShield: false,
    canChase: false,
    canShoot: true,
    canSummon: true,
  },
  phantom: {
    type: 'phantom',
    label: 'Neon Phantom',
    hp: 5,
    speed: 78,
    damage: 1,
    detectRange: 200,
    attackRange: 185,
    attackCooldown: 1.45,
    projectileSpeed: 145,
    coinReward: 4,
    scoreReward: 260,
    radius: 9,
    canDodge: true,
    canShield: false,
    canChase: true,
    canShoot: true,
    canSummon: false,
  },
  miniboss: {
    type: 'miniboss',
    label: 'Arena Warlord',
    hp: 18,
    speed: 52,
    damage: 1,
    detectRange: 260,
    attackRange: 240,
    attackCooldown: 1.65,
    projectileSpeed: 122,
    coinReward: 10,
    scoreReward: 600,
    radius: 13,
    canDodge: false,
    canShield: true,
    canChase: false,
    canShoot: true,
    canSummon: false,
  },
  final_boss: {
    type: 'final_boss',
    label: 'CROAKZILLA OVERLORD',
    hp: 55,
    speed: 62,
    damage: 1,
    detectRange: 320,
    attackRange: 300,
    attackCooldown: 1.25,
    projectileSpeed: 135,
    coinReward: 35,
    scoreReward: 2500,
    radius: 16,
    canDodge: true,
    canShield: true,
    canChase: false,
    canShoot: true,
    canSummon: true,
  },
};

export interface RuntimeEnemy {
  id: string;
  type: EnemyType;
  label: string;
  rowIndex: number;
  x: number;
  y: number;
  homeY: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  hp: number;
  maxHp: number;
  speed: number;
  state: EnemyAIState;
  stateTimer: number;
  attackCooldownTimer: number;
  dodgeCooldownTimer: number;
  shieldActive: boolean;
  shieldCycleTimer: number;
  hitFlashTimer: number;
  phase: 1 | 2 | 3;
  summonedCount: number;
  isSummoned: boolean;
  dead: boolean;
  deathTimer: number;
  coinReward: number;
  scoreReward: number;
  radius: number;
  detectPlayed: boolean;
}

export function createRuntimeEnemy(def: LevelEnemyDef, totalRows: number, levelId: number): RuntimeEnemy {
  const arch = ENEMY_ARCHETYPES[def.type];
  const minCol = Math.max(1, def.patrolMinCol ?? Math.max(1, def.col - 3));
  const maxCol = Math.min(GRID_COLS - 2, def.patrolMaxCol ?? Math.min(GRID_COLS - 2, def.col + 3));
  const scaleHp =
    def.type === 'miniboss'
      ? Math.round(14 + levelId * 0.4)
      : def.type === 'final_boss'
      ? 55
      : arch.hp + (levelId >= 36 ? 1 : 0);

  const y = rowToY(def.rowIndex, totalRows);
  return {
    id: def.id,
    type: def.type,
    label: def.bossName ?? arch.label,
    rowIndex: def.rowIndex,
    x: colToX(def.col),
    y,
    homeY: y,
    minX: colToX(minCol),
    maxX: colToX(maxCol),
    dir: def.col >= 7 ? -1 : 1,
    hp: scaleHp,
    maxHp: scaleHp,
    speed: arch.speed + Math.min(18, Math.floor(levelId / 4)),
    state: 'patrol',
    stateTimer: 0,
    attackCooldownTimer: 1.0 + Math.random() * 0.8,
    dodgeCooldownTimer: 0,
    shieldActive: false,
    shieldCycleTimer: 0,
    hitFlashTimer: 0,
    phase: 1,
    summonedCount: 0,
    isSummoned: false,
    dead: false,
    deathTimer: 0,
    coinReward: arch.coinReward,
    scoreReward: arch.scoreReward,
    radius: arch.radius,
    detectPlayed: false,
  };
}

function getSafeEnemyRows(level: LevelDef): number[] {
  const safeRows: number[] = [];
  for (let r = 1; r < level.rows.length - 1; r++) {
    if (level.rows[r].kind === 'safe') {
      safeRows.push(r);
    }
  }
  return safeRows;
}

function findOpenCols(level: LevelDef, rowIndex: number): number[] {
  const row = level.rows[rowIndex];
  const blocked = new Set<number>(row?.kind === 'safe' ? (row.obstacles ?? []).map((o) => o.col) : []);
  const cols: number[] = [];
  for (let c = 1; c < GRID_COLS - 1; c++) {
    if (!blocked.has(c)) cols.push(c);
  }
  return cols;
}

/**
 * Generates deterministic, uniquely-tuned enemies for every level 1..50
 * matching the 1-20 (Easy), 21-35 (Medium), and 36-50 (Hard + Bosses) progression.
 */
export function getEnemiesForLevel(level: LevelDef): LevelEnemyDef[] {
  if (level.enemies && level.enemies.length > 0) return level.enemies;

  const id = level.id;
  const safeRows = getSafeEnemyRows(level);
  if (safeRows.length === 0) return [];

  const result: LevelEnemyDef[] = [];
  const pickRow = (idx: number) => safeRows[idx % safeRows.length];
  const pickCol = (rowIndex: number, preferred: number): number => {
    const open = findOpenCols(level, rowIndex);
    if (open.length === 0) return 7;
    let best = open[0];
    let bestD = 99;
    for (const oc of open) {
      const d = Math.abs(oc - preferred);
      if (d < bestD) {
        bestD = d;
        best = oc;
      }
    }
    return best;
  };

  if (id <= 5) {
    // Easy tutorial patrols
    const r = pickRow(0);
    result.push({
      id: `e_${id}_1`,
      type: 'slime',
      rowIndex: r,
      col: pickCol(r, 4 + (id % 5)),
      patrolMinCol: 2,
      patrolMaxCol: 12,
    });
    if (id >= 4) {
      const r2 = pickRow(safeRows.length - 1);
      result.push({
        id: `e_${id}_2`,
        type: 'spitter',
        rowIndex: r2,
        col: pickCol(r2, 10),
        patrolMinCol: 8,
        patrolMaxCol: 13,
      });
    }
    return result;
  }

  if (id <= 20) {
    const pool: EnemyType[] =
      id <= 10
        ? ['slime', 'beetle', 'spitter']
        : id <= 15
        ? ['beetle', 'spitter', 'slime']
        : ['beetle', 'spitter', 'hunter'];

    const count = id <= 10 ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const r = pickRow(i);
      const t = pool[(id + i) % pool.length];
      const pref = i === 0 ? 4 : i === 1 ? 10 : 7;
      result.push({
        id: `e_${id}_${i + 1}`,
        type: t,
        rowIndex: r,
        col: pickCol(r, pref),
        patrolMinCol: Math.max(1, pref - 3),
        patrolMaxCol: Math.min(GRID_COLS - 2, pref + 3),
      });
    }
    if (id === 20) {
      const bossRow = safeRows[0];
      result.push({
        id: `e_${id}_boss`,
        type: 'miniboss',
        rowIndex: bossRow,
        col: pickCol(bossRow, 7),
        patrolMinCol: 2,
        patrolMaxCol: 12,
        bossName: 'SWAMP CRUSHER',
      });
    }
    return result;
  }

  if (id <= 35) {
    const pool: EnemyType[] = ['hunter', 'sniper', 'guard', 'dasher'];
    const count = id >= 28 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const r = pickRow(i);
      const t = pool[(id * 3 + i) % pool.length];
      const pref = ((i * 4 + id) % 11) + 2;
      result.push({
        id: `e_${id}_${i + 1}`,
        type: t,
        rowIndex: r,
        col: pickCol(r, pref),
        patrolMinCol: 1,
        patrolMaxCol: 13,
      });
    }
    if (id === 25 || id === 30 || id === 35) {
      const bossRow = safeRows[0];
      const names: Record<number, string> = {
        25: 'HIGHWAY WARDEN',
        30: 'CYBER TOAD MK-II',
        35: 'TURBO GATOR',
      };
      result.push({
        id: `e_${id}_boss`,
        type: 'miniboss',
        rowIndex: bossRow,
        col: pickCol(bossRow, 7),
        patrolMinCol: 2,
        patrolMaxCol: 12,
        bossName: names[id],
      });
    }
    return result;
  }

  // Levels 36–50: Hard Enemies & Bosses
  const pool: EnemyType[] = ['berserker', 'tank', 'summoner', 'phantom', 'sniper'];
  const count = id === 50 ? 2 : id >= 43 ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const r = pickRow(i + (id === 50 ? 1 : 0));
    const t = pool[(id * 5 + i) % pool.length];
    const pref = ((i * 3 + id * 2) % 11) + 2;
    result.push({
      id: `e_${id}_${i + 1}`,
      type: t,
      rowIndex: r,
      col: pickCol(r, pref),
      patrolMinCol: 1,
      patrolMaxCol: 13,
    });
  }

  if (id === 40 || id === 45) {
    const bossRow = safeRows[0];
    result.push({
      id: `e_${id}_boss`,
      type: 'miniboss',
      rowIndex: bossRow,
      col: pickCol(bossRow, 7),
      patrolMinCol: 2,
      patrolMaxCol: 12,
      bossName: id === 40 ? 'IRON DREADNOUGHT' : 'PHANTOM KING',
    });
  } else if (id === 50) {
    const bossRow = safeRows[0];
    result.push({
      id: `e_50_final_boss`,
      type: 'final_boss',
      rowIndex: bossRow,
      col: pickCol(bossRow, 7),
      patrolMinCol: 2,
      patrolMaxCol: 12,
      bossName: 'CROAKZILLA OVERLORD',
    });
  }
  return result;
}

/**
 * Ensures combat power-ups (rapid, double, power, speed, shield, life) appear across levels
 * in addition to any hand-placed powerUps on the LevelDef.
 */
export function getAllPowerUpsForLevel(level: LevelDef): LevelPowerUpDef[] {
  const existing = [...(level.powerUps ?? [])];
  if (level.id < 2) return existing;

  const safeRows = getSafeEnemyRows(level);
  if (safeRows.length === 0) return existing;

  const combatTypes: PowerUpType[] = ['rapid', 'double', 'power', 'shield', 'speed', 'life'];
  const type = combatTypes[(level.id - 2) % combatTypes.length];
  const r = safeRows[safeRows.length - 1];
  const open = findOpenCols(level, r);
  const col = open[Math.floor((open.length * ((level.id % 5) + 1)) / 6)] ?? 7;

  const alreadyAtRow = existing.some((p) => p.rowIndex === r && Math.abs(p.col - col) <= 1);
  if (!alreadyAtRow) {
    existing.push({
      id: `combat_pu_${level.id}`,
      rowIndex: r,
      col,
      type,
    });
  }
  return existing;
}

export function clampArenaX(x: number): number {
  return Math.max(-WORLD_WIDTH / 2 + 12, Math.min(WORLD_WIDTH / 2 - 12, x));
}

export function clampArenaY(y: number, totalRows: number): number {
  const minY = rowToY(0, totalRows);
  const maxY = rowToY(totalRows - 1, totalRows);
  return Math.max(minY, Math.min(maxY, y));
}

export const ENEMY_CELL_STEP = CELL_SIZE;
