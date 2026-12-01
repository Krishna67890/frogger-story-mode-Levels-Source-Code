import React, { useCallback, useEffect, useRef, useState } from 'react';
import { evaluateAchievements } from '../game/achievements';
import { audioManager } from '../game/audioManager';
import {
  BASE_HOP_SPEED,
  CELL_SIZE,
  colToX,
  difficultyForLevel,
  GRID_COLS,
  ROW_HEIGHT_PAD,
  rowToY,
  TOTAL_LEVELS,
  WORLD_WIDTH,
  xpNeededForLevel,
  xToNearestCol,
} from '../game/constants';
import {
  clampArenaX,
  clampArenaY,
  createRuntimeEnemy,
  ENEMY_ARCHETYPES,
  getAllPowerUpsForLevel,
  getEnemiesForLevel,
  type RuntimeEnemy,
} from '../game/enemies';
import {
  findSupportingPlatform,
  getPlatformsAtTime,
  getVehiclesAtTime,
  isPlayerHitByVehicle,
} from '../game/laneSim';
import { getLevel } from '../game/levels';
import { checkMissionProgress, generateNextMission } from '../game/missions';
import {
  createBusCanvas,
  createCoinCanvas,
  createEnemyCanvas,
  createFrogSkinCanvas,
  createLogCanvas,
  createPowerUpCanvas,
  createRacerCanvas,
  createRaftCanvas,
  createRockCanvas,
  createSpecialCoinCanvas,
  createTruckCanvas,
  createTurtleCanvas,
} from '../game/proceduralSprites';
import { CompletionRewardResult, saveManager } from '../game/saveManager';
import { adManager } from '../game/adManager';
import { InterstitialAdModal } from './InterstitialAdModal';
import { RewardedAdModal } from './RewardedAdModal';
import type {
  AchievementDef,
  ControlMode,
  EnemyType,
  GameState,
  GlobalRunStats,
  LevelDef,
  MissionState,
  PlatformType,
  PowerUpType,
  ProjectileType,
  TouchControlSettings,
  VehicleType,
} from '../game/types';

interface GameScreenProps {
  initialLevelId: number;
  onLevelChange?: (levelId: number) => void;
  onExitToMenu: () => void;
  onOpenLevelSelect: () => void;
  onOpenMissions: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onOpenControls: () => void;
}

interface VehicleEntity {
  id: number;
  rowIndex: number;
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  type: VehicleType;
  colorIdx: number;
}

interface PlatformEntity {
  id: number;
  rowIndex: number;
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  width: number;
  type: PlatformType;
  warning: boolean;
  submerged: boolean;
}

interface CoinEntity {
  id: string;
  rowIndex: number;
  col: number;
  x: number;
  y: number;
  baseY: number;
  bobOffset: number;
  special?: boolean;
  collected: boolean;
  alreadyClaimed: boolean;
}

interface PowerUpEntity {
  id: string;
  rowIndex: number;
  col: number;
  x: number;
  y: number;
  baseY: number;
  bobOffset: number;
  type: PowerUpType;
  collected: boolean;
}

interface ProjectileEntity {
  id: number;
  fromPlayer: boolean;
  type: ProjectileType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  piercing: boolean;
  life: number;
  radius: number;
  hitIds: Set<string>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  screenSpace?: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface WorldPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatToast {
  id: number;
  text: string;
  color: string;
}

interface LevelSummary {
  levelId: number;
  levelName: string;
  stars: number;
  timeSec: number;
  score: number;
  coinGoalMet: boolean;
  bonusChallengeMet: boolean;
  coinObjective: number;
  coinsTowardObj: number;
  parTime: number;
  rewards: CompletionRewardResult;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  initialLevelId,
  onLevelChange,
  onExitToMenu,
  onOpenLevelSelect,
  onOpenMissions,
  onOpenShop,
  onOpenSettings,
  onOpenControls,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const [currentLevelId, setCurrentLevelId] = useState<number>(initialLevelId);
  const levelRef = useRef<LevelDef>(getLevel(initialLevelId));
  const mountedLevelInitRef = useRef<boolean>(false);

  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const gameStateRef = useRef<GameState>('PLAYING');

  const [hudStats, setHudStats] = useState<GlobalRunStats>(() => {
    const saved = saveManager.getData();
    return {
      score: 0,
      lives: 3 + (saved.upgrades.extraHearts ?? 0),
      level: initialLevelId,
      coins: saved.coins,
      combo: 0,
      max_combo: 0,
      highest_level: saved.highest_level,
      difficulty: difficultyForLevel(initialLevelId),
      phase: Math.floor((initialLevelId - 1) / 10) + 1,
      phase_level: ((initialLevelId - 1) % 10) + 1,
      xp: 0,
      xp_level: 1,
      total_crossings: saved.total_crossings,
      total_deaths: saved.total_deaths,
      total_tiles: saved.total_tiles,
      total_coins_all: saved.total_coins,
      flawless_levels: saved.flawless_levels,
      run_crossings: 0,
      run_deaths: 0,
      run_tiles: 0,
      run_coins: 0,
      run_time: 0,
      run_levels_flawless: 0,
      run_used_only_logs: false,
      run_touched_water: false,
      run_perfect_crossings: 0,
      run_goal_times: [],
    };
  });
  const statsRef = useRef<GlobalRunStats>(hudStats);

  const [mission, setMission] = useState<MissionState>(() =>
    generateNextMission(statsRef.current)
  );
  const missionRef = useRef<MissionState>(mission);

  const [toasts, setToasts] = useState<FloatToast[]>([]);
  const [levelSummary, setLevelSummary] = useState<LevelSummary | null>(null);
  const [shieldCount, setShieldCount] = useState<number>(
    () => saveManager.getData().upgrades.shieldCharges
  );
  const [speedBoostLeft, setSpeedBoostLeft] = useState<number>(0);
  const [combatHud, setCombatHud] = useState<{
    cooldownRatio: number;
    weaponLabel: string;
    powerAmmo: number;
    rapidLeft: number;
    doubleLeft: number;
    boss: { name: string; hp: number; maxHp: number; phase: number } | null;
  }>({
    cooldownRatio: 0,
    weaponLabel: 'BLASTER',
    powerAmmo: 0,
    rapidLeft: 0,
    doubleLeft: 0,
    boss: null,
  });
  const [touchCfg, setTouchCfg] = useState<TouchControlSettings>(
    () => saveManager.getData().touch_controls
  );
  const [joystickUi, setJoystickUi] = useState<{
    active: boolean;
    dx: number;
    dy: number;
    floatX: number | null;
    floatY: number | null;
  }>({ active: false, dx: 0, dy: 0, floatX: null, floatY: null });
  const [aimStickUi, setAimStickUi] = useState<{ active: boolean; dx: number; dy: number }>({
    active: false,
    dx: 0,
    dy: 0,
  });
  const [runCoinCount, setRunCoinCount] = useState<number>(
    () => saveManager.getLevelProgress(initialLevelId)?.collectedCoins.length ?? 0
  );
  const [levelBanner, setLevelBanner] = useState<{
    id: number;
    name: string;
    difficultyLabel: string;
  } | null>(null);
  const [hintBanner, setHintBanner] = useState<string | undefined>(
    () => getLevel(initialLevelId).hint
  );
  const [hudVisible] = useState(() => saveManager.getData().hud_visible);
  const [bestScore, setBestScore] = useState(() => saveManager.getData().best_score);
  const [adModal, setAdModal] = useState<{
    open: boolean;
    reason: 'revive' | 'low_heart_boost' | 'bonus_coins';
  }>({ open: false, reason: 'revive' });
  const [levelClearAdClaimed, setLevelClearAdClaimed] = useState<boolean>(false);
  const [revivesUsed, setRevivesUsed] = useState<number>(0);
  const [interstitialOpen, setInterstitialOpen] = useState<boolean>(false);
  const pendingAfterInterstitialRef = useRef<(() => void) | null>(null);

  const runWithInterstitial = useCallback((action: () => void) => {
    if (adManager.shouldShowInterstitial(10000)) {
      pendingAfterInterstitialRef.current = action;
      audioManager.pauseMusic();
      setInterstitialOpen(true);
    } else {
      action();
    }
  }, []);

  const swipeStartRef = useRef<{ pointerId: number; x: number; y: number; fired: boolean } | null>(
    null
  );
  const joyStateRef = useRef<{
    pointerId: number | null;
    centerX: number;
    centerY: number;
    vecX: number;
    vecY: number;
  }>({ pointerId: null, centerX: 0, centerY: 0, vecX: 0, vecY: 0 });
  const fireStateRef = useRef<{
    pointerId: number | null;
    centerX: number;
    centerY: number;
    holding: boolean;
    aiming: boolean;
  }>({ pointerId: null, centerX: 0, centerY: 0, holding: false, aiming: false });

  useEffect(() => {
    return saveManager.subscribe(() => {
      setTouchCfg({ ...saveManager.getData().touch_controls });
    });
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      setViewportSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    ro.observe(container);
    window.addEventListener('orientationchange', updateCanvasSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', updateCanvasSize);
    };
  }, []);

  const simRef = useRef({
    playerRow: 0,
    playerX: 0,
    playerY: 0,
    targetRow: 0,
    targetX: 0,
    targetY: 0,
    respawnRow: 0,
    respawnCol: 7,
    isHopping: false,
    hopTotal: 0,
    hopProgress: 0,
    inputBuffer: { x: 0, y: 0 },
    facing: 'up' as 'left' | 'right' | 'up' | 'down',
    aimAngle: -Math.PI / 2,
    shootCooldown: 0,
    shootCooldownMax: 0.28,
    shootRecoilTimer: 0,
    rapidFireTimer: 0,
    doubleShotTimer: 0,
    powerAmmo: 0,
    nextProjId: 1,
    animFrame: 0,
    animTimer: 0,
    invulnerableTimer: 0,
    flashTimer: 0,
    shieldLeft: 0,
    speedBoostTimer: 0,
    coinStreak: 0,
    crossedRows: new Set<number>(),
    levelBannerTimer: 0,
    riverAmbienceTimer: 0,
    nearTrafficCooldown: 0,
    levelTime: 0,
    levelDeaths: 0,
    levelScore: 0,
    levelTransitioning: false,
    camY: 0,
    currentZoom: 2.6,
    shakeX: 0,
    shakeY: 0,
    shakeTimer: 0,
    vehicles: [] as VehicleEntity[],
    platforms: [] as PlatformEntity[],
    coins: [] as CoinEntity[],
    powerUps: [] as PowerUpEntity[],
    enemies: [] as RuntimeEnemy[],
    projectiles: [] as ProjectileEntity[],
    collectedCoinIdsInRun: [] as string[],
    particles: [] as Particle[],
    shockwaves: [] as Shockwave[],
    worldPopups: [] as WorldPopup[],
    killStreak: 0,
    killStreakTimer: 0,
    bossPhaseAnnounced: {} as Record<string, number>,
    pressedKeys: new Set<string>(),
    heldDir: { x: 0, y: 0 },
    fireKeyHeld: false,
  });

  const pushToast = useCallback((text: string, color: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, color }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 1850);
  }, []);

  const syncHud = useCallback(() => {
    const saved = saveManager.getData();
    statsRef.current.coins = saved.coins;
    statsRef.current.total_coins_all = saved.total_coins;
    setHudStats({ ...statsRef.current });
    setBestScore(Math.max(saved.best_score, statsRef.current.score));
  }, []);

  const spawnParticles = useCallback(
    (
      x: number,
      y: number,
      amount: number,
      color: string,
      opts?: {
        gravity?: number;
        minV?: number;
        maxV?: number;
        life?: number;
        sizeMin?: number;
        sizeMax?: number;
        screenSpace?: boolean;
      }
    ) => {
      if (saveManager.getData().reduce_motion) return;
      const g = opts?.gravity ?? 120;
      const minV = opts?.minV ?? 40;
      const maxV = opts?.maxV ?? 140;
      const life = opts?.life ?? 0.6;
      const sMin = opts?.sizeMin ?? 2;
      const sMax = opts?.sizeMax ?? 4;
      for (let i = 0; i < amount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = minV + Math.random() * (maxV - minV);
        simRef.current.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          gravity: g,
          life,
          maxLife: life,
          size: sMin + Math.random() * (sMax - sMin),
          color,
          screenSpace: opts?.screenSpace,
        });
      }
    },
    []
  );

  const spawnFireworks = useCallback(
    (cx: number, cy: number) => {
      const palette = [
        'rgba(255,77,77,0.9)',
        'rgba(255,217,51,0.9)',
        'rgba(77,230,255,0.9)',
        'rgba(102,255,128,0.9)',
        'rgba(255,128,230,0.9)',
      ];
      for (let i = 0; i < 6; i++) {
        const fx = cx + (Math.random() - 0.5) * 440;
        const fy = cy + (Math.random() - 0.5) * 140;
        spawnParticles(fx, fy, 22, palette[i % palette.length], {
          gravity: 120,
          minV: 70,
          maxV: 190,
          life: 1.0,
          sizeMin: 2,
          sizeMax: 4,
          screenSpace: true,
        });
      }
    },
    [spawnParticles]
  );

  const updateMissionAndAchievements = useCallback(() => {
    const res = checkMissionProgress(missionRef.current, statsRef.current);
    if (res.completedReward) {
      const { coins, score } = res.completedReward;
      saveManager.grantBonusCoins(coins);
      statsRef.current.score += score;
      statsRef.current.xp += coins;
      while (statsRef.current.xp >= xpNeededForLevel(statsRef.current.xp_level)) {
        statsRef.current.xp -= xpNeededForLevel(statsRef.current.xp_level);
        statsRef.current.xp_level += 1;
      }
      audioManager.playNamedSfx('mission_complete');
      pushToast(`MISSION COMPLETE! +${coins} coins`, '#ffd94d');
    }
    missionRef.current = res.mission;
    setMission(res.mission);

    evaluateAchievements(
      statsRef.current,
      missionRef.current._mission_count,
      (ach: AchievementDef) => {
        if (ach.reward.score > 0) {
          statsRef.current.score += ach.reward.score;
        }
        audioManager.playNamedSfx('achievement');
        pushToast(`${ach.icon} ${ach.name} UNLOCKED!`, '#66ffbf');
      }
    );

    const newDailyAchs = saveManager.consumeNewlyUnlockedDailyAchievements();
    for (const da of newDailyAchs) {
      if (da.rewardScore > 0) {
        statsRef.current.score += da.rewardScore;
      }
      audioManager.playNamedSfx('achievement');
      pushToast(`${da.icon} DAILY FEAT: ${da.name}! Claim +${da.rewardCoins}🪙`, '#ffd94d');
    }
    syncHud();
  }, [pushToast, syncHud]);

  const loadLevel = useCallback((levelId: number, resetLives = true) => {
    const lvl = getLevel(levelId);
    levelRef.current = lvl;
    setCurrentLevelId(lvl.id);
    onLevelChange?.(lvl.id);

    const saved = saveManager.getData();
    const totalRows = lvl.rows.length;
    const startRow = totalRows - 1;
    const startX = colToX(lvl.startCol);
    const startY = rowToY(startRow, totalRows);

    const sim = simRef.current;
    sim.playerRow = startRow;
    sim.playerX = startX;
    sim.playerY = startY;
    sim.targetRow = startRow;
    sim.targetX = startX;
    sim.targetY = startY;
    sim.respawnRow = startRow;
    sim.respawnCol = lvl.startCol;
    sim.isHopping = false;
    sim.hopProgress = 0;
    sim.inputBuffer = { x: 0, y: 0 };
    sim.facing = 'up';
    sim.invulnerableTimer = 0.8;
    sim.flashTimer = 0;
    sim.shieldLeft = saved.upgrades.shieldCharges;
    sim.speedBoostTimer = 0;
    sim.rapidFireTimer = 0;
    sim.doubleShotTimer = 0;
    sim.powerAmmo = 0;
    sim.shootCooldown = 0;
    sim.shootRecoilTimer = 0;
    sim.aimAngle = -Math.PI / 2;
    sim.coinStreak = 0;
    sim.crossedRows = new Set<number>();
    sim.levelBannerTimer = 2.0;
    sim.riverAmbienceTimer = 0;
    sim.nearTrafficCooldown = 0;
    sim.levelTime = 0;
    sim.levelDeaths = 0;
    sim.levelScore = 0;
    sim.levelTransitioning = false;
    sim.camY = startY;
    sim.vehicles = [];
    sim.platforms = [];
    sim.projectiles = [];
    sim.collectedCoinIdsInRun = [];
    sim.particles = [];
    sim.shockwaves = [];
    sim.worldPopups = [];
    sim.killStreak = 0;
    sim.killStreakTimer = 0;
    sim.bossPhaseAnnounced = {};

    sim.coins = lvl.coins.map((c) => {
      const cy = rowToY(c.rowIndex, totalRows);
      return {
        id: c.id,
        rowIndex: c.rowIndex,
        col: c.col,
        x: colToX(c.col),
        y: cy,
        baseY: cy,
        bobOffset: Math.random() * Math.PI * 2,
        special: c.special,
        collected: false,
        alreadyClaimed: saveManager.isCoinCollectedInLevel(lvl.id, c.id),
      };
    });

    sim.powerUps = getAllPowerUpsForLevel(lvl).map((p) => {
      const py = rowToY(p.rowIndex, totalRows);
      return {
        id: p.id,
        rowIndex: p.rowIndex,
        col: p.col,
        x: colToX(p.col),
        y: py,
        baseY: py,
        bobOffset: Math.random() * Math.PI * 2,
        type: p.type,
        collected: false,
      };
    });

    sim.enemies = getEnemiesForLevel(lvl).map((e) => createRuntimeEnemy(e, totalRows, lvl.id));
    const activeBoss = sim.enemies.find((e) => e.type === 'miniboss' || e.type === 'final_boss');
    if (activeBoss) {
      audioManager.playNamedSfx('boss_intro');
    }

    // Populate deterministic periodic road vehicles & river platforms from t = 0
    for (let r = 0; r < totalRows; r++) {
      const rowDef = lvl.rows[r];
      const ry = rowToY(r, totalRows);
      if (rowDef.kind === 'road') {
        for (const v of getVehiclesAtTime(rowDef, r, 0)) {
          sim.vehicles.push({
            id: r * 16 + v.index,
            rowIndex: r,
            x: v.x,
            y: ry,
            dir: v.dir,
            speed: v.speed,
            type: v.type,
            colorIdx: (r * 7 + v.index) % 3,
          });
        }
      } else if (rowDef.kind === 'river') {
        for (const p of getPlatformsAtTime(rowDef, r, 0)) {
          sim.platforms.push({
            id: r * 16 + p.index,
            rowIndex: r,
            x: p.x,
            y: ry,
            dir: p.dir,
            speed: p.speed,
            width: p.width,
            type: p.type,
            warning: p.warning,
            submerged: p.submerged,
          });
        }
      }
    }

    if (resetLives) {
      statsRef.current.lives = 3 + (saved.upgrades.extraHearts ?? 0);
    }
    statsRef.current.level = lvl.id;
    statsRef.current.difficulty = difficultyForLevel(lvl.id);
    statsRef.current.phase = Math.floor((lvl.id - 1) / 10) + 1;
    statsRef.current.phase_level = ((lvl.id - 1) % 10) + 1;
    statsRef.current.run_time = 0;

    setShieldCount(sim.shieldLeft);
    setSpeedBoostLeft(0);
    setCombatHud({
      cooldownRatio: 0,
      weaponLabel: 'BLASTER',
      powerAmmo: 0,
      rapidLeft: 0,
      doubleLeft: 0,
      boss: activeBoss
        ? { name: activeBoss.label, hp: activeBoss.hp, maxHp: activeBoss.maxHp, phase: activeBoss.phase }
        : null,
    });
    setRunCoinCount(saveManager.getLevelProgress(lvl.id)?.collectedCoins.length ?? 0);
    setLevelBanner({ id: lvl.id, name: lvl.name, difficultyLabel: lvl.difficultyLabel });
    setLevelSummary(null);
    setLevelClearAdClaimed(false);
    if (resetLives) setRevivesUsed(0);
    setHintBanner(saved.tutorial ? lvl.hint : undefined);
    gameStateRef.current = 'PLAYING';
    setGameState('PLAYING');
    syncHud();

    const mode = lvl.id === 50 ? 'final' : lvl.id >= 21 ? 'intense' : 'gameplay';
    audioManager.startMusicFadeIn(mode);
    audioManager.playNamedSfx('level_start');
  }, [onLevelChange, syncHud]);

  useEffect(() => {
    adManager.hideNativeBanner();
  }, []);

  useEffect(() => {
    if (!mountedLevelInitRef.current) {
      mountedLevelInitRef.current = true;
      loadLevel(initialLevelId, true);
      return;
    }
    if (levelRef.current.id !== initialLevelId) {
      loadLevel(initialLevelId, true);
    }
  }, [initialLevelId, loadLevel]);

  const tryHop = useCallback(
    (dx: number, dy: number) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const sim = simRef.current;
      const lvl = levelRef.current;
      if (sim.levelTransitioning) return;

      if (sim.isHopping) {
        sim.inputBuffer = { x: dx, y: dy };
        return;
      }

      const totalRows = lvl.rows.length;
      const nextRow = Math.max(0, Math.min(totalRows - 1, sim.playerRow + dy));
      const curCol = xToNearestCol(sim.playerX);
      const nextCol = Math.max(0, Math.min(GRID_COLS - 1, curCol + dx));

      if (nextRow === sim.playerRow && dx === 0) return;

      const targetRowDef = lvl.rows[nextRow];

      // Block hopping into non-goal hedge cells on goal row (row 0)
      if (targetRowDef.kind === 'goal' && !targetRowDef.goalCols.includes(nextCol)) {
        audioManager.playNamedSfx('click');
        return;
      }

      // Block hopping into solid safe-zone obstacles (trees, rocks, barriers)
      if (
        targetRowDef.kind === 'safe' &&
        targetRowDef.obstacles?.some((o) => o.col === nextCol)
      ) {
        audioManager.playNamedSfx('click');
        return;
      }

      // When hopping onto a river row:
      // - Vertical hops stay straight at current X (no sudden sideways grid snap)
      // - Horizontal hops step cleanly by CELL_SIZE along the log/raft
      // When hopping onto solid ground (safe/road/goal/start), snap to exact grid column
      const targetX =
        targetRowDef.kind === 'river'
          ? dy === 0
            ? Math.max(-WORLD_WIDTH / 2 + 12, Math.min(WORLD_WIDTH / 2 - 12, sim.playerX + dx * CELL_SIZE))
            : Math.max(-WORLD_WIDTH / 2 + 12, Math.min(WORLD_WIDTH / 2 - 12, sim.playerX))
          : colToX(nextCol);
      const targetY = rowToY(nextRow, totalRows);

      if (Math.hypot(targetX - sim.playerX, targetY - sim.playerY) < 2) return;

      sim.targetRow = nextRow;
      sim.targetX = targetX;
      sim.targetY = targetY;
      sim.isHopping = true;
      sim.hopTotal = Math.hypot(targetX - sim.playerX, targetY - sim.playerY);
      sim.hopProgress = 0;

      if (dx > 0) {
        sim.facing = 'right';
        if (!fireStateRef.current.aiming) sim.aimAngle = 0;
      } else if (dx < 0) {
        sim.facing = 'left';
        if (!fireStateRef.current.aiming) sim.aimAngle = Math.PI;
      } else if (dy < 0) {
        sim.facing = 'up';
        if (!fireStateRef.current.aiming) sim.aimAngle = -Math.PI / 2;
      } else if (dy > 0) {
        sim.facing = 'down';
        if (!fireStateRef.current.aiming) sim.aimAngle = Math.PI / 2;
      }

      audioManager.playNamedSfx('hop');
      spawnParticles(sim.playerX, sim.playerY, 4, 'rgba(204,204,204,0.55)', {
        gravity: 50,
        minV: 10,
        maxV: 30,
        life: 0.25,
        sizeMin: 1,
        sizeMax: 2,
      });

      statsRef.current.run_tiles += 1;
      statsRef.current.total_tiles += 1;
      if (dy < 0) {
        sim.levelScore += 10;
        statsRef.current.score += 10;
      }
      updateMissionAndAchievements();
    },
    [spawnParticles, updateMissionAndAchievements]
  );

  const tryShoot = useCallback(
    (overrideAngle?: number) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const sim = simRef.current;
      const tc = saveManager.getData().touch_controls;
      if (!tc.shoot_enabled || sim.levelTransitioning || sim.shootCooldown > 0) return;

      const angle = overrideAngle ?? sim.aimAngle;
      sim.aimAngle = angle;

      const isPower = sim.powerAmmo > 0;
      const isRapid = sim.rapidFireTimer > 0;
      const isDouble = sim.doubleShotTimer > 0;

      const baseCd = isRapid ? 0.13 : isPower ? 0.34 : 0.27;
      const cd = Math.max(0.08, baseCd / Math.max(0.5, tc.fire_sensitivity));
      sim.shootCooldown = cd;
      sim.shootCooldownMax = cd;
      sim.shootRecoilTimer = 0.12;

      const spawnBolt = (ang: number, type: ProjectileType, speed: number, dmg: number, piercing: boolean) => {
        sim.projectiles.push({
          id: sim.nextProjId++,
          fromPlayer: true,
          type,
          x: sim.playerX + Math.cos(ang) * 10,
          y: sim.playerY + Math.sin(ang) * 10,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          damage: dmg,
          piercing,
          life: piercing ? 1.45 : 1.1,
          radius: piercing ? 5.5 : 3.5,
          hitIds: new Set<string>(),
        });
      };

      if (isPower) {
        sim.powerAmmo -= 1;
        spawnBolt(angle, 'power', 250, 3, true);
        if (isDouble) {
          spawnBolt(angle - 0.14, 'double', 260, 1, false);
          spawnBolt(angle + 0.14, 'double', 260, 1, false);
        }
        audioManager.playNamedSfx('shoot_power');
        audioManager.triggerHaptic(18);
      } else if (isDouble) {
        spawnBolt(angle - 0.12, 'double', 265, 1, false);
        spawnBolt(angle + 0.12, 'double', 265, 1, false);
        audioManager.playNamedSfx('shoot');
        audioManager.triggerHaptic(10);
      } else {
        spawnBolt(angle, isRapid ? 'rapid' : 'standard', isRapid ? 310 : 255, 1, false);
        audioManager.playNamedSfx('shoot');
        audioManager.triggerHaptic(8);
      }

      spawnParticles(
        sim.playerX + Math.cos(angle) * 11,
        sim.playerY + Math.sin(angle) * 11,
        5,
        isPower ? 'rgba(244, 114, 182, 0.95)' : 'rgba(56, 242, 255, 0.9)',
        { gravity: 0, minV: 25, maxV: 75, life: 0.2, sizeMin: 1.5, sizeMax: 3 }
      );
    },
    [spawnParticles]
  );

  const clearActiveInputs = useCallback(() => {
    simRef.current.heldDir = { x: 0, y: 0 };
    simRef.current.fireKeyHeld = false;
    simRef.current.pressedKeys.clear();
    simRef.current.inputBuffer = { x: 0, y: 0 };
    swipeStartRef.current = null;
    joyStateRef.current = { pointerId: null, centerX: 0, centerY: 0, vecX: 0, vecY: 0 };
    fireStateRef.current = { pointerId: null, centerX: 0, centerY: 0, holding: false, aiming: false };
    setJoystickUi({ active: false, dx: 0, dy: 0, floatX: null, floatY: null });
    setAimStickUi({ active: false, dx: 0, dy: 0 });
  }, []);

  const setPausedState = useCallback(
    (next: GameState) => {
      clearActiveInputs();
      gameStateRef.current = next;
      setGameState(next);
      if (next === 'PAUSED') {
        audioManager.pauseMusic();
      } else if (next === 'PLAYING') {
        audioManager.resumeMusic();
      }
    },
    [clearActiveInputs]
  );

  const handleRewardedAdComplete = useCallback(() => {
    const sim = simRef.current;
    const lvl = levelRef.current;
    const totalRows = lvl.rows.length;

    if (adModal.reason === 'bonus_coins') {
      saveManager.recordAdWatched(15);
      setLevelClearAdClaimed(true);
      setAdModal((prev) => ({ ...prev, open: false }));
      audioManager.playNamedSfx('coin');
      pushToast('🪙 +15 BONUS COINS!', '#ffd94d');
      syncHud();
      return;
    }

    saveManager.recordAdWatched(0);

    if (adModal.reason === 'revive') {
      statsRef.current.lives = 1;
      sim.playerRow = sim.respawnRow;
      sim.targetRow = sim.respawnRow;
      sim.playerX = colToX(sim.respawnCol);
      sim.playerY = rowToY(sim.respawnRow, totalRows);
      sim.targetX = sim.playerX;
      sim.targetY = sim.playerY;
      sim.isHopping = false;
      sim.hopProgress = 0;
      sim.inputBuffer = { x: 0, y: 0 };
      sim.invulnerableTimer = 2.6;
      sim.projectiles = sim.projectiles.filter((p) => p.fromPlayer);
      sim.shockwaves.push({
        x: sim.playerX,
        y: sim.playerY,
        radius: 4,
        maxRadius: 68,
        life: 0.55,
        maxLife: 0.55,
        color: '#4dff99',
      });
      spawnParticles(sim.playerX, sim.playerY, 26, 'rgba(77, 255, 153, 0.95)', {
        gravity: -20,
        minV: 45,
        maxV: 145,
        life: 0.7,
      });
      setRevivesUsed((n) => n + 1);
      pushToast('❤️ +1 EXTRA HEART REVIVE!', '#4dff99');
    } else {
      statsRef.current.lives = Math.min(6, statsRef.current.lives + 1);
      sim.invulnerableTimer = Math.max(sim.invulnerableTimer, 1.5);
      sim.shockwaves.push({
        x: sim.playerX,
        y: sim.playerY,
        radius: 4,
        maxRadius: 46,
        life: 0.45,
        maxLife: 0.45,
        color: '#ff8080',
      });
      pushToast('❤️ +1 EXTRA HEART!', '#ff8080');
    }

    clearActiveInputs();
    setAdModal((prev) => ({ ...prev, open: false }));
    gameStateRef.current = 'PLAYING';
    setGameState('PLAYING');
    audioManager.resumeMusic();
    audioManager.playNamedSfx('powerup');
    syncHud();
  }, [adModal.reason, clearActiveInputs, pushToast, spawnParticles, syncHud]);

  // Keyboard bindings
  useEffect(() => {
    const getDirFromCode = (code: string): { x: number; y: number } | null => {
      if (saveManager.matchesAction('ui_left', code) || code === 'ArrowLeft' || code === 'KeyA')
        return { x: -1, y: 0 };
      if (saveManager.matchesAction('ui_right', code) || code === 'ArrowRight' || code === 'KeyD')
        return { x: 1, y: 0 };
      if (saveManager.matchesAction('ui_up', code) || code === 'ArrowUp' || code === 'KeyW')
        return { x: 0, y: -1 };
      if (saveManager.matchesAction('ui_down', code) || code === 'ArrowDown' || code === 'KeyS')
        return { x: 0, y: 1 };
      return null;
    };

    const isFireCode = (code: string) =>
      code === 'Space' || code === 'KeyF' || code === 'KeyJ' || saveManager.matchesAction('ui_accept', code);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (saveManager.matchesAction('ui_cancel', e.code) || e.code === 'Escape') {
        if (gameStateRef.current === 'PLAYING') setPausedState('PAUSED');
        else if (gameStateRef.current === 'PAUSED') setPausedState('PLAYING');
        return;
      }

      if (e.code === 'KeyR' && gameStateRef.current === 'PLAYING') {
        loadLevel(levelRef.current.id, true);
        return;
      }

      if (gameStateRef.current !== 'PLAYING') return;

      if (isFireCode(e.code)) {
        simRef.current.fireKeyHeld = true;
        tryShoot();
        return;
      }

      const dir = getDirFromCode(e.code);
      if (dir) {
        simRef.current.pressedKeys.add(e.code);
        simRef.current.heldDir = dir;
        if (!e.repeat) {
          tryHop(dir.x, dir.y);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isFireCode(e.code)) {
        simRef.current.fireKeyHeld = false;
      }
      simRef.current.pressedKeys.delete(e.code);
      let nextDir = { x: 0, y: 0 };
      for (const k of simRef.current.pressedKeys) {
        const d = getDirFromCode(k);
        if (d) {
          nextDir = d;
          break;
        }
      }
      simRef.current.heldDir = nextDir;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearActiveInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearActiveInputs);
    };
  }, [clearActiveInputs, loadLevel, setPausedState, tryHop, tryShoot]);

  // Main Physics + Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    const playerImg = loadImg('/graphics/player/player_tileset.png');
    const carImgs = [
      loadImg('/graphics/cars/green.png'),
      loadImg('/graphics/cars/red.png'),
      loadImg('/graphics/cars/yellow.png'),
    ];
    const treeImg = loadImg('/graphics/objects/tree1.png');
    const barrierImg = loadImg('/graphics/objects/barrier.png');

    const logCanvas = createLogCanvas();
    const raftCanvas = createRaftCanvas();
    const turtleCanvas = createTurtleCanvas();
    const coinCanvas = createCoinCanvas(false);
    const ghostCoinCanvas = createCoinCanvas(true);
    const specialCoinCanvas = createSpecialCoinCanvas(false);
    const specialGhostCoinCanvas = createSpecialCoinCanvas(true);
    const powerUpCanvases: Record<PowerUpType, HTMLCanvasElement> = {
      speed: createPowerUpCanvas('speed'),
      shield: createPowerUpCanvas('shield'),
      life: createPowerUpCanvas('life'),
      rapid: createPowerUpCanvas('rapid'),
      double: createPowerUpCanvas('double'),
      power: createPowerUpCanvas('power'),
    };
    const enemyCanvases: Record<EnemyType, HTMLCanvasElement> = {
      slime: createEnemyCanvas('slime'),
      beetle: createEnemyCanvas('beetle'),
      spitter: createEnemyCanvas('spitter'),
      hunter: createEnemyCanvas('hunter'),
      sniper: createEnemyCanvas('sniper'),
      guard: createEnemyCanvas('guard'),
      dasher: createEnemyCanvas('dasher'),
      berserker: createEnemyCanvas('berserker'),
      tank: createEnemyCanvas('tank'),
      summoner: createEnemyCanvas('summoner'),
      phantom: createEnemyCanvas('phantom'),
      miniboss: createEnemyCanvas('miniboss'),
      final_boss: createEnemyCanvas('final_boss'),
    };
    const busCanvas = createBusCanvas();
    const racerCanvas = createRacerCanvas();
    const truckCanvas = createTruckCanvas();
    const rockCanvas = createRockCanvas();
    const frogSkinCanvases = {
      emerald: createFrogSkinCanvas('emerald'),
      golden: createFrogSkinCanvas('golden'),
      cyber: createFrogSkinCanvas('cyber'),
    };

    const triggerDeath = (reason: 'car' | 'water') => {
      const sim = simRef.current;
      const lvl = levelRef.current;
      if (sim.invulnerableTimer > 0 || sim.levelTransitioning) return;

      if (reason === 'car' && sim.shieldLeft > 0) {
        sim.shieldLeft -= 1;
        setShieldCount(sim.shieldLeft);
        sim.invulnerableTimer = 1.6;
        audioManager.playNamedSfx('checkpoint');
        audioManager.triggerHaptic(22);
        spawnParticles(sim.playerX, sim.playerY, 16, 'rgba(56, 242, 255, 0.9)', {
          gravity: 40,
          minV: 50,
          maxV: 130,
          life: 0.5,
        });
        pushToast('🛡️ SHIELD ABSORBED HIT!', '#38f2ff');
        return;
      }

      if (reason === 'water') {
        statsRef.current.run_touched_water = true;
        audioManager.playNamedSfx('splash');
        audioManager.playNamedSfx('life_lost');
        audioManager.triggerHaptic(35);
        spawnParticles(sim.playerX, sim.playerY, 14, 'rgba(77,153,255,0.85)', {
          gravity: 100,
          minV: 35,
          maxV: 90,
          life: 0.45,
        });
      } else {
        audioManager.playNamedSfx('collision');
        audioManager.playNamedSfx('life_lost');
        audioManager.triggerHaptic(40);
        spawnParticles(sim.playerX, sim.playerY, 16, 'rgba(255,51,51,0.85)', {
          gravity: 200,
          minV: 50,
          maxV: 150,
          life: 0.6,
        });
        if (saveManager.getData().camera_shake && !saveManager.getData().reduce_motion) {
          sim.shakeTimer = 0.16;
        }
      }

      sim.flashTimer = 0.45;
      sim.levelDeaths += 1;
      statsRef.current.lives -= 1;
      statsRef.current.combo = 0;
      statsRef.current.run_deaths += 1;
      statsRef.current.total_deaths += 1;

      if (statsRef.current.lives <= 0) {
        audioManager.playNamedSfx('game_over');
        saveManager.updateBestScore(statsRef.current.score);
        saveManager.incrementGamesPlayed();
        saveManager.updateTotalCrossings(statsRef.current.total_crossings);
        saveManager.updateTotalDeaths(statsRef.current.total_deaths);
        saveManager.updateTotalTiles(statsRef.current.total_tiles);
        gameStateRef.current = 'GAME_OVER';
        setGameState('GAME_OVER');
      } else {
        const totalRows = lvl.rows.length;
        sim.playerRow = sim.respawnRow;
        sim.targetRow = sim.respawnRow;
        sim.playerX = colToX(sim.respawnCol);
        sim.playerY = rowToY(sim.respawnRow, totalRows);
        sim.targetX = sim.playerX;
        sim.targetY = sim.playerY;
        sim.isHopping = false;
        sim.hopProgress = 0;
        sim.inputBuffer = { x: 0, y: 0 };
        sim.invulnerableTimer = 1.4;
      }

      updateMissionAndAchievements();
    };

    const triggerLevelComplete = () => {
      const sim = simRef.current;
      const lvl = levelRef.current;
      if (sim.levelTransitioning || gameStateRef.current !== 'PLAYING') return;

      sim.levelTransitioning = true;
      spawnParticles(sim.playerX, sim.playerY, 22, 'rgba(255,230,51,0.9)', {
        gravity: -40,
        minV: 60,
        maxV: 180,
        life: 0.85,
        sizeMin: 2,
        sizeMax: 5,
      });

      const s = statsRef.current;
      s.combo += 1;
      s.run_crossings += 1;
      s.total_crossings += 1;
      if (s.combo > s.max_combo) s.max_combo = s.combo;

      const timeSec = Number(sim.levelTime.toFixed(1));
      s.run_goal_times.push(timeSec);

      const ownedCoins = saveManager.getLevelProgress(lvl.id)?.collectedCoins.length ?? 0;
      const coinsTowardObj = Math.max(sim.collectedCoinIdsInRun.length, ownedCoins);
      const coinGoalMet = coinsTowardObj >= lvl.coinObjective;
      const bonusChallengeMet = sim.levelDeaths === 0 || timeSec <= lvl.parTime;
      const stars = coinGoalMet ? (bonusChallengeMet ? 3 : 2) : 1;

      if (sim.levelDeaths === 0) {
        s.run_levels_flawless += 1;
        s.flawless_levels += 1;
        s.run_perfect_crossings += 1;
      }

      const completionScore = 250 + stars * 100 + Math.max(0, Math.round((lvl.parTime - timeSec) * 10));
      s.score += completionScore;
      sim.levelScore += completionScore;

      s.xp += 25 + stars * 10;
      while (s.xp >= xpNeededForLevel(s.xp_level)) {
        s.xp -= xpNeededForLevel(s.xp_level);
        s.xp_level += 1;
      }

      const rewards = saveManager.recordLevelCompletion(
        lvl.id,
        stars,
        timeSec,
        sim.levelScore,
        sim.collectedCoinIdsInRun,
        lvl.firstClearBonus,
        sim.levelDeaths === 0
      );

      saveManager.updateBestScore(s.score);
      saveManager.updateTotalCrossings(s.total_crossings);
      saveManager.updateTotalTiles(s.total_tiles);
      saveManager.updateFlawlessLevels(s.flawless_levels);

      updateMissionAndAchievements();

      setLevelSummary({
        levelId: lvl.id,
        levelName: lvl.name,
        stars,
        timeSec,
        score: sim.levelScore,
        coinGoalMet,
        bonusChallengeMet,
        coinObjective: lvl.coinObjective,
        coinsTowardObj,
        parTime: lvl.parTime,
        rewards: {
          ...rewards,
          newCoinsEarned: Math.max(rewards.newCoinsEarned, sim.collectedCoinIdsInRun.length),
        },
      });

      const cw = canvasRef.current?.width ?? 1280;
      const ch = canvasRef.current?.height ?? 720;

      if (lvl.id >= TOTAL_LEVELS) {
        audioManager.playNamedSfx('victory');
        audioManager.setMusicMode('victory');
        spawnFireworks(cw * 0.5, ch * 0.28);
        spawnFireworks(cw * 0.3, ch * 0.42);
        spawnFireworks(cw * 0.7, ch * 0.42);
        gameStateRef.current = 'VICTORY';
        setGameState('VICTORY');
      } else {
        audioManager.playNamedSfx('level_complete');
        if (rewards.unlockedNextLevel) {
          audioManager.playNamedSfx('unlock');
        }
        if (stars === 3) spawnFireworks(cw * 0.5, ch * 0.3);
        gameStateRef.current = 'LEVEL_COMPLETE';
        setGameState('LEVEL_COMPLETE');
      }
    };

    const isWorldPosSolid = (wx: number, wy: number, totalRows: number): boolean => {
      const r = Math.max(0, Math.min(totalRows - 1, Math.round(wy / CELL_SIZE + totalRows / 2 - 0.5)));
      const c = xToNearestCol(wx);
      const rowDef = levelRef.current.rows[r];
      if (!rowDef) return true;
      if (rowDef.kind === 'goal' && !rowDef.goalCols.includes(c)) return true;
      if (rowDef.kind === 'safe' && rowDef.obstacles?.some((o) => o.col === c)) return true;
      return false;
    };

    let raf = 0;
    let last = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const sim = simRef.current;
      const lvl = levelRef.current;
      const totalRows = lvl.rows.length;
      const tc = saveManager.getData().touch_controls;

      if (gameStateRef.current === 'PLAYING') {
        sim.levelTime += dt;
        statsRef.current.run_time += dt;
        if (sim.speedBoostTimer > 0) sim.speedBoostTimer = Math.max(0, sim.speedBoostTimer - dt);
        if (sim.rapidFireTimer > 0) sim.rapidFireTimer = Math.max(0, sim.rapidFireTimer - dt);
        if (sim.doubleShotTimer > 0) sim.doubleShotTimer = Math.max(0, sim.doubleShotTimer - dt);
        if (sim.shootCooldown > 0) sim.shootCooldown = Math.max(0, sim.shootCooldown - dt);
        if (sim.shootRecoilTimer > 0) sim.shootRecoilTimer = Math.max(0, sim.shootRecoilTimer - dt);
        if (sim.levelBannerTimer > 0) sim.levelBannerTimer = Math.max(0, sim.levelBannerTimer - dt);
        if (sim.nearTrafficCooldown > 0) sim.nearTrafficCooldown = Math.max(0, sim.nearTrafficCooldown - dt);
        if (sim.killStreakTimer > 0) {
          sim.killStreakTimer = Math.max(0, sim.killStreakTimer - dt);
          if (sim.killStreakTimer <= 0) sim.killStreak = 0;
        }

        if ((fireStateRef.current.holding || sim.fireKeyHeld) && sim.shootCooldown <= 0) {
          tryShoot();
        }

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          setSpeedBoostLeft(Math.ceil(sim.speedBoostTimer));
          const activeBoss = sim.enemies.find(
            (e) => !e.dead && (e.type === 'miniboss' || e.type === 'final_boss')
          );
          const weaponLabel =
            sim.powerAmmo > 0
              ? 'POWER BLAST'
              : sim.doubleShotTimer > 0
              ? 'DOUBLE SHOT'
              : sim.rapidFireTimer > 0
              ? 'RAPID FIRE'
              : 'BLASTER';
          setCombatHud({
            cooldownRatio: sim.shootCooldownMax > 0 ? sim.shootCooldown / sim.shootCooldownMax : 0,
            weaponLabel,
            powerAmmo: sim.powerAmmo,
            rapidLeft: Math.ceil(sim.rapidFireTimer),
            doubleLeft: Math.ceil(sim.doubleShotTimer),
            boss: activeBoss
              ? { name: activeBoss.label, hp: activeBoss.hp, maxHp: activeBoss.maxHp, phase: activeBoss.phase }
              : null,
          });
          if (sim.levelBannerTimer <= 0) {
            setLevelBanner((prev) => (prev ? null : prev));
          }
          syncHud();
        }

        // Gamepad polling (left stick 360° analog or hop, right stick / A button to shoot)
        if (navigator.getGamepads) {
          const gp = navigator.getGamepads()?.[0];
          if (gp) {
            const axX = gp.axes[0] ?? 0;
            const axY = gp.axes[1] ?? 0;
            if ((Math.abs(axX) > 0.45 || Math.abs(axY) > 0.45) && !sim.isHopping && joyStateRef.current.pointerId === null) {
              if (Math.abs(axX) >= Math.abs(axY)) tryHop(Math.sign(axX), 0);
              else tryHop(0, Math.sign(axY));
            }
            const rx = gp.axes[2] ?? 0;
            const ry = gp.axes[3] ?? 0;
            if (Math.hypot(rx, ry) > 0.45) {
              tryShoot(Math.atan2(ry, rx));
            } else if (gp.buttons[0]?.pressed || gp.buttons[2]?.pressed || gp.buttons[7]?.pressed) {
              tryShoot();
            }
          }
        }

        if (sim.invulnerableTimer > 0) sim.invulnerableTimer = Math.max(0, sim.invulnerableTimer - dt);
        if (sim.flashTimer > 0) sim.flashTimer = Math.max(0, sim.flashTimer - dt);
        if (sim.shakeTimer > 0) {
          sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
          sim.shakeX = (Math.random() - 0.5) * 8;
          sim.shakeY = (Math.random() - 0.5) * 6;
        } else {
          sim.shakeX = 0;
          sim.shakeY = 0;
        }

        // Hop speed boost from Frog Shop + temporary speed power-up + user move speed scale
        const swiftLvl = saveManager.getData().upgrades.swiftHopper;
        const speedBoostMult = sim.speedBoostTimer > 0 ? 1.35 : 1.0;
        const hopTilesPerSec =
          BASE_HOP_SPEED * (1 + swiftLvl * 0.15) * speedBoostMult * tc.move_speed_scale;

        // 360° Analog Virtual Joystick free movement
        const joyMag = Math.hypot(joyStateRef.current.vecX, joyStateRef.current.vecY);
        if (joyMag > 0.14 && !sim.levelTransitioning) {
          sim.isHopping = false;
          const analogSpeed =
            Math.min(1.4, joyMag * tc.joystick_sensitivity) *
            (BASE_HOP_SPEED * CELL_SIZE * 0.48) *
            (1 + swiftLvl * 0.12) *
            speedBoostMult *
            tc.move_speed_scale;
          const vx = (joyStateRef.current.vecX / joyMag) * analogSpeed;
          const vy = (joyStateRef.current.vecY / joyMag) * analogSpeed;

          const candX = clampArenaX(sim.playerX + vx * dt);
          if (!isWorldPosSolid(candX, sim.playerY, totalRows)) {
            sim.playerX = candX;
          }
          const candY = clampArenaY(sim.playerY + vy * dt, totalRows);
          if (!isWorldPosSolid(sim.playerX, candY, totalRows)) {
            sim.playerY = candY;
          }

          const prevRow = sim.playerRow;
          sim.playerRow = Math.max(
            0,
            Math.min(totalRows - 1, Math.round(sim.playerY / CELL_SIZE + totalRows / 2 - 0.5))
          );
          sim.animTimer += dt * 10;
          sim.animFrame = Math.floor(sim.animTimer) % 4;

          if (!fireStateRef.current.aiming) {
            sim.aimAngle = Math.atan2(vy, vx);
          }
          if (Math.abs(vx) >= Math.abs(vy)) {
            sim.facing = vx >= 0 ? 'right' : 'left';
          } else {
            sim.facing = vy >= 0 ? 'down' : 'up';
          }

          const curRowDef = lvl.rows[sim.playerRow];
          if (
            sim.playerRow < prevRow &&
            (curRowDef.kind === 'road' || curRowDef.kind === 'river') &&
            !sim.crossedRows.has(sim.playerRow)
          ) {
            sim.crossedRows.add(sim.playerRow);
            saveManager.recordLaneCrossed(curRowDef.kind);
            audioManager.playNamedSfx('crossing');
            sim.levelScore += 25;
            statsRef.current.score += 25;
            updateMissionAndAchievements();
          }

          if (curRowDef.kind === 'safe' && curRowDef.checkpoint && sim.respawnRow > sim.playerRow) {
            sim.respawnRow = sim.playerRow;
            sim.respawnCol = xToNearestCol(sim.playerX);
            audioManager.playNamedSfx('checkpoint');
            pushToast('CHECKPOINT SAVED!', '#ffd94d');
          }
          if (curRowDef.kind === 'goal' && curRowDef.goalCols.includes(xToNearestCol(sim.playerX))) {
            triggerLevelComplete();
          }
        } else if (sim.isHopping) {
          // Player grid hopping movement
          sim.animTimer += dt * 12;
          sim.animFrame = Math.floor(sim.animTimer) % 4;
          const dx = sim.targetX - sim.playerX;
          const dy = sim.targetY - sim.playerY;
          const dist = Math.hypot(dx, dy);
          const step = hopTilesPerSec * CELL_SIZE * dt;

          if (dist <= step) {
            const prevRow = sim.playerRow;
            sim.playerX = sim.targetX;
            sim.playerY = sim.targetY;
            sim.playerRow = sim.targetRow;
            sim.isHopping = false;
            sim.hopProgress = 1;
            audioManager.playNamedSfx('land');

            const landedRow = lvl.rows[sim.playerRow];

            // Record unique road / river lanes crossed upward
            if (
              sim.playerRow < prevRow &&
              (landedRow.kind === 'road' || landedRow.kind === 'river') &&
              !sim.crossedRows.has(sim.playerRow)
            ) {
              sim.crossedRows.add(sim.playerRow);
              saveManager.recordLaneCrossed(landedRow.kind);
              audioManager.playNamedSfx('crossing');
              sim.levelScore += 25;
              statsRef.current.score += 25;
              updateMissionAndAchievements();
            }

            if (landedRow.kind === 'river') {
              spawnParticles(sim.playerX, sim.playerY, 6, 'rgba(135, 215, 255, 0.7)', {
                gravity: 10,
                minV: 15,
                maxV: 45,
                life: 0.32,
                sizeMin: 1.5,
                sizeMax: 2.5,
              });
            }

            // Check checkpoint on landing
            if (landedRow.kind === 'safe' && landedRow.checkpoint && sim.respawnRow > sim.playerRow) {
              sim.respawnRow = sim.playerRow;
              sim.respawnCol = xToNearestCol(sim.playerX);
              audioManager.playNamedSfx('checkpoint');
              spawnParticles(sim.playerX, sim.playerY, 14, 'rgba(255,217,77,0.9)', {
                gravity: -30,
                minV: 30,
                maxV: 85,
                life: 0.55,
              });
              pushToast('CHECKPOINT SAVED!', '#ffd94d');
            }

            // Check goal on landing
            if (landedRow.kind === 'goal') {
              triggerLevelComplete();
            } else if (sim.inputBuffer.x !== 0 || sim.inputBuffer.y !== 0) {
              const bx = sim.inputBuffer.x;
              const by = sim.inputBuffer.y;
              sim.inputBuffer = { x: 0, y: 0 };
              tryHop(bx, by);
            }
          } else {
            sim.playerX += (dx / dist) * step;
            sim.playerY += (dy / dist) * step;
            if (sim.hopTotal > 0) {
              sim.hopProgress = Math.min(1, sim.hopProgress + step / sim.hopTotal);
            }
          }
        } else {
          sim.animFrame = 0;
          if (sim.heldDir.x !== 0 || sim.heldDir.y !== 0) {
            tryHop(sim.heldDir.x, sim.heldDir.y);
          }
        }

        // Sync deterministic vehicles & river platforms at sim.levelTime
        const nextVehicles: VehicleEntity[] = [];
        const nextPlatforms: PlatformEntity[] = [];
        for (let r = 0; r < totalRows; r++) {
          const rowDef = lvl.rows[r];
          const ry = rowToY(r, totalRows);
          if (rowDef.kind === 'road') {
            for (const v of getVehiclesAtTime(rowDef, r, sim.levelTime)) {
              nextVehicles.push({
                id: r * 16 + v.index,
                rowIndex: r,
                x: v.x,
                y: ry,
                dir: v.dir,
                speed: v.speed,
                type: v.type,
                colorIdx: (r * 7 + v.index) % 3,
              });
              if (
                sim.nearTrafficCooldown <= 0 &&
                Math.abs(ry - sim.playerY) <= CELL_SIZE * 1.1 &&
                Math.abs(v.x - sim.playerX) < 36
              ) {
                sim.nearTrafficCooldown = 0.85;
                audioManager.playNamedSfx('traffic');
              }
              if (isPlayerHitByVehicle(sim.playerX, sim.playerY, v.x, ry, v.type)) {
                triggerDeath('car');
              }
            }
          } else if (rowDef.kind === 'river') {
            for (const p of getPlatformsAtTime(rowDef, r, sim.levelTime)) {
              nextPlatforms.push({
                id: r * 16 + p.index,
                rowIndex: r,
                x: p.x,
                y: ry,
                dir: p.dir,
                speed: p.speed,
                width: p.width,
                type: p.type,
                warning: p.warning,
                submerged: p.submerged,
              });
            }
          }
        }
        sim.vehicles = nextVehicles;
        sim.platforms = nextPlatforms;

        // River riding & immediate water death check when stationary on river row
        if (!sim.isHopping && !sim.levelTransitioning) {
          const curRowDef = lvl.rows[sim.playerRow];
          if (curRowDef && curRowDef.kind === 'river') {
            sim.riverAmbienceTimer += dt;
            if (sim.riverAmbienceTimer >= 1.2) {
              sim.riverAmbienceTimer = 0;
              audioManager.playRiverAmbienceTick();
            }
            const rowPlats = getPlatformsAtTime(curRowDef, sim.playerRow, sim.levelTime);
            const riding = findSupportingPlatform(sim.playerX, rowPlats);
            if (riding) {
              sim.playerX += riding.dir * riding.speed * dt;
              sim.targetX = sim.playerX;
              if (sim.playerX < -WORLD_WIDTH / 2 - 4 || sim.playerX > WORLD_WIDTH / 2 + 4) {
                triggerDeath('water');
              }
            } else {
              triggerDeath('water');
            }
          }
        }

        // Enemy AI Update (Patrol, Detect, Chase, Dodge, Defend, Aim, Attack, Summon, Multi-Phase Bosses)
        for (let ei = sim.enemies.length - 1; ei >= 0; ei--) {
          const e = sim.enemies[ei];
          if (e.dead) {
            e.deathTimer -= dt;
            if (e.deathTimer <= 0) sim.enemies.splice(ei, 1);
            continue;
          }

          const arch = ENEMY_ARCHETYPES[e.type];
          if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
          if (e.dodgeCooldownTimer > 0) e.dodgeCooldownTimer = Math.max(0, e.dodgeCooldownTimer - dt);
          if (e.attackCooldownTimer > 0) e.attackCooldownTimer = Math.max(0, e.attackCooldownTimer - dt);

          // Boss multi-phase progression + shockwave & announcement
          if (e.type === 'final_boss') {
            const hpPct = e.hp / e.maxHp;
            e.phase = hpPct <= 0.34 ? 3 : hpPct <= 0.67 ? 2 : 1;
            const announced = sim.bossPhaseAnnounced[e.id] ?? 1;
            if (e.phase > announced) {
              sim.bossPhaseAnnounced[e.id] = e.phase;
              audioManager.playNamedSfx('boss_intro');
              sim.shockwaves.push({
                x: e.x,
                y: e.y,
                radius: 6,
                maxRadius: 90,
                life: 0.6,
                maxLife: 0.6,
                color: e.phase === 3 ? '#ef4444' : '#f59e0b',
              });
              pushToast(
                e.phase === 3 ? '🔥 CROAKZILLA FINAL RAGE!' : '⚡ CROAKZILLA PHASE 2!',
                '#ef4444'
              );
            }
          } else if (e.type === 'miniboss') {
            e.phase = e.hp <= e.maxHp * 0.5 ? 2 : 1;
            const announced = sim.bossPhaseAnnounced[e.id] ?? 1;
            if (e.phase > announced) {
              sim.bossPhaseAnnounced[e.id] = e.phase;
              audioManager.playNamedSfx('boss_intro');
              sim.shockwaves.push({
                x: e.x,
                y: e.y,
                radius: 5,
                maxRadius: 65,
                life: 0.5,
                maxLife: 0.5,
                color: '#f59e0b',
              });
              pushToast(`💢 ${e.label} ENRAGED!`, '#f59e0b');
            }
          }

          // Shield cycles (Defend state)
          if (arch.canShield) {
            e.shieldCycleTimer += dt;
            const cycle = e.shieldCycleTimer % 5.0;
            e.shieldActive = cycle >= 2.8 && cycle <= 4.3;
          }

          const dxP = sim.playerX - e.x;
          const dyP = sim.playerY - e.y;
          const distP = Math.hypot(dxP, dyP);

          if (distP <= arch.detectRange && !e.detectPlayed) {
            e.detectPlayed = true;
            e.state = 'detect';
            audioManager.playNamedSfx('enemy_detect');
            sim.worldPopups.push({
              x: e.x,
              y: e.y - e.radius - 8,
              text: '!',
              color: '#facc15',
              life: 0.55,
              maxLife: 0.55,
            });
          }

          // Dodge incoming player projectile
          let dodging = false;
          if (arch.canDodge && e.dodgeCooldownTimer <= 0) {
            for (const pr of sim.projectiles) {
              if (!pr.fromPlayer) continue;
              const pd = Math.hypot(pr.x - e.x, pr.y - e.y);
              if (pd < 44) {
                e.state = 'dodge';
                e.dodgeCooldownTimer = e.type === 'final_boss' ? 2.4 : 1.9;
                const dodgeDir = pr.x >= e.x ? -1 : 1;
                spawnParticles(e.x, e.y, 7, 'rgba(56, 242, 255, 0.8)', {
                  gravity: 0,
                  minV: 15,
                  maxV: 50,
                  life: 0.3,
                });
                e.x = clampArenaX(e.x + dodgeDir * 24);
                e.dir = dodgeDir as 1 | -1;
                dodging = true;
                break;
              }
            }
          }

          const enragedBerserker = e.type === 'berserker' && e.hp <= e.maxHp * 0.55;
          if (!dodging) {
            if (e.shieldActive) {
              e.state = 'defend';
            } else if (arch.canChase && distP <= arch.detectRange && distP > 14) {
              e.state = 'chase';
              const step = e.speed * (enragedBerserker ? 1.32 : 1) * dt;
              const nx = clampArenaX(e.x + (dxP / distP) * step);
              const ny = clampArenaY(e.y + (dyP / distP) * step * 0.65, totalRows);
              if (!isWorldPosSolid(nx, e.y, totalRows)) e.x = nx;
              if (!isWorldPosSolid(e.x, ny, totalRows)) e.y = ny;
              e.dir = dxP >= 0 ? 1 : -1;
            } else {
              e.state = 'patrol';
              const spdMult = e.type === 'final_boss' ? 1 + (e.phase - 1) * 0.25 : enragedBerserker ? 1.25 : 1;
              e.x += e.dir * e.speed * spdMult * dt;
              if (e.x <= e.minX) {
                e.x = e.minX;
                e.dir = 1;
              } else if (e.x >= e.maxX) {
                e.x = e.maxX;
                e.dir = -1;
              }
            }
          }

          // Attack / Shoot / Summon
          if (arch.canShoot && distP <= arch.attackRange) {
            if (e.attackCooldownTimer <= 0.38 && e.attackCooldownTimer > 0) {
              e.state = 'aim';
            }
            if (e.attackCooldownTimer <= 0) {
              e.state = 'attack';
              const baseAng = Math.atan2(dyP, dxP);
              const spawnEnemyOrb = (ang: number, spd: number, isBoss = false, offsetSide = 0) => {
                const perpX = -Math.sin(ang) * offsetSide;
                const perpY = Math.cos(ang) * offsetSide;
                sim.projectiles.push({
                  id: sim.nextProjId++,
                  fromPlayer: false,
                  type: isBoss ? 'boss_orb' : 'enemy_bolt',
                  x: e.x + perpX,
                  y: e.y + perpY,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  damage: 1,
                  piercing: false,
                  life: 2.6,
                  radius: isBoss ? 4.5 : 3.2,
                  hitIds: new Set<string>(),
                });
              };

              if (e.type === 'final_boss') {
                e.attackCooldownTimer = e.phase === 3 ? 1.05 : e.phase === 2 ? 1.25 : 1.5;
                audioManager.playNamedSfx('boss_attack');
                if (e.phase === 1) {
                  [-0.28, 0, 0.28].forEach((off) => spawnEnemyOrb(baseAng + off, 118, true));
                } else if (e.phase === 2) {
                  [-0.36, -0.12, 0.12, 0.36].forEach((off) => spawnEnemyOrb(baseAng + off, 132, true));
                } else {
                  for (let k = 0; k < 6; k++) {
                    spawnEnemyOrb(baseAng + (k * Math.PI * 2) / 6, 128, true);
                  }
                }
                if (e.phase >= 2 && e.summonedCount < 2) {
                  e.summonedCount += 1;
                  const minion = createRuntimeEnemy(
                    { id: `${e.id}_m${e.summonedCount}`, type: 'slime', rowIndex: e.rowIndex, col: xToNearestCol(e.x) },
                    totalRows,
                    lvl.id
                  );
                  minion.isSummoned = true;
                  minion.coinReward = 0;
                  minion.x = clampArenaX(e.x + (e.summonedCount === 1 ? -28 : 28));
                  sim.enemies.push(minion);
                }
              } else if (e.type === 'miniboss') {
                e.attackCooldownTimer = e.phase === 2 ? 1.35 : 1.75;
                audioManager.playNamedSfx('boss_attack');
                [-0.25, 0, 0.25].forEach((off) => spawnEnemyOrb(baseAng + off, arch.projectileSpeed, true));
              } else if (e.type === 'tank') {
                e.attackCooldownTimer = arch.attackCooldown;
                audioManager.playNamedSfx('enemy_attack');
                spawnEnemyOrb(baseAng, arch.projectileSpeed, false, -5);
                spawnEnemyOrb(baseAng, arch.projectileSpeed, false, 5);
              } else if (e.type === 'summoner' && e.summonedCount < 2) {
                e.attackCooldownTimer = arch.attackCooldown;
                e.summonedCount += 1;
                audioManager.playNamedSfx('enemy_attack');
                const minion = createRuntimeEnemy(
                  { id: `${e.id}_m${e.summonedCount}`, type: 'slime', rowIndex: e.rowIndex, col: xToNearestCol(e.x) },
                  totalRows,
                  lvl.id
                );
                minion.isSummoned = true;
                minion.coinReward = 0;
                minion.x = clampArenaX(e.x + (e.dir > 0 ? 18 : -18));
                sim.enemies.push(minion);
                sim.shockwaves.push({
                  x: minion.x,
                  y: minion.y,
                  radius: 2,
                  maxRadius: 24,
                  life: 0.35,
                  maxLife: 0.35,
                  color: '#c084fc',
                });
              } else {
                e.attackCooldownTimer = arch.attackCooldown;
                audioManager.playNamedSfx('enemy_attack');
                spawnEnemyOrb(baseAng, arch.projectileSpeed, false);
              }
            }
          }

          // Contact hazard with player
          if (Math.hypot(sim.playerX - e.x, sim.playerY - e.y) <= e.radius + 7.5) {
            triggerDeath('car');
          }
        }

        // Update Projectiles & Collisions
        for (let pi = sim.projectiles.length - 1; pi >= 0; pi--) {
          const pr = sim.projectiles[pi];
          pr.life -= dt;
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;

          if (
            pr.life <= 0 ||
            pr.x < -WORLD_WIDTH / 2 - 20 ||
            pr.x > WORLD_WIDTH / 2 + 20 ||
            pr.y < -totalRows * CELL_SIZE ||
            pr.y > totalRows * CELL_SIZE
          ) {
            sim.projectiles.splice(pi, 1);
            continue;
          }

          if (pr.fromPlayer) {
            let consumed = false;
            for (const e of sim.enemies) {
              if (e.dead || pr.hitIds.has(e.id)) continue;
              if (Math.hypot(pr.x - e.x, pr.y - e.y) <= e.radius + pr.radius + 2) {
                pr.hitIds.add(e.id);
                if (e.shieldActive && !pr.piercing) {
                  audioManager.playNamedSfx('click');
                  sim.worldPopups.push({
                    x: e.x,
                    y: e.y - e.radius - 6,
                    text: 'SHIELD!',
                    color: '#38f2ff',
                    life: 0.5,
                    maxLife: 0.5,
                  });
                  spawnParticles(pr.x, pr.y, 6, 'rgba(56, 242, 255, 0.9)', {
                    gravity: 0,
                    minV: 20,
                    maxV: 60,
                    life: 0.25,
                  });
                  consumed = true;
                  break;
                }

                e.hp -= pr.damage;
                e.hitFlashTimer = 0.14;
                e.state = 'hit';
                audioManager.playNamedSfx('hit_enemy');
                sim.worldPopups.push({
                  x: e.x + (Math.random() - 0.5) * 6,
                  y: e.y - e.radius - 5,
                  text: pr.damage >= 3 ? `-${pr.damage} CRIT!` : `-${pr.damage}`,
                  color: pr.damage >= 3 ? '#f472b6' : '#fef08a',
                  life: 0.5,
                  maxLife: 0.5,
                });
                spawnParticles(pr.x, pr.y, 8, 'rgba(255, 217, 77, 0.95)', {
                  gravity: 30,
                  minV: 30,
                  maxV: 85,
                  life: 0.35,
                });

                if (e.hp <= 0) {
                  e.dead = true;
                  e.state = 'die';
                  e.deathTimer = 0.32;
                  const isBoss = e.type === 'miniboss' || e.type === 'final_boss';
                  audioManager.playNamedSfx(isBoss ? 'boss_defeat' : 'enemy_death');
                  sim.killStreak += 1;
                  sim.killStreakTimer = 3.5;
                  const streakBonus = sim.killStreak >= 2 ? sim.killStreak * 30 : 0;

                  sim.shockwaves.push({
                    x: e.x,
                    y: e.y,
                    radius: 4,
                    maxRadius: isBoss ? 80 : 32,
                    life: isBoss ? 0.65 : 0.38,
                    maxLife: isBoss ? 0.65 : 0.38,
                    color: isBoss ? '#facc15' : '#f43f5e',
                  });

                  if (isBoss) {
                    audioManager.playNamedSfx('explosion');
                    audioManager.triggerHaptic(32);
                    if (saveManager.getData().camera_shake && !saveManager.getData().reduce_motion) {
                      sim.shakeTimer = 0.28;
                    }
                  }
                  spawnParticles(
                    e.x,
                    e.y,
                    isBoss ? 34 : 18,
                    isBoss ? 'rgba(250, 204, 21, 0.95)' : 'rgba(244, 63, 94, 0.95)',
                    { gravity: 80, minV: 45, maxV: isBoss ? 180 : 120, life: isBoss ? 0.85 : 0.55 }
                  );

                  // Bosses & elite enemies drop bonus combat/heart pickups
                  const isElite =
                    e.type === 'tank' ||
                    e.type === 'berserker' ||
                    e.type === 'guard' ||
                    e.type === 'summoner' ||
                    e.type === 'phantom';
                  if ((isBoss || (isElite && Math.random() < 0.38)) && !e.isSummoned) {
                    const dropPool: PowerUpType[] = isBoss
                      ? ['life', 'power']
                      : ['rapid', 'double', 'power', 'life'];
                    const dropType = dropPool[Math.floor(Math.random() * dropPool.length)];
                    sim.powerUps.push({
                      id: `drop_${e.id}_${sim.nextProjId++}`,
                      rowIndex: e.rowIndex,
                      col: xToNearestCol(e.x),
                      x: e.x,
                      y: e.y,
                      baseY: e.y,
                      bobOffset: 0,
                      type: dropType,
                      collected: false,
                    });
                  }

                  const earnedCoins = saveManager.claimEnemyReward(
                    lvl.id,
                    e.id,
                    e.coinReward,
                    e.isSummoned
                  );
                  sim.levelScore += e.scoreReward + streakBonus;
                  statsRef.current.score += e.scoreReward + streakBonus;
                  if (earnedCoins > 0) {
                    statsRef.current.run_coins += earnedCoins;
                    pushToast(
                      isBoss
                        ? `💥 ${e.label} DEFEATED! +${earnedCoins}🪙`
                        : sim.killStreak >= 2
                        ? `🔥 ${sim.killStreak}x STREAK! +${e.scoreReward + streakBonus} • +${earnedCoins}🪙`
                        : `💥 +${e.scoreReward} • +${earnedCoins}🪙`,
                      isBoss ? '#ffd94d' : '#66ffbf'
                    );
                  } else {
                    pushToast(
                      sim.killStreak >= 2
                        ? `🔥 ${sim.killStreak}x STREAK! +${e.scoreReward + streakBonus}`
                        : `💥 +${e.scoreReward}`,
                      '#66ffbf'
                    );
                  }
                  updateMissionAndAchievements();
                }

                if (!pr.piercing) {
                  consumed = true;
                  break;
                }
              }
            }
            if (consumed) {
              sim.projectiles.splice(pi, 1);
            }
          } else {
            // Enemy projectile vs Player (only hurts player, never enemies)
            if (Math.hypot(pr.x - sim.playerX, pr.y - sim.playerY) <= pr.radius + 7) {
              sim.projectiles.splice(pi, 1);
              triggerDeath('car');
            }
          }
        }

        // Power-up pickups
        for (const p of sim.powerUps) {
          if (p.collected) continue;
          p.bobOffset += dt * 4.5;
          p.y = p.baseY + Math.sin(p.bobOffset) * 2.5;
          if (Math.hypot(p.x - sim.playerX, p.y - sim.playerY) <= 18) {
            p.collected = true;
            audioManager.playNamedSfx('powerup');
            audioManager.triggerHaptic(16);
            spawnParticles(p.x, p.y, 16, 'rgba(56, 242, 255, 0.95)', {
              gravity: -20,
              minV: 35,
              maxV: 95,
              life: 0.55,
            });
            if (p.type === 'speed') {
              sim.speedBoostTimer = 6.0;
              setSpeedBoostLeft(6);
              pushToast('⚡ SPEED BOOST (6s)!', '#38f2ff');
            } else if (p.type === 'shield') {
              sim.shieldLeft += 1;
              setShieldCount(sim.shieldLeft);
              pushToast('🛡️ +1 SHIELD!', '#66ffbf');
            } else if (p.type === 'life') {
              statsRef.current.lives = Math.min(6, statsRef.current.lives + 1);
              pushToast('❤️ +1 EXTRA LIFE!', '#ff8080');
            } else if (p.type === 'rapid') {
              sim.rapidFireTimer = 9.0;
              pushToast('🔥 RAPID FIRE (9s)!', '#fbbf24');
            } else if (p.type === 'double') {
              sim.doubleShotTimer = 11.0;
              pushToast('♊ DOUBLE SHOT (11s)!', '#c084fc');
            } else {
              sim.powerAmmo += 12;
              pushToast('💥 POWER BLAST +12 AMMO!', '#f472b6');
            }
            saveManager.recordPowerUpCollected();
            updateMissionAndAchievements();
          }
        }

        // Coin pickup (with Coin Magnet upgrade radius)
        const magnetBonus = saveManager.getData().upgrades.coinMagnet * 10;
        const pickupRadius = 14 + magnetBonus;
        for (const c of sim.coins) {
          if (c.collected) continue;
          c.bobOffset += dt * 4;
          c.y = c.baseY + Math.sin(c.bobOffset) * 2.5;

          if (Math.hypot(c.x - sim.playerX, c.y - sim.playerY) <= pickupRadius) {
            c.collected = true;
            const isSpecial = Boolean(c.special);
            audioManager.playNamedSfx(isSpecial ? 'special_coin' : 'coin');
            const earnedCoins = !c.alreadyClaimed
              ? saveManager.collectLevelCoin(lvl.id, c.id, isSpecial)
              : 0;
            const isNewCoin = earnedCoins > 0;
            spawnParticles(
              c.x,
              c.y,
              isSpecial ? 22 : 16,
              isNewCoin
                ? isSpecial
                  ? 'rgba(244, 114, 182, 1)'
                  : 'rgba(255,217,64,1)'
                : 'rgba(180,200,230,0.8)',
              { gravity: 20, minV: 30, maxV: 95, life: 0.55, sizeMin: 1.5, sizeMax: 3.2 }
            );
            if (isNewCoin) {
              sim.coinStreak += 1;
              const bonusPts = (isSpecial ? 75 : 25) + 25 * (sim.coinStreak - 1);
              sim.levelScore += bonusPts;
              statsRef.current.score += bonusPts;
              sim.collectedCoinIdsInRun.push(c.id);
              statsRef.current.run_coins += earnedCoins;
              setRunCoinCount(
                saveManager.getLevelProgress(lvl.id)?.collectedCoins.length ??
                  sim.collectedCoinIdsInRun.length
              );
              pushToast(
                isSpecial ? `🌟 +${earnedCoins} STAR COIN!` : '+1 COIN!',
                isSpecial ? '#f472b6' : '#ffd94d'
              );
            } else {
              sim.levelScore += 25;
              statsRef.current.score += 25;
              pushToast('ALREADY CLAIMED', '#99b3ff');
            }
            updateMissionAndAchievements();
          }
        }
      }

      // Particles update
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          sim.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Shockwaves & Floating world combat popups update
      for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
        const sw = sim.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          sim.shockwaves.splice(i, 1);
          continue;
        }
        const t = 1 - sw.life / sw.maxLife;
        sw.radius = sw.maxRadius * t;
      }
      for (let i = sim.worldPopups.length - 1; i >= 0; i--) {
        const wp = sim.worldPopups[i];
        wp.life -= dt;
        wp.y -= 16 * dt;
        if (wp.life <= 0) sim.worldPopups.splice(i, 1);
      }

      // Camera smoothing & adaptive viewport zoom (fits every Android portrait/landscape/tablet screen)
      const mapHeight = totalRows * CELL_SIZE;
      const zoom =
        canvas.height > canvas.width
          ? Math.max(1.2, canvas.width / (WORLD_WIDTH + 14))
          : Math.max(1.4, Math.min(canvas.width / (WORLD_WIDTH + 20), canvas.height / 250));
      sim.currentZoom = zoom;
      const viewW = canvas.width / zoom;
      const viewH = canvas.height / zoom;
      const minCamY = -mapHeight / 2 + viewH / 2 - ROW_HEIGHT_PAD;
      const maxCamY = mapHeight / 2 - viewH / 2 + ROW_HEIGHT_PAD;
      const desiredCamY =
        mapHeight + ROW_HEIGHT_PAD * 2 <= viewH
          ? 0
          : Math.max(minCamY, Math.min(maxCamY, sim.playerY));
      sim.camY += (desiredCamY - sim.camY) * (1 - Math.exp(-16 * dt));

      // --- RENDER ---
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#060c1a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.scale(zoom, zoom);
      ctx.translate(viewW / 2 + sim.shakeX, viewH / 2 - sim.camY + sim.shakeY);
      ctx.imageSmoothingEnabled = false;

      // 1. Render Level Rows (distinct road/river/safe/goal geometry per level)
      const leftEdge = -WORLD_WIDTH / 2;
      for (let r = 0; r < totalRows; r++) {
        const rowDef = lvl.rows[r];
        const ry = rowToY(r, totalRows) - CELL_SIZE / 2;

        if (rowDef.kind === 'start' || rowDef.kind === 'safe') {
          ctx.fillStyle = rowDef.kind === 'start' ? '#1f6e3d' : '#2a374f';
          ctx.fillRect(leftEdge, ry, WORLD_WIDTH, CELL_SIZE);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(leftEdge, ry, WORLD_WIDTH, 1.5);
          ctx.fillRect(leftEdge, ry + CELL_SIZE - 1.5, WORLD_WIDTH, 1.5);

          // Checkpoint marker
          if (rowDef.kind === 'safe' && rowDef.checkpoint) {
            const reached = sim.respawnRow < totalRows - 1 && sim.respawnRow <= r;
            ctx.fillStyle = reached
              ? 'rgba(77, 255, 153, 0.25)'
              : 'rgba(255, 217, 77, 0.22)';
            ctx.fillRect(leftEdge, ry + 2, WORLD_WIDTH, CELL_SIZE - 4);
            // Flag at center col 7
            const fx = colToX(7);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(fx - 1, ry + 4, 2, 16);
            ctx.fillStyle = reached ? '#4dff99' : '#ffd94d';
            ctx.fillRect(fx + 1, ry + 4, 8, 6);
          }

          // Safe obstacles
          if (rowDef.kind === 'safe' && rowDef.obstacles) {
            for (const obs of rowDef.obstacles) {
              const ox = colToX(obs.col);
              const oy = ry + CELL_SIZE / 2;
              if (obs.type === 'tree' && treeImg.complete && treeImg.naturalWidth > 0) {
                ctx.drawImage(treeImg, ox - 8, oy - 14, 16, 24);
              } else if (
                obs.type === 'barrier' &&
                barrierImg.complete &&
                barrierImg.naturalWidth > 0
              ) {
                ctx.drawImage(barrierImg, ox - 10, oy - 7, 20, 14);
              } else {
                ctx.drawImage(rockCanvas, ox - 9, oy - 8, 18, 16);
              }
            }
          }
        } else if (rowDef.kind === 'goal') {
          ctx.fillStyle = '#185932';
          ctx.fillRect(leftEdge, ry, WORLD_WIDTH, CELL_SIZE);
          for (let c = 0; c < GRID_COLS; c++) {
            const gx = colToX(c);
            const gy = ry + CELL_SIZE / 2;
            if (rowDef.goalCols.includes(c)) {
              const pulse = 0.65 + 0.35 * Math.sin(now / 260);
              ctx.fillStyle = `rgba(77, 255, 166, ${0.35 * pulse})`;
              ctx.fillRect(gx - 11, ry + 1, 22, CELL_SIZE - 2);
              ctx.fillStyle = '#4dff99';
              ctx.beginPath();
              ctx.arc(gx, gy, 8, 0.25, Math.PI * 2 - 0.25);
              ctx.fill();
              ctx.fillStyle = '#bbf7d0';
              ctx.fillRect(gx - 3, gy - 3, 4, 3);
            } else if (treeImg.complete && treeImg.naturalWidth > 0) {
              ctx.drawImage(treeImg, gx - 8, gy - 14, 16, 24);
            }
          }
        } else if (rowDef.kind === 'road') {
          ctx.fillStyle = '#1f2430';
          ctx.fillRect(leftEdge, ry, WORLD_WIDTH, CELL_SIZE);
          // Lane divider dashes
          ctx.fillStyle = 'rgba(255, 225, 105, 0.35)';
          for (let lx = leftEdge + 8; lx < leftEdge + WORLD_WIDTH; lx += 24) {
            ctx.fillRect(lx, ry + CELL_SIZE - 1.5, 12, 1.5);
          }
        } else if (rowDef.kind === 'river') {
          ctx.fillStyle = '#0f4c81';
          ctx.fillRect(leftEdge, ry, WORLD_WIDTH, CELL_SIZE);
          const waveOffset = ((now / 35) * rowDef.dir) % 28;
          ctx.fillStyle = 'rgba(135, 215, 255, 0.24)';
          for (let wx = leftEdge - 28 + waveOffset; wx < leftEdge + WORLD_WIDTH + 28; wx += 28) {
            ctx.fillRect(wx, ry + CELL_SIZE / 2 - 1, 10, 2);
          }
        }
      }

      // 2. River Platforms
      for (const p of sim.platforms) {
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.type === 'turtle') {
          if (p.submerged) {
            ctx.globalAlpha = 0.25;
          } else if (p.warning) {
            // Warning flash before diving
            ctx.globalAlpha = Math.floor(now / 120) % 2 === 0 ? 0.5 : 0.95;
          }
          const count = Math.max(2, Math.round(p.width / 18));
          const step = p.width / count;
          for (let k = 0; k < count; k++) {
            const tx = -p.width / 2 + step * (k + 0.5);
            ctx.save();
            ctx.translate(tx, 0);
            if (p.dir < 0) ctx.scale(-1, 1);
            ctx.drawImage(turtleCanvas, -8, -8, 16, 16);
            ctx.restore();
          }
        } else {
          const sprite = p.type === 'raft' ? raftCanvas : logCanvas;
          if (p.dir > 0) ctx.scale(-1, 1);
          ctx.drawImage(sprite, -p.width / 2, -9, p.width, 18);
        }
        ctx.restore();
      }

      // 3. Coins & Special Star Coins
      for (const c of sim.coins) {
        if (c.collected) continue;
        const spin = 0.45 + 0.55 * Math.abs(Math.cos(c.bobOffset));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(spin, 1);
        if (c.special) {
          ctx.drawImage(c.alreadyClaimed ? specialGhostCoinCanvas : specialCoinCanvas, -9, -9, 18, 18);
        } else {
          ctx.drawImage(c.alreadyClaimed ? ghostCoinCanvas : coinCanvas, -8, -8, 16, 16);
        }
        ctx.restore();
      }

      // 3b. Power-Ups
      for (const p of sim.powerUps) {
        if (p.collected) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        const pulse = 0.5 + 0.5 * Math.sin(now / 180);
        ctx.strokeStyle = `rgba(56, 242, 255, ${0.35 + 0.35 * pulse})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.drawImage(powerUpCanvases[p.type], -9, -9, 18, 18);
        ctx.restore();
      }

      // 4. Vehicles
      for (const v of sim.vehicles) {
        ctx.save();
        ctx.translate(v.x, v.y);
        if (v.dir > 0) ctx.scale(-1, 1);
        if (v.type === 'bus') {
          ctx.drawImage(busCanvas, -29, -9, 58, 18);
        } else if (v.type === 'racer') {
          ctx.drawImage(racerCanvas, -14, -8, 28, 16);
        } else if (v.type === 'truck') {
          ctx.drawImage(truckCanvas, -24, -8, 48, 16);
        } else {
          const img = carImgs[v.colorIdx];
          if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, -13, -9, 26, 18);
          }
        }
        ctx.restore();
      }

      // 4b. Enemies & Bosses (with animated squash/stretch, rage aura, shields & telegraphs)
      for (const e of sim.enemies) {
        const isFlying = e.type === 'phantom' || e.type === 'summoner';
        const bobY = isFlying ? Math.sin(now / 150 + e.x * 0.1) * 2.5 : 0;
        const pulseScale = 1 + 0.06 * Math.sin(now / 140 + e.y * 0.1);
        const enragedBerserker = e.type === 'berserker' && e.hp <= e.maxHp * 0.55;

        ctx.save();
        ctx.translate(e.x, e.y + bobY);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, e.radius * 0.78 - bobY, e.radius * 0.85, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        if (e.dead) {
          ctx.globalAlpha = Math.max(0, e.deathTimer / 0.32);
          ctx.scale(1.45, 1.45);
        } else {
          ctx.scale(pulseScale, 2 - pulseScale);
        }

        if (enragedBerserker || (e.type === 'final_boss' && e.phase >= 2)) {
          ctx.strokeStyle =
            e.type === 'final_boss' && e.phase === 3
              ? 'rgba(239, 68, 68, 0.75)'
              : 'rgba(251, 146, 60, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 3.5 + Math.sin(now / 90) * 1.2, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (e.shieldActive) {
          ctx.strokeStyle = 'rgba(56, 242, 255, 0.9)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (e.state === 'aim') {
          ctx.strokeStyle =
            e.type === 'sniper' ? 'rgba(239, 68, 68, 0.72)' : 'rgba(255, 90, 90, 0.45)';
          ctx.lineWidth = e.type === 'sniper' ? 1.4 : 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(sim.playerX - e.x, sim.playerY - (e.y + bobY));
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const sprite = enemyCanvases[e.type];
        const sz = sprite.width;
        if (e.dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -sz / 2, -sz / 2, sz, sz);
        if (e.hitFlashTimer > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        }
        ctx.restore();

        // Mini HP bar for damaged non-boss enemies
        if (!e.dead && e.hp < e.maxHp && e.type !== 'miniboss' && e.type !== 'final_boss') {
          const bw = 18;
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(e.x - bw / 2, e.y - e.radius - 7, bw, 3);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(e.x - bw / 2, e.y - e.radius - 7, bw * Math.max(0, e.hp / e.maxHp), 3);
        }
      }

      // 4c. Projectiles (Player + Enemy)
      for (const pr of sim.projectiles) {
        ctx.save();
        ctx.translate(pr.x, pr.y);
        if (pr.fromPlayer) {
          ctx.fillStyle =
            pr.type === 'power'
              ? '#f472b6'
              : pr.type === 'double'
              ? '#c084fc'
              : pr.type === 'rapid'
              ? '#fbbf24'
              : '#38f2ff';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pr.type === 'boss_orb' ? '#ef4444' : '#f97316';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Player
      const rise = sim.isHopping ? Math.sin(sim.hopProgress * Math.PI) * 7 : 0;
      const selectedSkin = saveManager.getData().selected_skin;
      ctx.save();
      ctx.translate(sim.playerX, sim.playerY - rise);
      if (sim.invulnerableTimer > 0 && Math.floor(now / 80) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Aiming reticle arrow when shooting is enabled
      if (saveManager.getData().touch_controls.shoot_enabled) {
        const ax = Math.cos(sim.aimAngle) * 14;
        const ay = Math.sin(sim.aimAngle) * 14;
        ctx.fillStyle = sim.shootRecoilTimer > 0 ? '#ffd94d' : 'rgba(56, 242, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(ax, ay, sim.shootRecoilTimer > 0 ? 3 : 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shield bubble aura
      if (sim.shieldLeft > 0) {
        ctx.strokeStyle = 'rgba(56, 242, 255, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (selectedSkin === 'explorer' && playerImg.complete && playerImg.naturalWidth > 0) {
        const frameSeq = [0, 1, 0, 2];
        const row = frameSeq[sim.animFrame] ?? 0;
        let col = 2;
        let flipX = false;
        if (sim.facing === 'left') col = 0;
        else if (sim.facing === 'right') {
          col = 0;
          flipX = true;
        } else if (sim.facing === 'up') col = 2;
        else col = 1;
        ctx.scale(flipX ? -1.25 : 1.25, 1.25);
        ctx.drawImage(playerImg, col * 16, row * 16, 16, 16, -8, -8, 16, 16);
      } else if (selectedSkin !== 'explorer') {
        const skinSprite = frogSkinCanvases[selectedSkin];
        let angle = 0;
        if (sim.facing === 'right') angle = Math.PI / 2;
        else if (sim.facing === 'down') angle = Math.PI;
        else if (sim.facing === 'left') angle = -Math.PI / 2;
        const hopStretch = sim.isHopping ? 1.15 : 1.0;
        ctx.rotate(angle);
        ctx.scale(hopStretch, hopStretch);
        ctx.drawImage(skinSprite, -9, -9, 18, 18);
      }

      if (sim.flashTimer > 0) {
        ctx.fillStyle = 'rgba(255, 40, 40, 0.55)';
        ctx.fillRect(-8, -8, 16, 16);
      }
      ctx.restore();

      // 6. World Particles, Shockwaves & Floating Combat Text
      for (const sw of sim.shockwaves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of sim.particles) {
        if (p.screenSpace) continue;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      for (const wp of sim.worldPopups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, wp.life / wp.maxLife);
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#050914';
        ctx.fillText(wp.text, wp.x + 0.7, wp.y + 0.7);
        ctx.fillStyle = wp.color;
        ctx.fillText(wp.text, wp.x, wp.y);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 7. Screen-space Fireworks
      for (const p of sim.particles) {
        if (!p.screenSpace) continue;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [pushToast, spawnFireworks, spawnParticles, syncHud, tryHop, tryShoot, updateMissionAndAchievements]);

  // Screen Swipe & Tap-to-Shoot canvas handlers (UI controls stopPropagation so they never conflict)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameStateRef.current !== 'PLAYING') return;

    // Floating Joystick mode on movement half of screen
    if (
      touchCfg.joystick_floating &&
      (touchCfg.control_mode === 'joystick' || touchCfg.control_mode === 'combined') &&
      joyStateRef.current.pointerId === null
    ) {
      const rect = e.currentTarget.getBoundingClientRect();
      const onMoveSide =
        touchCfg.handedness === 'right'
          ? e.clientX < rect.left + rect.width * 0.55
          : e.clientX > rect.left + rect.width * 0.45;
      if (onMoveSide) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unsupported
        }
        joyStateRef.current = {
          pointerId: e.pointerId,
          centerX: e.clientX,
          centerY: e.clientY,
          vecX: 0,
          vecY: 0,
        };
        setJoystickUi({
          active: true,
          dx: 0,
          dy: 0,
          floatX: e.clientX - rect.left,
          floatY: e.clientY - rect.top,
        });
        return;
      }
    }

    swipeStartRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, fired: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const minDim = Math.min(viewportSize.w, viewportSize.h);
    const deviceScale = minDim < 420 ? Math.max(0.72, minDim / 420) : 1;

    if (joyStateRef.current.pointerId === e.pointerId) {
      const maxR = 38 * touchCfg.button_size * deviceScale;
      const dx = e.clientX - joyStateRef.current.centerX;
      const dy = e.clientY - joyStateRef.current.centerY;
      const d = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, d);
      const ang = Math.atan2(dy, dx);
      const kx = d > 0 ? Math.cos(ang) * clamped : 0;
      const ky = d > 0 ? Math.sin(ang) * clamped : 0;
      joyStateRef.current.vecX = maxR > 0 ? kx / maxR : 0;
      joyStateRef.current.vecY = maxR > 0 ? ky / maxR : 0;
      setJoystickUi((prev) => ({ ...prev, dx: kx, dy: ky }));
      return;
    }

    const start = swipeStartRef.current;
    if (
      !start ||
      start.pointerId !== e.pointerId ||
      start.fired ||
      gameStateRef.current !== 'PLAYING'
    )
      return;
    if (touchCfg.control_mode !== 'swipe' && touchCfg.control_mode !== 'combined') return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) >= touchCfg.swipe_sensitivity) {
      start.fired = true;
      if (Math.abs(dx) >= Math.abs(dy)) tryHop(Math.sign(dx), 0);
      else tryHop(0, Math.sign(dy));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyStateRef.current.pointerId === e.pointerId) {
      joyStateRef.current = { pointerId: null, centerX: 0, centerY: 0, vecX: 0, vecY: 0 };
      setJoystickUi({ active: false, dx: 0, dy: 0, floatX: null, floatY: null });
      return;
    }
    const start = swipeStartRef.current;
    if (start && start.pointerId === e.pointerId) {
      // Quick tap on canvas aims & fires toward tap position when shooting is enabled
      if (!start.fired && touchCfg.shoot_enabled && e.pointerType === 'mouse') {
        const canvas = canvasRef.current;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
          const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
          const zoom = simRef.current.currentZoom || 2.6;
          const worldX = (cx - canvas.width / 2) / zoom;
          const worldY = (cy - canvas.height / 2) / zoom + simRef.current.camY;
          const ang = Math.atan2(worldY - simRef.current.playerY, worldX - simRef.current.playerX);
          tryShoot(ang);
        }
      }
      swipeStartRef.current = null;
    }
  };

  const lvl = levelRef.current;
  const moveOnLeft = touchCfg.handedness === 'right';
  const showJoystick =
    touchCfg.control_mode === 'joystick' || touchCfg.control_mode === 'combined';
  const showDpad = touchCfg.control_mode === 'buttons';
  const minViewportDim = Math.min(viewportSize.w, viewportSize.h);
  const deviceScale = minViewportDim < 420 ? Math.max(0.72, minViewportDim / 420) : 1;
  const stickDim = Math.round(124 * touchCfg.button_size * deviceScale);
  const fireDim = Math.round(86 * touchCfg.button_size * deviceScale);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#060c1a] overflow-hidden flex items-center justify-center touch-none select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block pixelated"
      />

      {/* Top-Left HUD */}
      {hudVisible && (
        <div
          style={{
            top: 'calc(8px + var(--sai-top))',
            left: 'calc(8px + var(--sai-left))',
          }}
          className="absolute z-10 min-w-0 max-w-[56vw] sm:min-w-[295px] sm:max-w-[90vw] rounded-xl border border-[#4dff99]/35 bg-[#080f1f]/80 backdrop-blur-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-lg pointer-events-none"
        >
          <div className="flex items-center justify-between gap-2 sm:gap-4 font-ui text-[10px] sm:text-sm">
            <span className="text-[#66ffbf] font-bold truncate">
              LV {currentLevelId}/{TOTAL_LEVELS} &bull; {lvl.name} ({lvl.difficultyLabel})
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 font-ui text-[10px] sm:text-sm mt-0.5">
            <span className="text-[#ffd94d]">
              SCORE {String(hudStats.score).padStart(5, '0')}
            </span>
            <span className="text-[#99bfff] hidden xs:inline sm:inline">
              BEST {String(bestScore).padStart(5, '0')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 font-ui text-[10px] sm:text-sm mt-0.5 flex-wrap">
            <span className="text-[#ff6666]">
              {'❤️'.repeat(Math.max(0, Math.min(6, hudStats.lives)))}
              {hudStats.lives <= 0 && '0'}
            </span>
            <span className="text-[#ffd94d]">🪙 {hudStats.coins}</span>
            <span className="text-[#a5f3fc]">
              🎯 {runCoinCount}/{lvl.coinObjective}
            </span>
            {shieldCount > 0 && <span className="text-[#38f2ff]">🛡️ {shieldCount}</span>}
            {speedBoostLeft > 0 && (
              <span className="text-[#38f2ff] font-bold">⚡ {speedBoostLeft}s</span>
            )}
            {touchCfg.shoot_enabled && (
              <span className="text-[#f472b6]">
                🔫 {combatHud.weaponLabel}
                {combatHud.powerAmmo > 0 ? ` (${combatHud.powerAmmo})` : ''}
                {combatHud.rapidLeft > 0 ? ` ${combatHud.rapidLeft}s` : ''}
                {combatHud.doubleLeft > 0 ? ` ${combatHud.doubleLeft}s` : ''}
              </span>
            )}
            <span className="text-[#ccb3ff]">x{hudStats.combo}</span>
          </div>
        </div>
      )}

      {/* Boss Health Bar (Top Center, clears narrow phone HUD below) */}
      {combatHud.boss && gameState === 'PLAYING' && (
        <div
          style={{ top: 'calc(4.6rem + var(--sai-top))' }}
          className="pointer-events-none absolute sm:!top-3 left-1/2 -translate-x-1/2 z-10 w-[260px] sm:w-[300px] max-w-[82vw] sm:max-w-[55vw] rounded-xl border border-[#ef4444]/60 bg-[#1a0814]/85 px-3 py-1.5 shadow-xl"
        >
          <div className="flex items-center justify-between font-ui text-[10px] sm:text-[11px] font-bold text-[#fca5a5] mb-1">
            <span className="truncate">
              👹 {combatHud.boss.name} (P{combatHud.boss.phase})
            </span>
            <span>
              {combatHud.boss.hp}/{combatHud.boss.maxHp}
            </span>
          </div>
          <div className="w-full h-2 sm:h-2.5 rounded-full bg-black/60 overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#ef4444] to-[#f59e0b] transition-all duration-150"
              style={{ width: `${Math.max(0, (combatHud.boss.hp / combatHud.boss.maxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Top-Right Controls */}
      {gameState === 'PLAYING' && (
        <div
          style={{
            top: 'calc(8px + var(--sai-top))',
            right: 'calc(8px + var(--sai-right))',
          }}
          className="absolute z-10 flex flex-wrap justify-end items-center gap-1.5 sm:gap-2 max-w-[38vw] sm:max-w-none"
        >
          {hudStats.lives <= 1 && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                audioManager.playNamedSfx('click');
                setPausedState('PAUSED');
                setAdModal({ open: true, reason: 'low_heart_boost' });
              }}
              className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-[#4dff99]/70 bg-[#102d28]/90 hover:bg-[#19473f] font-ui text-[10px] sm:text-xs font-bold text-[#66ffbf] animate-pulse cursor-pointer"
              title="Watch a short ad for +1 Extra Heart"
            >
              +❤️ AD
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              audioManager.playNamedSfx('click');
              loadLevel(currentLevelId, true);
            }}
            className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-[#ffd94d]/45 bg-[#0f172e]/80 hover:bg-[#1a284d] font-ui text-[10px] sm:text-xs text-[#ffd94d] cursor-pointer"
          >
            RESTART
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              audioManager.playNamedSfx('click');
              setPausedState('PAUSED');
            }}
            className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-[#4dd9ff]/45 bg-[#0f172e]/80 hover:bg-[#1a284d] font-ui text-[10px] sm:text-xs text-[#99ebff] cursor-pointer"
          >
            PAUSE
          </button>
        </div>
      )}

      {/* Level Intro Banner */}
      {levelBanner && gameState === 'PLAYING' && (
        <div className="pointer-events-none absolute top-16 inset-x-4 z-10 flex justify-center">
          <div className="rounded-2xl border border-[#4dff99]/50 bg-[#081226]/90 px-5 py-2 text-center shadow-xl">
            <div className="font-ui text-sm sm:text-base font-bold text-[#66ffbf]">
              LEVEL {levelBanner.id} — {levelBanner.name.toUpperCase()}
            </div>
            <div className="font-ui text-[11px] text-[#ffd94d]">
              {levelBanner.difficultyLabel} &bull; Coin Goal: {lvl.coinObjective}
            </div>
          </div>
        </div>
      )}

      {/* Tutorial / Level Hint Banner */}
      {hintBanner && !levelBanner && gameState === 'PLAYING' && (
        <div className="pointer-events-none absolute top-24 inset-x-4 z-10 flex justify-center">
          <div className="max-w-xl rounded-xl border border-[#4dd9ff]/45 bg-[#0b1326]/85 px-4 py-2 text-center font-ui text-xs sm:text-sm text-[#cceeff] shadow-lg">
            💡 {hintBanner}
          </div>
        </div>
      )}

      {/* Bottom-Center / Side Mission Panel */}
      {hudVisible && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[260px] max-w-[44vw] rounded-xl border border-[#4dff99]/30 bg-[#141f38]/70 backdrop-blur-sm px-3 py-1.5 hidden sm:block">
          <div className="font-ui text-[10px] text-[#ffd94d]">MISSION</div>
          <div className="font-ui text-xs text-[#d9e6ff] truncate">
            {mission.desc} ({mission.progress}/{mission.target})
          </div>
        </div>
      )}

      {/* 360° Virtual Joystick (Fixed or Floating) */}
      {gameState === 'PLAYING' && showJoystick && (
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            if (joyStateRef.current.pointerId !== null) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxR = 38 * touchCfg.button_size * deviceScale;
            const dx = e.clientX - cx;
            const dy = e.clientY - cy;
            const d = Math.hypot(dx, dy);
            const clamped = Math.min(maxR, d);
            const ang = Math.atan2(dy, dx);
            const kx = d > 0 ? Math.cos(ang) * clamped : 0;
            const ky = d > 0 ? Math.sin(ang) * clamped : 0;
            joyStateRef.current = {
              pointerId: e.pointerId,
              centerX: cx,
              centerY: cy,
              vecX: maxR > 0 ? kx / maxR : 0,
              vecY: maxR > 0 ? ky / maxR : 0,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
            setJoystickUi({ active: true, dx: kx, dy: ky, floatX: null, floatY: null });
          }}
          onPointerMove={(e) => {
            if (joyStateRef.current.pointerId !== e.pointerId) return;
            e.stopPropagation();
            const maxR = 38 * touchCfg.button_size * deviceScale;
            const dx = e.clientX - joyStateRef.current.centerX;
            const dy = e.clientY - joyStateRef.current.centerY;
            const d = Math.hypot(dx, dy);
            const clamped = Math.min(maxR, d);
            const ang = Math.atan2(dy, dx);
            const kx = d > 0 ? Math.cos(ang) * clamped : 0;
            const ky = d > 0 ? Math.sin(ang) * clamped : 0;
            joyStateRef.current.vecX = maxR > 0 ? kx / maxR : 0;
            joyStateRef.current.vecY = maxR > 0 ? ky / maxR : 0;
            setJoystickUi((prev) => ({ ...prev, dx: kx, dy: ky }));
          }}
          onPointerUp={(e) => {
            if (joyStateRef.current.pointerId !== e.pointerId) return;
            e.stopPropagation();
            joyStateRef.current = { pointerId: null, centerX: 0, centerY: 0, vecX: 0, vecY: 0 };
            setJoystickUi({ active: false, dx: 0, dy: 0, floatX: null, floatY: null });
          }}
          onPointerCancel={(e) => {
            if (joyStateRef.current.pointerId !== e.pointerId) return;
            joyStateRef.current = { pointerId: null, centerX: 0, centerY: 0, vecX: 0, vecY: 0 };
            setJoystickUi({ active: false, dx: 0, dy: 0, floatX: null, floatY: null });
          }}
          style={{
            width: stickDim,
            height: stickDim,
            opacity: touchCfg.button_opacity,
            ...(joystickUi.floatX !== null && joystickUi.floatY !== null
              ? {
                  left: joystickUi.floatX - stickDim / 2,
                  top: joystickUi.floatY - stickDim / 2,
                }
              : {
                  bottom: `calc(${20 - touchCfg.move_offset_y}px + var(--sai-bottom))`,
                  ...(moveOnLeft
                    ? { left: `calc(${20 + touchCfg.move_offset_x}px + var(--sai-left))` }
                    : { right: `calc(${20 - touchCfg.move_offset_x}px + var(--sai-right))` }),
                }),
          }}
          className="absolute z-20 rounded-full border-2 border-[#4dff99]/55 bg-[#0b162e]/70 flex items-center justify-center touch-none cursor-pointer"
        >
          <div className="absolute inset-3 rounded-full border border-white/15 pointer-events-none" />
          <div
            style={{
              width: Math.round(stickDim * 0.42),
              height: Math.round(stickDim * 0.42),
              transform: `translate(${joystickUi.dx}px, ${joystickUi.dy}px)`,
            }}
            className={`rounded-full border-2 shadow-lg transition-transform duration-75 pointer-events-none ${
              joystickUi.active
                ? 'bg-[#4dff99] border-white scale-105'
                : 'bg-[#4dff99]/75 border-[#b3ffdf]'
            }`}
          />
        </div>
      )}

      {/* Directional Buttons Mode */}
      {gameState === 'PLAYING' && showDpad && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            width: stickDim,
            height: stickDim,
            opacity: touchCfg.button_opacity,
            bottom: `calc(${20 - touchCfg.move_offset_y}px + var(--sai-bottom))`,
            ...(moveOnLeft
              ? { left: `calc(${20 + touchCfg.move_offset_x}px + var(--sai-left))` }
              : { right: `calc(${20 - touchCfg.move_offset_x}px + var(--sai-right))` }),
          }}
          className="absolute z-20 grid grid-cols-3 gap-1.5 touch-none"
        >
          <div />
          <button
            type="button"
            aria-label="Hop Up"
            onPointerDown={(e) => {
              e.stopPropagation();
              simRef.current.heldDir = { x: 0, y: -1 };
              tryHop(0, -1);
            }}
            onPointerUp={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            onPointerCancel={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            className="rounded-lg border-2 border-[#4dff99]/65 bg-[#101c33]/85 active:bg-[#4dff99] active:text-[#050d1a] active:scale-95 font-ui text-base text-white cursor-pointer transition-transform"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            aria-label="Hop Left"
            onPointerDown={(e) => {
              e.stopPropagation();
              simRef.current.heldDir = { x: -1, y: 0 };
              tryHop(-1, 0);
            }}
            onPointerUp={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            onPointerCancel={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            className="rounded-lg border-2 border-[#4dff99]/65 bg-[#101c33]/85 active:bg-[#4dff99] active:text-[#050d1a] active:scale-95 font-ui text-base text-white cursor-pointer transition-transform"
          >
            ◀
          </button>
          <div className="rounded-lg bg-[#101c33]/40 border border-white/10" />
          <button
            type="button"
            aria-label="Hop Right"
            onPointerDown={(e) => {
              e.stopPropagation();
              simRef.current.heldDir = { x: 1, y: 0 };
              tryHop(1, 0);
            }}
            onPointerUp={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            onPointerCancel={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            className="rounded-lg border-2 border-[#4dff99]/65 bg-[#101c33]/85 active:bg-[#4dff99] active:text-[#050d1a] active:scale-95 font-ui text-base text-white cursor-pointer transition-transform"
          >
            ▶
          </button>
          <div />
          <button
            type="button"
            aria-label="Hop Down"
            onPointerDown={(e) => {
              e.stopPropagation();
              simRef.current.heldDir = { x: 0, y: 1 };
              tryHop(0, 1);
            }}
            onPointerUp={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            onPointerCancel={() => {
              simRef.current.heldDir = { x: 0, y: 0 };
            }}
            className="rounded-lg border-2 border-[#4dff99]/65 bg-[#101c33]/85 active:bg-[#4dff99] active:text-[#050d1a] active:scale-95 font-ui text-base text-white cursor-pointer transition-transform"
          >
            ▼
          </button>
          <div />
        </div>
      )}

      {/* Simultaneous Multitouch FIRE / Dual-Stick Aim Control */}
      {gameState === 'PLAYING' && touchCfg.shoot_enabled && (
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            if (fireStateRef.current.pointerId !== null) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            fireStateRef.current = {
              pointerId: e.pointerId,
              centerX: cx,
              centerY: cy,
              holding: true,
              aiming: false,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
            setAimStickUi({ active: true, dx: 0, dy: 0 });
            tryShoot();
          }}
          onPointerMove={(e) => {
            if (fireStateRef.current.pointerId !== e.pointerId) return;
            e.stopPropagation();
            if (!touchCfg.dual_stick_aim) return;
            const dx = e.clientX - fireStateRef.current.centerX;
            const dy = e.clientY - fireStateRef.current.centerY;
            const d = Math.hypot(dx, dy);
            if (d > 10) {
              fireStateRef.current.aiming = true;
              const ang = Math.atan2(dy, dx);
              simRef.current.aimAngle = ang;
              const clamped = Math.min(24 * touchCfg.button_size, d);
              setAimStickUi({
                active: true,
                dx: Math.cos(ang) * clamped,
                dy: Math.sin(ang) * clamped,
              });
            }
          }}
          onPointerUp={(e) => {
            if (fireStateRef.current.pointerId !== e.pointerId) return;
            e.stopPropagation();
            fireStateRef.current = {
              pointerId: null,
              centerX: 0,
              centerY: 0,
              holding: false,
              aiming: false,
            };
            setAimStickUi({ active: false, dx: 0, dy: 0 });
          }}
          onPointerCancel={(e) => {
            if (fireStateRef.current.pointerId !== e.pointerId) return;
            fireStateRef.current = {
              pointerId: null,
              centerX: 0,
              centerY: 0,
              holding: false,
              aiming: false,
            };
            setAimStickUi({ active: false, dx: 0, dy: 0 });
          }}
          style={{
            width: fireDim,
            height: fireDim,
            opacity: touchCfg.button_opacity,
            bottom: `calc(${24 - touchCfg.fire_offset_y}px + var(--sai-bottom))`,
            ...(moveOnLeft
              ? { right: `calc(${24 - touchCfg.fire_offset_x}px + var(--sai-right))` }
              : { left: `calc(${24 + touchCfg.fire_offset_x}px + var(--sai-left))` }),
          }}
          className={`absolute z-20 rounded-full border-2 flex flex-col items-center justify-center touch-none cursor-pointer shadow-xl transition-transform ${
            aimStickUi.active
              ? 'border-[#fff2b3] bg-[#ec4899]/85 scale-95'
              : 'border-[#f472b6] bg-[#9d174d]/75'
          }`}
        >
          <div
            style={{ transform: `translate(${aimStickUi.dx}px, ${aimStickUi.dy}px)` }}
            className="flex flex-col items-center justify-center pointer-events-none"
          >
            <span className="font-ui text-sm font-bold text-white leading-none">FIRE</span>
            {combatHud.powerAmmo > 0 && (
              <span className="font-ui text-[10px] text-[#fef08a]">{combatHud.powerAmmo}</span>
            )}
          </div>
          {/* Cooldown progress bar inside button */}
          {combatHud.cooldownRatio > 0.04 && (
            <div className="absolute bottom-2 inset-x-3 h-1 rounded-full bg-black/50 overflow-hidden pointer-events-none">
              <div
                className="h-full bg-[#38f2ff]"
                style={{ width: `${Math.round((1 - combatHud.cooldownRatio) * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Floating Toasts */}
      <div className="pointer-events-none absolute top-28 left-1/2 z-20 flex flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-float-up font-ui text-lg sm:text-xl whitespace-nowrap"
            style={{ color: t.color, textShadow: '2px 2px 0 rgba(0,0,0,0.85)' }}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Level Complete Screen */}
      {gameState === 'LEVEL_COMPLETE' && levelSummary && (
        <div className="absolute inset-0 z-30 bg-[#03050d]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-[460px] max-w-[95vw] max-h-[92dvh] overflow-y-auto rounded-[24px] sm:rounded-[28px] border-2 border-[#4dff99]/45 bg-[#121e36]/90 p-5 sm:p-7 shadow-2xl flex flex-col items-center gap-2.5 sm:gap-3 text-center">
            <h2 className="font-ui text-2xl sm:text-3xl text-[#66ffbf]">
              LEVEL {levelSummary.levelId} COMPLETE!
            </h2>
            <p className="font-ui text-sm text-[#99b3ff]">{levelSummary.levelName}</p>

            <div className="text-4xl tracking-widest my-1">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={s <= levelSummary.stars ? 'text-[#ffd94d]' : 'text-white/20'}
                >
                  ★
                </span>
              ))}
            </div>

            <div className="w-full space-y-2 rounded-2xl bg-[#0b1326]/70 border border-white/10 p-4 my-1">
              <div className="pb-2 mb-1 border-b border-white/10 text-left space-y-1 font-ui text-xs">
                <div className="text-[#66ffbf]">1★ Complete Level ✅</div>
                <div className={levelSummary.coinGoalMet ? 'text-[#66ffbf]' : 'text-[#99b3ff]'}>
                  2★ Coins ({levelSummary.coinsTowardObj}/{levelSummary.coinObjective}){' '}
                  {levelSummary.coinGoalMet ? '✅' : '○'}
                </div>
                <div className={levelSummary.bonusChallengeMet ? 'text-[#66ffbf]' : 'text-[#99b3ff]'}>
                  3★ No Deaths or &le; {levelSummary.parTime}s{' '}
                  {levelSummary.bonusChallengeMet ? '✅' : '○'}
                </div>
              </div>
              <StatRow label="CLEAR TIME" value={`${levelSummary.timeSec}s`} color="text-[#4dd9ff]" />
              <StatRow label="LEVEL SCORE" value={String(levelSummary.score)} color="text-[#66ffbf]" />
              <StatRow
                label="NEW COINS"
                value={`+${levelSummary.rewards.newCoinsEarned}`}
                color="text-[#ffd94d]"
              />
              <StatRow
                label="CLEAR BONUS"
                value={
                  levelSummary.rewards.firstClearBonusEarned > 0
                    ? `+${levelSummary.rewards.firstClearBonusEarned}`
                    : 'CLAIMED'
                }
                color="text-[#ffd94d]"
              />
              {levelSummary.rewards.starUpgradeBonusEarned > 0 && (
                <StatRow
                  label="STAR UPGRADE"
                  value={`+${levelSummary.rewards.starUpgradeBonusEarned}`}
                  color="text-[#66ffbf]"
                />
              )}
            </div>

            {!levelClearAdClaimed && (
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  setAdModal({ open: true, reason: 'bonus_coins' });
                }}
                className="w-full py-2 px-4 rounded-[20px] border-2 border-[#ffeb99] bg-gradient-to-r from-[#ffd94d] to-[#fbbf24] font-ui text-sm sm:text-base font-bold text-[#050d1a] shadow-md hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer"
              >
                WATCH AD → +15 BONUS COINS 🪙
              </button>
            )}

            <OverlayButton
              label={`NEXT LEVEL (${Math.min(TOTAL_LEVELS, levelSummary.levelId + 1)})`}
              color="bg-[#4dff99] border-[#99ffcc]"
              onClick={() =>
                runWithInterstitial(() =>
                  loadLevel(Math.min(TOTAL_LEVELS, levelSummary.levelId + 1), true)
                )
              }
            />
            <div className="grid grid-cols-2 gap-3 w-full">
              <OverlayButton
                label="REPLAY"
                color="bg-[#4dd9ff] border-[#99ebff]"
                onClick={() => loadLevel(levelSummary.levelId, true)}
              />
              <OverlayButton
                label="LEVELS"
                color="bg-[#ffd94d] border-[#ffeb99]"
                onClick={onOpenLevelSelect}
              />
            </div>
          </div>
        </div>
      )}

      {/* Pause Menu */}
      {gameState === 'PAUSED' && (
        <div className="absolute inset-0 z-30 bg-[#03050d]/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 safe-area-root">
          <div className="w-[380px] max-w-[94vw] max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-[24px] border-2 border-[#4d99ff]/50 bg-[#141f38]/92 p-3 sm:p-5 shadow-2xl flex flex-col items-center gap-1.5 sm:gap-2">
            <h2 className="font-ui text-xl sm:text-3xl text-[#66ffbf] mb-0.5">PAUSED</h2>
            <p className="font-ui text-[11px] sm:text-xs text-[#99b3ff] mb-1">
              Level {currentLevelId}: {lvl.name}
            </p>
            <OverlayButton
              label="RESUME"
              color="bg-[#40ff99] border-[#8cffbf]"
              onClick={() => setPausedState('PLAYING')}
            />
            <OverlayButton
              label="RESTART LEVEL"
              color="bg-[#4dd9ff] border-[#99ebff]"
              onClick={() => loadLevel(currentLevelId, true)}
            />

            <div className="grid grid-cols-2 gap-1.5 w-full my-0.5">
              <OverlayButton
                label="LEVEL SELECT"
                color="bg-[#4dd9ff] border-[#99ebff]"
                onClick={() => {
                  audioManager.fadeOutMusic();
                  onOpenLevelSelect();
                }}
              />
              <OverlayButton
                label="ADJUST CONTROLS"
                color="bg-[#38f2ff] border-[#a5f3fc]"
                onClick={onOpenControls}
              />
              <OverlayButton
                label="DAILY MISSIONS"
                color="bg-[#f472b6] border-[#fbcfe8]"
                onClick={onOpenMissions}
              />
              <OverlayButton
                label="FROG SHOP"
                color="bg-[#ffd94d] border-[#ffeb99]"
                onClick={onOpenShop}
              />
              <OverlayButton
                label="SETTINGS"
                color="bg-[#ffd94d] border-[#ffeb99]"
                onClick={onOpenSettings}
              />
              {hudStats.lives < 6 ? (
                <OverlayButton
                  label="+1 ❤️ HEART"
                  color="bg-[#4dff99] border-[#a7f3d0]"
                  onClick={() => {
                    setAdModal({ open: true, reason: 'low_heart_boost' });
                  }}
                />
              ) : (
                <div />
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 w-full">
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  const order: ControlMode[] = ['combined', 'joystick', 'buttons', 'swipe'];
                  const next = order[(order.indexOf(touchCfg.control_mode) + 1) % order.length];
                  saveManager.updateTouchControls({ control_mode: next });
                }}
                className="h-7.5 sm:h-8 rounded-xl border border-[#4dff99]/50 bg-[#0b1326]/80 font-ui text-[10px] sm:text-[11px] font-bold text-[#66ffbf] cursor-pointer"
              >
                MODE: {touchCfg.control_mode.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  saveManager.updateTouchControls({
                    handedness: touchCfg.handedness === 'right' ? 'left' : 'right',
                  });
                }}
                className="h-7.5 sm:h-8 rounded-xl border border-[#ffd94d]/50 bg-[#0b1326]/80 font-ui text-[10px] sm:text-[11px] font-bold text-[#ffd94d] cursor-pointer"
              >
                HAND: {touchCfg.handedness.toUpperCase()}
              </button>
            </div>

            <OverlayButton
              label="MAIN MENU"
              color="bg-[#ff8080] border-[#ffb3b3]"
              onClick={() => {
                audioManager.fadeOutMusic();
                onExitToMenu();
              }}
            />
          </div>
        </div>
      )}

      {/* Game Over Panel */}
      {gameState === 'GAME_OVER' && (
        <div className="absolute inset-0 z-30 bg-[#03050d]/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 safe-area-root">
          <div className="w-[420px] max-w-[94vw] max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-[24px] border-2 border-[#ff6666]/40 bg-[#141f38]/92 p-3.5 sm:p-5 shadow-2xl flex flex-col items-center gap-2">
            <h2 className="font-ui text-xl sm:text-3xl text-[#ff6666] text-center font-bold">NO HEARTS LEFT!</h2>
            <p className="font-ui text-xs text-[#99b3ff]">
              Failed on Level {currentLevelId}: {lvl.name}
            </p>
            <div className="w-full space-y-1.5 my-1 rounded-xl bg-[#0b1326]/70 border border-white/10 p-3">
              <StatRow label="SCORE" value={String(hudStats.score)} color="text-[#66ffbf]" />
              <StatRow label="BEST SCORE" value={String(bestScore)} color="text-[#ffd94d]" />
              <StatRow label="WALLET COINS" value={String(hudStats.coins)} color="text-[#ffd94d]" />
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playNamedSfx('click');
                setAdModal({ open: true, reason: 'revive' });
              }}
              className="w-full py-2 px-3 rounded-xl border-2 border-[#a7f3d0] bg-gradient-to-r from-[#4dff99] via-[#38f2ff] to-[#ffd94d] text-[#050d1a] shadow-md hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer flex flex-col items-center"
            >
              <span className="font-ui text-xs sm:text-sm font-bold">
                WATCH AD → ❤️ REVIVE (+1 HEART)
              </span>
              <span className="font-ui text-[9px] opacity-80">
                Continue with 2.6s Shield • Revives used: {revivesUsed}
              </span>
            </button>

            <OverlayButton
              label="RETRY LEVEL"
              color="bg-[#40ff99] border-[#8cffbf]"
              onClick={() => runWithInterstitial(() => loadLevel(currentLevelId, true))}
            />
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <OverlayButton
                label="LEVEL SELECT"
                color="bg-[#4dd9ff] border-[#99ebff]"
                onClick={onOpenLevelSelect}
              />
              <OverlayButton
                label="MAIN MENU"
                color="bg-[#ffd94d] border-[#ffeb99]"
                onClick={() => {
                  audioManager.fadeOutMusic();
                  onExitToMenu();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Grand Victory Panel (Level 50 Complete) */}
      {gameState === 'VICTORY' && (
        <div className="absolute inset-0 z-30 bg-[#050d1a]/90 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 safe-area-root">
          <div className="w-[440px] max-w-[94vw] max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-[24px] border-2 border-[#ffd94d]/60 bg-[#142e4d]/92 p-3.5 sm:p-6 shadow-2xl flex flex-col items-center gap-2 text-center">
            <h2 className="font-ui text-xl sm:text-3xl text-[#ffd94d] font-bold">GRAND VICTORY!</h2>
            <p className="font-ui text-xs sm:text-sm text-[#66ffbf]">
              You conquered all 50 levels of Frogger!
            </p>
            <div className="w-full space-y-1.5 my-2 rounded-xl bg-[#0b1326]/70 border border-white/10 p-3">
              <StatRow label="FINAL SCORE" value={String(hudStats.score)} color="text-[#ffd94d]" />
              <StatRow label="COIN BALANCE" value={String(hudStats.coins)} color="text-[#66ffbf]" />
              <StatRow
                label="FLAWLESS LEVELS"
                value={String(hudStats.run_levels_flawless)}
                color="text-[#4dd9ff]"
              />
            </div>
            <div className="flex gap-2 w-full">
              <OverlayButton
                label="LEVEL SELECT"
                color="bg-[#40ff99] border-[#8cffbf]"
                onClick={onOpenLevelSelect}
              />
              <OverlayButton
                label="MAIN MENU"
                color="bg-[#4dd9ff] border-[#99ebff]"
                onClick={() => {
                  audioManager.fadeOutMusic();
                  onExitToMenu();
                }}
              />
            </div>
          </div>
        </div>
      )}
      <RewardedAdModal
        open={adModal.open}
        rewardKind={adModal.reason === 'bonus_coins' ? 'bonus_coins' : 'extra_heart'}
        onRewardEarned={handleRewardedAdComplete}
        onClose={() => {
          setAdModal((prev) => ({ ...prev, open: false }));
          if (adModal.reason === 'low_heart_boost' && gameStateRef.current === 'PAUSED') {
            setPausedState('PLAYING');
          }
        }}
      />
      <InterstitialAdModal
        open={interstitialOpen}
        onComplete={() => {
          setInterstitialOpen(false);
          audioManager.resumeMusic();
          const fn = pendingAfterInterstitialRef.current;
          pendingAfterInterstitialRef.current = null;
          fn?.();
        }}
      />
    </div>
  );
};

const OverlayButton: React.FC<{
  label: string;
  color: string;
  onClick: () => void;
}> = ({ label, color, onClick }) => (
  <button
    type="button"
    onClick={() => {
      audioManager.playNamedSfx('click');
      onClick();
    }}
    className={`w-full h-7.5 sm:h-8.5 rounded-[12px] sm:rounded-[14px] border-2 font-ui text-xs sm:text-sm font-bold text-[#0d141f] shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${color}`}
  >
    {label}
  </button>
);

const StatRow: React.FC<{ label: string; value: string; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="flex items-center justify-between font-ui text-xs sm:text-sm">
    <span className="text-[#bfd1ff]">{label}</span>
    <span className={color}>{value}</span>
  </div>
);
