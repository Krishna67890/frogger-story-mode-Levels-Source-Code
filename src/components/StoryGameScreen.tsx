import React, { useEffect, useRef, useState } from 'react';
import {
  ANIMAL_COMPANIONS,
  TOTAL_STORY_MISSIONS,
  getChapterForMission,
  getStoryMissionDef,
} from '../game/adventureData';
import { adManager } from '../game/adManager';
import { audioManager } from '../game/audioManager';
import {
  createCoinCanvas,
  createEnemyCanvas,
  createLogCanvas,
  createPowerUpCanvas,
  createRaftCanvas,
  createRockCanvas,
  createSpecialCoinCanvas,
} from '../game/proceduralSprites';
import { saveManager } from '../game/saveManager';
import type { EnemyType, PowerUpType } from '../game/types';
import {
  AmbushArrowIcon,
  BlasterShotIcon,
  BossEmblemIcon,
  CoinIcon,
  CrownIcon,
  EnergyBoltIcon,
  GemCrystalIcon,
  HealPotionIcon,
  HeartIcon,
  JumpLeapIcon,
  MapScrollIcon,
  MoveArrowIcon,
  PauseBarsIcon,
  PawCrestIcon,
  PlayArrowIcon,
  RetryArrowIcon,
  ShieldIcon,
  StarCrestIcon,
  TrophyIcon,
} from './GameIcons';
import { RewardedAdModal } from './RewardedAdModal';

export interface StoryCompletionPayload {
  missionId: number;
  stars: number;
  gems: number;
  score: number;
  timeSec: number;
  coins: number;
  rescuedAnimalId?: string;
}

interface StoryGameScreenProps {
  missionId: number;
  onExitToMap: () => void;
  onMissionComplete: (payload: StoryCompletionPayload) => void;
  onNextMission: (nextMissionId: number) => void;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'crate' | 'ledge' | 'raft' | 'obstacle';
  sprite?: 'box1' | 'box2' | 'barrier' | 'rock' | 'log' | 'raft';
  baseX?: number;
  range?: number;
  speed?: number;
  phase?: number;
}

interface WaterPit {
  x: number;
  w: number;
}

interface Collectible {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'coin' | 'gem' | 'powerup' | 'companion';
  powerType?: PowerUpType;
  collected: boolean;
  bobOffset: number;
}

interface StoryEnemy {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  type: EnemyType;
  health: number;
  maxHealth: number;
  alive: boolean;
  facing: 1 | -1;
  fromLeft: boolean;
  patrolMinX: number;
  patrolMaxX: number;
  shootTimer: number;
  dashTimer: number;
  hitFlash: number;
  isBoss: boolean;
  bossActivated?: boolean;
  bossName?: string;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  fromPlayer: boolean;
  damage: number;
  pierce: number;
  color: string;
  life: number;
}

interface CarHazard {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  dir: 1 | -1;
  spriteIdx: number;
  minX: number;
  maxX: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface DamagePopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const VIRTUAL_H = 540;
const GROUND_Y = 444;
const PIT_FLOOR_Y = 560;

export const StoryGameScreen: React.FC<StoryGameScreenProps> = ({
  missionId,
  onExitToMap,
  onMissionComplete,
  onNextMission,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [runNonce, setRunNonce] = useState(0);
  const [gameState, setGameState] = useState<'PLAYING' | 'PAUSED' | 'WIN' | 'DEFEAT'>('PLAYING');
  const gameStateRef = useRef<'PLAYING' | 'PAUSED' | 'WIN' | 'DEFEAT'>('PLAYING');

  const [winSummary, setWinSummary] = useState<StoryCompletionPayload | null>(null);
  const [reviveAdOpen, setReviveAdOpen] = useState(false);
  const [reviveUsed, setReviveUsed] = useState(false);
  const reviveActionRef = useRef<(() => void) | null>(null);

  const [hudStats, setHudStats] = useState({
    health: 100,
    maxHealth: 100,
    healCharges: 2,
    maxHealCharges: 3,
    shieldSec: 0,
    coins: 0,
    gems: 0,
    score: 0,
    progressPct: 0,
    specialCharge: 100,
    weaponLabel: 'Basic Bolt',
    leftWarning: false,
    bossName: '' as string,
    bossHp: 0,
    bossMaxHp: 0,
    rescuedBanner: '' as string,
  });

  const touchInputRef = useRef({
    left: false,
    right: false,
    shootHeld: false,
    jumpQueued: false,
    specialQueued: false,
    healQueued: false,
  });

  const onMissionCompleteRef = useRef(onMissionComplete);
  useEffect(() => {
    onMissionCompleteRef.current = onMissionComplete;
  }, [onMissionComplete]);

  const clearInputsRef = useRef<(() => void) | null>(null);

  const [handedness, setHandedness] = useState(
    () => saveManager.getData().touch_controls.handedness
  );
  useEffect(() => {
    adManager.hideNativeBanner();
    return saveManager.subscribe(() => {
      setHandedness(saveManager.getData().touch_controls.handedness);
    });
  }, []);

  const mission = getStoryMissionDef(missionId);
  const chapter = getChapterForMission(missionId);
  const companionDef = ANIMAL_COMPANIONS.find((a) => a.rescueLevel === missionId);

  useEffect(() => {
    gameStateRef.current = gameState;
    if (gameState !== 'PLAYING') {
      clearInputsRef.current?.();
    }
    if (gameState === 'PAUSED') {
      audioManager.pauseMusic();
    } else if (gameState === 'PLAYING') {
      audioManager.resumeMusic();
    }
  }, [gameState]);

  useEffect(() => {
    setGameState('PLAYING');
    gameStateRef.current = 'PLAYING';
    setWinSummary(null);
    setReviveAdOpen(false);
    setReviveUsed(false);
    touchInputRef.current = {
      left: false,
      right: false,
      shootHeld: false,
      jumpQueued: false,
      specialQueued: false,
      healQueued: false,
    };
  }, [missionId, runNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    audioManager.startMusicFadeIn(mission.isBoss ? 'intense' : 'gameplay');
    audioManager.playNamedSfx('level_start');

    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    // Real repository assets
    const playerImg = loadImg('/graphics/player/player_tileset.png');
    const treeImgs = [
      loadImg('/graphics/objects/tree1.png'),
      loadImg('/graphics/objects/tree2.png'),
    ];
    const houseImgs = [
      loadImg('/graphics/objects/house1.png'),
      loadImg('/graphics/objects/house2.png'),
      loadImg('/graphics/objects/house3.png'),
    ];
    const box1Img = loadImg('/graphics/objects/box1.png');
    const box2Img = loadImg('/graphics/objects/box2.png');
    const barrierImg = loadImg('/graphics/objects/barrier.png');
    const lightImg = loadImg('/graphics/objects/light.png');
    const signImg = loadImg('/graphics/objects/sign.png');
    const carImgs = [
      loadImg('/graphics/cars/green.png'),
      loadImg('/graphics/cars/red.png'),
      loadImg('/graphics/cars/yellow.png'),
      loadImg('/graphics/objects/taxi.png'),
    ];

    // Procedural sprites
    const logSprite = createLogCanvas();
    const raftSprite = createRaftCanvas();
    const rockSprite = createRockCanvas();
    const coinSprite = createCoinCanvas(false);
    const gemSprite = createSpecialCoinCanvas(false);
    const powerSprites: Record<PowerUpType, HTMLCanvasElement> = {
      speed: createPowerUpCanvas('speed'),
      shield: createPowerUpCanvas('shield'),
      life: createPowerUpCanvas('life'),
      rapid: createPowerUpCanvas('rapid'),
      double: createPowerUpCanvas('double'),
      power: createPowerUpCanvas('power'),
    };
    const enemySprites: Partial<Record<EnemyType, HTMLCanvasElement>> = {};
    const getEnemySprite = (t: EnemyType) => {
      if (!enemySprites[t]) enemySprites[t] = createEnemyCanvas(t);
      return enemySprites[t]!;
    };

    // Build level layout cleanly for the specific mission
    const worldWidth = mission.worldWidth;
    const goalX = worldWidth - 150;
    const platforms: Platform[] = [];
    const waterPits: WaterPit[] = [];
    const collectibles: Collectible[] = [];
    const enemies: StoryEnemy[] = [];
    const cars: CarHazard[] = [];
    const sceneryProps: Array<{
      x: number;
      y: number;
      kind: 'tree' | 'house' | 'light' | 'sign';
      idx: number;
      scale: number;
    }> = [];

    // Deterministic pit generation keeping start (0..520) and boss/portal zone (worldWidth-860..worldWidth) solid
    const usableStart = 540;
    const usableEnd = worldWidth - 900;
    const pitCount = mission.waterPitCount;
    const sectorSize = (usableEnd - usableStart) / Math.max(1, pitCount);

    let cursorX = 0;
    for (let i = 0; i < pitCount; i++) {
      const pitW = Math.min(280, 175 + chapter.id * 16 + ((i + missionId) % 2) * 35);
      const pitX = Math.round(usableStart + i * sectorSize + sectorSize * 0.35);
      if (pitX > cursorX + 120) {
        platforms.push({
          x: cursorX,
          y: GROUND_Y,
          w: pitX - cursorX,
          h: VIRTUAL_H - GROUND_Y + 40,
          kind: 'ground',
        });
      }
      waterPits.push({ x: pitX, w: pitW });
      // Floating drifting log/raft across the pit
      platforms.push({
        x: pitX + 16,
        y: GROUND_Y + 8,
        w: 112,
        h: 22,
        kind: 'raft',
        sprite: chapter.id === 2 || chapter.id === 4 ? 'raft' : 'log',
        baseX: pitX + pitW / 2 - 56,
        range: Math.max(24, (pitW - 122) / 2),
        speed: 1.4 + chapter.id * 0.22,
        phase: i * 1.3,
      });
      // Elevated bonus crate over or right after pit
      platforms.push({
        x: pitX + pitW + 60,
        y: GROUND_Y - 104 - (i % 2) * 24,
        w: 120,
        h: 28,
        kind: 'crate',
        sprite: i % 2 === 0 ? 'box1' : 'box2',
      });
      collectibles.push({
        x: pitX + pitW + 84,
        y: GROUND_Y - 142 - (i % 2) * 24,
        w: 26,
        h: 26,
        kind: i % 2 === 0 ? 'gem' : 'coin',
        collected: false,
        bobOffset: i * 0.9,
      });
      cursorX = pitX + pitW;
    }
    // Final ground stretch
    platforms.push({
      x: cursorX,
      y: GROUND_Y,
      w: worldWidth - cursorX + 120,
      h: VIRTUAL_H - GROUND_Y + 40,
      kind: 'ground',
    });

    // Mid-air ledges, obstacles (barriers/rocks), coins, and powerups across the trail
    const stepCount = 7 + mission.missionInChapter;
    for (let s = 0; s < stepCount; s++) {
      const sx = 320 + s * ((worldWidth - 1100) / stepCount);
      const overPit = waterPits.some((p) => sx + 90 > p.x && sx < p.x + p.w);
      if (!overPit) {
        if (s % 2 === 0) {
          platforms.push({
            x: sx,
            y: GROUND_Y - 38,
            w: 44,
            h: 38,
            kind: 'obstacle',
            sprite: chapter.id === 3 ? 'barrier' : s % 4 === 0 ? 'rock' : 'box1',
          });
        }
        platforms.push({
          x: sx + 30,
          y: GROUND_Y - 118 - (s % 3) * 28,
          w: 136,
          h: 26,
          kind: 'ledge',
          sprite: 'box2',
        });
        collectibles.push({
          x: sx + 74,
          y: GROUND_Y - 156 - (s % 3) * 28,
          w: 24,
          h: 24,
          kind: s % 3 === 1 ? 'gem' : 'coin',
          collected: false,
          bobOffset: s * 0.7,
        });
      }
      // Ground coin trail
      collectibles.push({
        x: sx + 10,
        y: overPit ? GROUND_Y - 64 : GROUND_Y - 34,
        w: 22,
        h: 22,
        kind: 'coin',
        collected: false,
        bobOffset: s * 1.1,
      });
    }

    // Power-up pickups distributed along mission
    mission.powerUps.forEach((pType, idx) => {
      const px = 620 + idx * ((worldWidth - 1400) / Math.max(1, mission.powerUps.length));
      collectibles.push({
        x: px,
        y: GROUND_Y - 150,
        w: 28,
        h: 28,
        kind: 'powerup',
        powerType: pType,
        collected: false,
        bobOffset: idx * 1.4,
      });
    });

    // Optional Rescue Companion milestone (missions 3, 8, 13, 18, 23)
    if (companionDef) {
      collectibles.push({
        x: Math.round(worldWidth * 0.68),
        y: GROUND_Y - 46,
        w: 42,
        h: 46,
        kind: 'companion',
        collected: false,
        bobOffset: 0,
      });
    }

    // Traffic Hazards for City Escape & Citadel
    if (mission.hasTrafficHazards) {
      const laneCount = 2 + (chapter.id === 3 ? 1 : 0);
      for (let c = 0; c < laneCount; c++) {
        const minX = 520 + c * 780;
        const maxX = Math.min(worldWidth - 880, minX + 680);
        if (maxX - minX > 260) {
          cars.push({
            x: maxX - 80,
            y: GROUND_Y - 34,
            w: 62,
            h: 34,
            speed: mission.trafficSpeed + c * 22,
            dir: c % 2 === 0 ? -1 : 1,
            spriteIdx: (c + missionId) % carImgs.length,
            minX,
            maxX,
          });
        }
      }
    }

    // Background Scenery Props
    for (let sx = 80; sx < worldWidth; sx += 190) {
      if (chapter.id === 3) {
        sceneryProps.push({
          x: sx,
          y: GROUND_Y,
          kind: sx % 380 === 80 ? 'house' : 'light',
          idx: Math.floor(sx / 190) % houseImgs.length,
          scale: 2.1,
        });
        if (sx % 570 === 80) {
          sceneryProps.push({ x: sx + 85, y: GROUND_Y, kind: 'sign', idx: 0, scale: 1.9 });
        }
      } else {
        sceneryProps.push({
          x: sx,
          y: GROUND_Y,
          kind: 'tree',
          idx: Math.floor(sx / 190) % treeImgs.length,
          scale: 2.4 + (sx % 3) * 0.3,
        });
      }
    }

    // Enemy Stats Factory
    const makeEnemy = (
      id: string,
      type: EnemyType,
      x: number,
      y: number,
      fromLeft: boolean,
      isBoss = false
    ): StoryEnemy => {
      const hpMult = 1 + (chapter.id - 1) * 0.28 + (mission.missionInChapter - 1) * 0.08;
      const baseHp =
        type === 'final_boss'
          ? mission.bossHp ?? 900
          : type === 'miniboss'
          ? mission.bossHp ?? 500
          : type === 'tank' || type === 'guard'
          ? Math.round(72 * hpMult)
          : type === 'berserker' || type === 'summoner'
          ? Math.round(58 * hpMult)
          : Math.round(36 * hpMult);

      const size = type === 'final_boss' ? 112 : type === 'miniboss' ? 84 : 42;
      return {
        id,
        x,
        y: y - size,
        w: size,
        h: size,
        vx: fromLeft ? 105 + chapter.id * 12 : -(68 + chapter.id * 8),
        vy: 0,
        type,
        health: baseHp,
        maxHealth: baseHp,
        alive: true,
        facing: fromLeft ? 1 : -1,
        fromLeft,
        patrolMinX: Math.max(40, x - 180),
        patrolMaxX: Math.min(worldWidth - 200, x + 180),
        shootTimer: 1.2 + Math.random() * 1.4,
        dashTimer: 2.2,
        hitFlash: 0,
        isBoss,
        bossActivated: false,
        bossName: isBoss ? mission.bossName : undefined,
      };
    };

    // Initial Forward Guard Enemies along the horizontal path
    for (let g = 0; g < mission.guardCount; g++) {
      const gx = 560 + g * ((worldWidth - 1350) / Math.max(1, mission.guardCount));
      const eType = mission.guardEnemyPool[g % mission.guardEnemyPool.length];
      enemies.push(makeEnemy(`guard_${g}`, eType, gx, GROUND_Y, false, false));
    }

    // First immediate Left-Flank Pursuer so player sees left-side threats early
    enemies.push(
      makeEnemy('left_init_0', mission.leftWaveEnemyPool[0], 24, GROUND_Y, true, false)
    );

    // Chapter Boss or Final Boss at Boss Arena
    let bossRef: StoryEnemy | null = null;
    if (mission.isBoss && mission.bossType) {
      bossRef = makeEnemy(
        'chapter_boss',
        mission.bossType,
        worldWidth - 360,
        GROUND_Y,
        false,
        true
      );
      enemies.push(bossRef);
    }

    // Player Hero State
    const player = {
      x: 130,
      y: GROUND_Y - 42,
      w: 40,
      h: 40,
      vx: 0,
      vy: 0,
      speed: 295,
      jumpForce: -560,
      gravity: 1380,
      grounded: true,
      facing: 1 as 1 | -1,
      health: 100,
      maxHealth: 100,
      healCharges: 2,
      maxHealCharges: 3,
      invuln: 0,
      shieldTimer: 0,
      weaponMode: 'Basic' as 'Basic' | 'Rapid' | 'Double' | 'Power',
      weaponTimer: 0,
      shootCooldown: 0,
      specialCharge: 100, // Start full so player can immediately try ⚡ Special
      animTimer: 0,
      animFrame: 0,
      safeX: 130,
      safeY: GROUND_Y - 42,
    };

    const projectiles: Projectile[] = [];
    const particles: Particle[] = [];
    const popups: DamagePopup[] = [];

    let cameraX = 0;
    let shakeTimer = 0;
    let elapsedTime = 0;
    let leftWaveTimer = 2.6;
    let leftWaveCounter = 1;
    let leftAlertTimer = 1.6;
    let coinsCollected = 0;
    let gemsCollected = 0;
    let enemiesDefeated = 0;
    let score = 0;
    let rescuedCompanion = false;
    let rescuedBannerTimer = 0;
    let finishTriggered = false;

    const keys: Record<string, boolean> = {};
    const clearAllInputs = () => {
      for (const key of Object.keys(keys)) {
        keys[key] = false;
      }
      touchInputRef.current = {
        left: false,
        right: false,
        shootHeld: false,
        jumpQueued: false,
        specialQueued: false,
        healQueued: false,
      };
    };
    clearInputsRef.current = clearAllInputs;

    reviveActionRef.current = () => {
      clearAllInputs();
      player.health = Math.max(60, Math.round(player.maxHealth * 0.65));
      player.invuln = 2.2;
      player.x = player.safeX;
      player.y = player.safeY - 8;
      player.vx = 0;
      player.vy = 0;
      for (let i = projectiles.length - 1; i >= 0; i--) {
        if (!projectiles[i].fromPlayer) {
          projectiles.splice(i, 1);
        }
      }
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
      audioManager.playNamedSfx('powerup');
    };

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 180
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.7) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 3 + Math.random() * 4,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
        });
      }
    };

    const addPopup = (x: number, y: number, text: string, color: string) => {
      popups.push({ x, y, text, color, life: 0.85 });
    };

    const damagePlayer = (amount: number) => {
      if (player.invuln > 0 || finishTriggered) return;
      if (player.shieldTimer > 0) {
        player.shieldTimer = Math.max(0, player.shieldTimer - 2.5);
        player.invuln = 0.65;
        addPopup(player.x + 20, player.y - 10, 'SHIELDED!', '#38bdf8');
        spawnParticles(player.x + 20, player.y + 20, '#38bdf8', 12, 160);
        audioManager.playNamedSfx('hit_enemy');
        return;
      }
      player.health = Math.max(0, player.health - amount);
      player.invuln = 0.95;
      shakeTimer = 0.22;
      addPopup(player.x + 20, player.y - 12, `-${amount}`, '#f43f5e');
      spawnParticles(player.x + 20, player.y + 20, '#f43f5e', 14, 190);
      audioManager.playNamedSfx('death');
      audioManager.triggerHaptic(28);
      if (player.health <= 0) {
        gameStateRef.current = 'DEFEAT';
        setGameState('DEFEAT');
        audioManager.playNamedSfx('game_over');
      }
    };

    const fireBasicShot = () => {
      if (player.shootCooldown > 0 || gameStateRef.current !== 'PLAYING') return;
      const isRapid = player.weaponMode === 'Rapid';
      const isDouble = player.weaponMode === 'Double';
      const isPower = player.weaponMode === 'Power';

      player.shootCooldown = isRapid ? 0.13 : 0.24;
      const speed = 640 * player.facing;
      const dmg = isPower ? 48 : 26;
      const color = isPower ? '#f472b6' : isRapid ? '#facc15' : '#38bdf8';

      if (isDouble) {
        projectiles.push(
          {
            x: player.x + (player.facing > 0 ? player.w : 0),
            y: player.y + 12,
            vx: speed,
            vy: -35,
            r: 6,
            fromPlayer: true,
            damage: dmg,
            pierce: 1,
            color: '#c084fc',
            life: 1.3,
          },
          {
            x: player.x + (player.facing > 0 ? player.w : 0),
            y: player.y + 24,
            vx: speed,
            vy: 35,
            r: 6,
            fromPlayer: true,
            damage: dmg,
            pierce: 1,
            color: '#c084fc',
            life: 1.3,
          }
        );
      } else {
        projectiles.push({
          x: player.x + (player.facing > 0 ? player.w : 0),
          y: player.y + 18,
          vx: speed,
          vy: 0,
          r: isPower ? 9 : 6,
          fromPlayer: true,
          damage: dmg,
          pierce: isPower ? 2 : 1,
          color,
          life: 1.4,
        });
      }

      audioManager.playNamedSfx(isPower ? 'shoot_power' : 'shoot');
      audioManager.triggerHaptic(8);
    };

    const fireSpecialAttack = () => {
      if (player.specialCharge < 100 || gameStateRef.current !== 'PLAYING') return;
      player.specialCharge = 0;
      shakeTimer = 0.26;
      audioManager.playNamedSfx('shoot_power');
      audioManager.triggerHaptic(32);
      addPopup(player.x + 20, player.y - 22, 'CRYSTAL SURGE!', '#fde047');
      spawnParticles(player.x + 20, player.y + 20, '#38bdf8', 22, 260);

      // Fires piercing bolts BOTH LEFT AND RIGHT to repel left-flank ambushers + forward foes!
      const angles = [-0.26, 0, 0.26];
      for (const dir of [-1, 1] as const) {
        for (const a of angles) {
          projectiles.push({
            x: player.x + 20,
            y: player.y + 18,
            vx: Math.cos(a) * 690 * dir,
            vy: Math.sin(a) * 690,
            r: 10,
            fromPlayer: true,
            damage: 65,
            pierce: 3,
            color: '#fde047',
            life: 1.5,
          });
        }
      }
    };

    const triggerHeal = () => {
      if (gameStateRef.current !== 'PLAYING') return;
      if (player.healCharges <= 0) {
        addPopup(player.x + 20, player.y - 16, 'NO POTIONS', '#94a3b8');
        return;
      }
      if (player.health >= player.maxHealth) {
        addPopup(player.x + 20, player.y - 16, 'FULL HP!', '#4ade80');
        return;
      }
      player.healCharges -= 1;
      const healed = Math.min(player.maxHealth - player.health, 35);
      player.health += healed;
      player.invuln = Math.max(player.invuln, 0.6);
      addPopup(player.x + 20, player.y - 18, `+${healed} HP`, '#4ade80');
      spawnParticles(player.x + 20, player.y + 20, '#4ade80', 18, 175);
      audioManager.playNamedSfx('powerup');
      audioManager.triggerHaptic(18);
    };

    const doJump = () => {
      if (player.grounded && gameStateRef.current === 'PLAYING') {
        player.vy = player.jumpForce;
        player.grounded = false;
        audioManager.playNamedSfx('hop');
        audioManager.triggerHaptic(10);
        spawnParticles(player.x + 20, player.y + 40, chapter.groundTrim, 6, 90);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (e.code === 'Escape' || k === 'p') {
        const next = gameStateRef.current === 'PAUSED' ? 'PLAYING' : gameStateRef.current === 'PLAYING' ? 'PAUSED' : gameStateRef.current;
        if (next !== gameStateRef.current) {
          gameStateRef.current = next;
          setGameState(next);
        }
        return;
      }
      if (k === ' ' || k === 'arrowup' || k === 'w') {
        e.preventDefault();
        doJump();
      }
      if (k === 'f' || k === 'x' || k === 'enter') {
        fireBasicShot();
      }
      if (k === 'e' || k === 'shift') {
        fireSpecialAttack();
      }
      if (k === 'h' || k === 'q') {
        triggerHeal();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAllInputs);

    // ResizeObserver for crisp responsive Android Portrait & Landscape + Desktop viewport
    const MIN_VIEW_W = 680;
    let viewW = 960;
    let viewH = VIRTUAL_H;
    let renderScale = 1;
    let renderOffsetY = 0;
    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(300, Math.floor(rect.width));
      const ch = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }
      const scaleCss = Math.min(ch / VIRTUAL_H, cw / MIN_VIEW_W);
      renderScale = scaleCss * dpr;
      viewW = cw / Math.max(0.2, scaleCss);
      viewH = ch / Math.max(0.2, scaleCss);
      renderOffsetY = Math.max(0, (viewH - VIRTUAL_H) * 0.44);
    };
    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(container);

    let lastNow = performance.now();
    let hudTick = 0;
    let rafId = 0;

    const update = (dt: number) => {
      if (gameStateRef.current !== 'PLAYING') return;

      elapsedTime += dt;
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (leftAlertTimer > 0) leftAlertTimer = Math.max(0, leftAlertTimer - dt);
      if (rescuedBannerTimer > 0) rescuedBannerTimer = Math.max(0, rescuedBannerTimer - dt);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.shieldTimer > 0) player.shieldTimer = Math.max(0, player.shieldTimer - dt);
      if (player.shootCooldown > 0) player.shootCooldown = Math.max(0, player.shootCooldown - dt);
      if (player.weaponTimer > 0) {
        player.weaponTimer -= dt;
        if (player.weaponTimer <= 0) player.weaponMode = 'Basic';
      }
      player.specialCharge = Math.min(100, player.specialCharge + dt * 9);

      // Process queued mobile touch events
      if (touchInputRef.current.jumpQueued) {
        touchInputRef.current.jumpQueued = false;
        doJump();
      }
      if (touchInputRef.current.specialQueued) {
        touchInputRef.current.specialQueued = false;
        fireSpecialAttack();
      }
      if (touchInputRef.current.healQueued) {
        touchInputRef.current.healQueued = false;
        triggerHeal();
      }
      if (touchInputRef.current.shootHeld || keys['f'] || keys['x']) {
        fireBasicShot();
      }

      // Move oscillating rafts first so rider tracks cleanly
      for (const p of platforms) {
        if (p.kind === 'raft' && p.baseX !== undefined && p.range !== undefined && p.speed !== undefined) {
          const prevX = p.x;
          p.x = p.baseX + Math.sin(elapsedTime * p.speed + (p.phase ?? 0)) * p.range;
          const dx = p.x - prevX;
          if (
            player.grounded &&
            player.x + player.w > prevX &&
            player.x < prevX + p.w &&
            Math.abs(player.y + player.h - p.y) <= 6
          ) {
            player.x += dx;
          }
        }
      }

      // Horizontal Movement
      const moveLeft = keys['arrowleft'] || keys['a'] || touchInputRef.current.left;
      const moveRight = keys['arrowright'] || keys['d'] || touchInputRef.current.right;
      if (moveLeft && !moveRight) {
        player.vx = -player.speed;
        player.facing = -1;
      } else if (moveRight && !moveLeft) {
        player.vx = player.speed;
        player.facing = 1;
      } else {
        player.vx = 0;
      }

      if (Math.abs(player.vx) > 1) {
        player.animTimer += dt * 9;
        player.animFrame = Math.floor(player.animTimer) % 3;
      } else {
        player.animFrame = 0;
      }

      const prevX = player.x;
      player.x = Math.max(0, Math.min(worldWidth - player.w, player.x + player.vx * dt));

      // Side collision against solid ground obstacles (can still stand on top!)
      for (const p of platforms) {
        if (p.kind !== 'obstacle') continue;
        if (
          player.x + player.w > p.x &&
          player.x < p.x + p.w &&
          player.y + player.h > p.y + 6 &&
          player.y < p.y + p.h
        ) {
          if (prevX + player.w <= p.x + 4) {
            player.x = p.x - player.w;
          } else if (prevX >= p.x + p.w - 4) {
            player.x = p.x + p.w;
          }
        }
      }

      // Gravity & Vertical platform landing
      const prevBottom = player.y + player.h;
      player.vy = Math.min(820, player.vy + player.gravity * dt);
      player.y += player.vy * dt;
      player.grounded = false;

      for (const p of platforms) {
        if (
          player.x + player.w - 4 > p.x &&
          player.x + 4 < p.x + p.w &&
          player.vy >= 0 &&
          prevBottom <= p.y + 16 &&
          player.y + player.h >= p.y
        ) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.grounded = true;
          if (p.kind === 'ground') {
            player.safeX = Math.max(40, Math.min(p.x + p.w - 50, player.x));
            player.safeY = GROUND_Y - player.h;
          }
        }
      }

      // Water / Acid pit fall check
      if (player.y > PIT_FLOOR_Y) {
        damagePlayer(25);
        if (player.health > 0) {
          player.x = player.safeX;
          player.y = player.safeY - 12;
          player.vx = 0;
          player.vy = 0;
          audioManager.playNamedSfx('splash');
        }
      }

      // Smooth Horizontal Camera
      const targetCam = Math.max(0, Math.min(worldWidth - viewW, player.x - viewW * 0.36));
      cameraX += (targetCam - cameraX) * Math.min(1, dt * 8);

      // Left-Flank Pursuer Wave Spawner (Enemies actively approaching from the LEFT!)
      leftWaveTimer -= dt;
      if (leftWaveTimer <= 0 && !finishTriggered) {
        leftWaveTimer = mission.leftWaveIntervalSec;
        const spawnX = Math.max(12, cameraX - 38);
        const pool = mission.leftWaveEnemyPool;
        const eType = pool[leftWaveCounter % pool.length];
        leftWaveCounter++;
        // Spawn behind/left of player chasing rightward
        if (player.x - spawnX > 120) {
          enemies.push(makeEnemy(`left_wave_${leftWaveCounter}`, eType, spawnX, GROUND_Y, true, false));
          leftAlertTimer = 1.65;
        }
      }

      // Update Traffic Car Hazards
      for (const car of cars) {
        car.x += car.dir * car.speed * dt;
        if (car.x < car.minX) {
          car.x = car.minX;
          car.dir = 1;
        } else if (car.x > car.maxX) {
          car.x = car.maxX;
          car.dir = -1;
        }
        if (
          player.x + player.w - 6 > car.x &&
          player.x + 6 < car.x + car.w &&
          player.y + player.h - 4 > car.y &&
          player.y + 4 < car.y + car.h
        ) {
          damagePlayer(24);
        }
      }

      // Update Enemies & Boss AI
      for (const en of enemies) {
        if (!en.alive) continue;
        if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);

        if (en.isBoss) {
          const distToBoss = Math.abs(player.x - en.x);
          if (!en.bossActivated && distToBoss < 580) {
            en.bossActivated = true;
            audioManager.playNamedSfx('boss_intro');
            addPopup(en.x, en.y - 20, `BOSS: ${en.bossName}!`, '#f43f5e');
          }
          if (en.bossActivated) {
            const dx = player.x - en.x;
            en.facing = dx >= 0 ? 1 : -1;
            en.x += en.facing * (70 + chapter.id * 10) * dt;
            en.x = Math.max(worldWidth - 820, Math.min(worldWidth - 210, en.x));

            en.shootTimer -= dt;
            if (en.shootTimer <= 0) {
              en.shootTimer = Math.max(0.85, 1.8 - chapter.id * 0.14);
              const aim = Math.atan2(player.y - en.y, player.x - en.x);
              for (const offset of [-0.18, 0, 0.18]) {
                projectiles.push({
                  x: en.x + en.w / 2,
                  y: en.y + en.h * 0.45,
                  vx: Math.cos(aim + offset) * 340,
                  vy: Math.sin(aim + offset) * 340,
                  r: 9,
                  fromPlayer: false,
                  damage: 18,
                  pierce: 1,
                  color: '#fb7185',
                  life: 2.5,
                });
              }
              audioManager.playNamedSfx('boss_attack');
            }
          }
        } else if (en.fromLeft) {
          // Left-approaching enemies actively pursue player from LEFT -> RIGHT
          const dx = player.x - en.x;
          en.facing = dx >= -10 ? 1 : -1;
          const speed = (128 + chapter.id * 14) * (en.type === 'dasher' ? 1.35 : 1);
          en.x += en.facing * speed * dt;

          // Leaps slightly over water pits while chasing!
          const overPit = waterPits.some((p) => en.x + en.w > p.x && en.x < p.x + p.w);
          if (overPit && en.y + en.h >= GROUND_Y - 2) {
            en.vy = -370;
          }
          en.vy += 1200 * dt;
          en.y = Math.min(GROUND_Y - en.h, en.y + en.vy * dt);
          if (en.y + en.h >= GROUND_Y) en.vy = 0;
        } else {
          // Patrol enemies
          en.x += en.vx * dt;
          if (en.x <= en.patrolMinX) {
            en.x = en.patrolMinX;
            en.vx = Math.abs(en.vx);
          } else if (en.x >= en.patrolMaxX) {
            en.x = en.patrolMaxX;
            en.vx = -Math.abs(en.vx);
          }
          en.facing = en.vx >= 0 ? 1 : -1;

          // Ranged enemies fire at player when in range
          if (
            en.type === 'spitter' ||
            en.type === 'sniper' ||
            en.type === 'summoner' ||
            en.type === 'tank'
          ) {
            const dx = player.x - en.x;
            if (Math.abs(dx) < 420) {
              en.facing = dx >= 0 ? 1 : -1;
              en.shootTimer -= dt;
              if (en.shootTimer <= 0) {
                en.shootTimer = en.type === 'sniper' ? 2.1 : 2.6;
                projectiles.push({
                  x: en.x + en.w / 2,
                  y: en.y + en.h * 0.45,
                  vx: en.facing * 295,
                  vy: 0,
                  r: 6,
                  fromPlayer: false,
                  damage: 14,
                  pierce: 1,
                  color: '#a855f7',
                  life: 2.0,
                });
                audioManager.playNamedSfx('enemy_attack');
              }
            }
          }
        }

        // Player contact damage
        if (
          player.x + player.w - 6 > en.x &&
          player.x + 6 < en.x + en.w &&
          player.y + player.h - 4 > en.y &&
          player.y + 4 < en.y + en.h
        ) {
          damagePlayer(en.isBoss ? 25 : 15);
        }
      }

      // Update Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        if (pr.life <= 0 || pr.x < cameraX - 120 || pr.x > cameraX + viewW + 120) {
          projectiles.splice(i, 1);
          continue;
        }

        if (pr.fromPlayer) {
          let hitRemoved = false;
          for (const en of enemies) {
            if (!en.alive) continue;
            if (
              pr.x + pr.r > en.x &&
              pr.x - pr.r < en.x + en.w &&
              pr.y + pr.r > en.y &&
              pr.y - pr.r < en.y + en.h
            ) {
              en.health -= pr.damage;
              en.hitFlash = 0.14;
              en.x += (pr.vx > 0 ? 1 : -1) * (en.isBoss ? 4 : 14);
              pr.pierce--;
              player.specialCharge = Math.min(100, player.specialCharge + 8);
              addPopup(en.x + en.w / 2, en.y - 6, `-${pr.damage}`, '#fde047');
              spawnParticles(pr.x, pr.y, pr.color, 7, 130);

              if (en.health <= 0) {
                en.alive = false;
                enemiesDefeated++;
                coinsCollected += en.isBoss ? 30 : 4;
                score += en.isBoss ? 500 : 80;
                player.specialCharge = Math.min(100, player.specialCharge + 18);
                if (enemiesDefeated % 4 === 0 && player.healCharges < player.maxHealCharges) {
                  player.healCharges += 1;
                  addPopup(player.x + 20, player.y - 26, '+1 HEAL POTION!', '#4ade80');
                }
                spawnParticles(
                  en.x + en.w / 2,
                  en.y + en.h / 2,
                  en.isBoss ? '#f43f5e' : '#34d399',
                  en.isBoss ? 34 : 16,
                  240
                );
                audioManager.playNamedSfx(en.isBoss ? 'boss_defeat' : 'enemy_death');
                if (en.isBoss) {
                  shakeTimer = 0.45;
                  addPopup(en.x + en.w / 2, en.y - 24, 'BOSS DEFEATED!', '#4ade80');
                }
              } else {
                audioManager.playNamedSfx('hit_enemy');
              }

              if (pr.pierce <= 0) {
                projectiles.splice(i, 1);
                hitRemoved = true;
                break;
              }
            }
          }
          if (hitRemoved) continue;
        } else {
          // Enemy projectile vs player
          if (
            pr.x + pr.r > player.x + 4 &&
            pr.x - pr.r < player.x + player.w - 4 &&
            pr.y + pr.r > player.y + 4 &&
            pr.y - pr.r < player.y + player.h - 4
          ) {
            projectiles.splice(i, 1);
            damagePlayer(pr.damage);
          }
        }
      }

      // Collectibles
      for (const col of collectibles) {
        if (col.collected) continue;
        if (
          player.x + player.w > col.x &&
          player.x < col.x + col.w &&
          player.y + player.h > col.y &&
          player.y < col.y + col.h
        ) {
          col.collected = true;
          if (col.kind === 'coin') {
            coinsCollected += 5;
            score += 50;
            player.specialCharge = Math.min(100, player.specialCharge + 6);
            audioManager.playNamedSfx('coin');
            addPopup(col.x, col.y, '+5 COINS', '#fbbf24');
          } else if (col.kind === 'gem') {
            gemsCollected += 1;
            score += 150;
            player.specialCharge = Math.min(100, player.specialCharge + 15);
            audioManager.playNamedSfx('special_coin');
            addPopup(col.x, col.y, '+1 GEM', '#38bdf8');
          } else if (col.kind === 'companion' && companionDef) {
            rescuedCompanion = true;
            score += 300;
            coinsCollected += 25;
            rescuedBannerTimer = 3.2;
            audioManager.playNamedSfx('achievement');
            addPopup(col.x, col.y - 12, `RESCUED ${companionDef.name}!`, '#4ade80');
          } else if (col.kind === 'powerup' && col.powerType) {
            audioManager.playNamedSfx('powerup');
            if (col.powerType === 'life') {
              const healed = Math.min(player.maxHealth - player.health, 40);
              player.health += healed;
              if (healed < 15 && player.healCharges < player.maxHealCharges) {
                player.healCharges += 1;
                addPopup(col.x, col.y, '+1 HEAL POTION', '#4ade80');
              } else {
                addPopup(col.x, col.y, `+${Math.max(40, healed)} HP`, '#4ade80');
              }
            } else if (col.powerType === 'shield') {
              player.shieldTimer = 10;
              addPopup(col.x, col.y, 'SHIELD ON!', '#38bdf8');
            } else if (col.powerType === 'speed') {
              player.speed = 365;
              addPopup(col.x, col.y, 'TURBO SPEED!', '#38bdf8');
            } else if (col.powerType === 'rapid') {
              player.weaponMode = 'Rapid';
              player.weaponTimer = 14;
              addPopup(col.x, col.y, 'RAPID FIRE!', '#facc15');
            } else if (col.powerType === 'double') {
              player.weaponMode = 'Double';
              player.weaponTimer = 14;
              addPopup(col.x, col.y, 'DOUBLE SHOT!', '#c084fc');
            } else if (col.powerType === 'power') {
              player.weaponMode = 'Power';
              player.weaponTimer = 14;
              addPopup(col.x, col.y, 'POWER BLAST!', '#f472b6');
            }
          }
          spawnParticles(col.x + col.w / 2, col.y + col.h / 2, '#fde047', 10, 140);
        }
      }

      // Particles & Damage Popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.y -= 36 * dt;
        pp.life -= dt;
        if (pp.life <= 0) popups.splice(i, 1);
      }

      // Portal Win Condition (Boss must be defeated on Boss Missions!)
      const bossAlive = bossRef ? bossRef.alive : false;
      if (!finishTriggered && !bossAlive && player.x + player.w >= goalX) {
        finishTriggered = true;
        const hpRatio = player.health / player.maxHealth;
        const stars = hpRatio >= 0.7 && gemsCollected >= 2 ? 3 : hpRatio >= 0.4 ? 2 : 1;
        const finalScore = score + player.health * 5 + enemiesDefeated * 25;
        const payload: StoryCompletionPayload = {
          missionId,
          stars,
          gems: gemsCollected,
          score: finalScore,
          timeSec: Math.round(elapsedTime),
          coins: coinsCollected,
          rescuedAnimalId: rescuedCompanion ? companionDef?.id : undefined,
        };
        gameStateRef.current = 'WIN';
        setWinSummary(payload);
        setGameState('WIN');
        audioManager.playNamedSfx('victory');
        onMissionCompleteRef.current(payload);
      }

      // Periodic HUD React sync (~15Hz)
      hudTick += dt;
      if (hudTick >= 0.065) {
        hudTick = 0;
        const pct = Math.max(0, Math.min(100, Math.round((player.x / Math.max(1, goalX)) * 100)));
        setHudStats({
          health: Math.round(player.health),
          maxHealth: player.maxHealth,
          healCharges: player.healCharges,
          maxHealCharges: player.maxHealCharges,
          shieldSec: Math.ceil(player.shieldTimer),
          coins: coinsCollected,
          gems: gemsCollected,
          score: score + enemiesDefeated * 20,
          progressPct: pct,
          specialCharge: Math.floor(player.specialCharge),
          weaponLabel: `${player.weaponMode} Shot`,
          leftWarning: leftAlertTimer > 0,
          bossName: bossRef && bossRef.bossActivated && bossRef.alive ? bossRef.bossName ?? '' : '',
          bossHp: bossRef ? Math.max(0, Math.round(bossRef.health)) : 0,
          bossMaxHp: bossRef ? bossRef.maxHealth : 1,
          rescuedBanner: rescuedBannerTimer > 0 && companionDef ? `${companionDef.name} Rescued!` : '',
        });
      }
    };

    const render = () => {
      ctx.save();
      ctx.scale(renderScale, renderScale);

      // Edge-to-edge Sky gradient covering full mobile portrait & landscape viewports
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, chapter.skyTop);
      sky.addColorStop(1, chapter.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      // Parallax Hills anchored cleanly to gameplay horizon
      ctx.fillStyle = chapter.hillColor;
      const horizonY = VIRTUAL_H + renderOffsetY;
      for (let hx = -((cameraX * 0.25) % 320) - 320; hx < viewW + 320; hx += 320) {
        ctx.beginPath();
        ctx.moveTo(hx, horizonY);
        ctx.lineTo(hx + 140, 240 + renderOffsetY);
        ctx.lineTo(hx + 320, horizonY);
        ctx.closePath();
        ctx.fill();
      }
      if (viewH > horizonY) {
        ctx.fillStyle = chapter.groundColor;
        ctx.fillRect(0, horizonY - 2, viewW, viewH - horizonY + 4);
      }

      const sxShake = shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      const syShake = shakeTimer > 0 ? (Math.random() - 0.5) * 6 : 0;
      ctx.translate(-cameraX + sxShake, renderOffsetY + syShake);

      // Background Scenery Props (Real Repo Assets!)
      for (const prop of sceneryProps) {
        if (prop.x < cameraX - 220 || prop.x > cameraX + viewW + 220) continue;
        let img: HTMLImageElement | undefined;
        if (prop.kind === 'tree') img = treeImgs[prop.idx];
        else if (prop.kind === 'house') img = houseImgs[prop.idx];
        else if (prop.kind === 'light') img = lightImg;
        else img = signImg;

        if (img && img.complete && img.naturalWidth > 0) {
          const w = img.naturalWidth * prop.scale;
          const h = img.naturalHeight * prop.scale;
          ctx.save();
          ctx.globalAlpha = prop.kind === 'house' ? 0.52 : 0.72;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, prop.x, prop.y - h, w, h);
          ctx.restore();
        }
      }

      // Water / Swamp Pits
      for (const pit of waterPits) {
        if (pit.x + pit.w < cameraX - 60 || pit.x > cameraX + viewW + 60) continue;
        ctx.fillStyle = chapter.hazardColor;
        ctx.fillRect(pit.x, GROUND_Y + 14, pit.w, viewH - GROUND_Y + 80);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        const waveShift = (elapsedTime * 50) % 40;
        for (let wx = pit.x + waveShift; wx < pit.x + pit.w - 18; wx += 40) {
          ctx.fillRect(wx, GROUND_Y + 22, 22, 4);
        }
      }

      // Platforms, Rafts, Obstacles
      for (const p of platforms) {
        if (p.x + p.w < cameraX - 60 || p.x > cameraX + viewW + 60) continue;
        if (p.kind === 'ground') {
          ctx.fillStyle = chapter.groundColor;
          ctx.fillRect(p.x, p.y, p.w, Math.max(p.h, viewH - p.y + 80));
          ctx.fillStyle = chapter.groundTrim;
          ctx.fillRect(p.x, p.y, p.w, 6);
        } else if (p.kind === 'raft') {
          const sprite = p.sprite === 'raft' ? raftSprite : logSprite;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sprite, p.x, p.y - 4, p.w, p.h + 8);
        } else if (p.kind === 'obstacle') {
          ctx.imageSmoothingEnabled = false;
          if (p.sprite === 'barrier' && barrierImg.complete && barrierImg.naturalWidth > 0) {
            ctx.drawImage(barrierImg, p.x, p.y, p.w, p.h);
          } else if (p.sprite === 'rock') {
            ctx.drawImage(rockSprite, p.x, p.y, p.w, p.h);
          } else if (box1Img.complete && box1Img.naturalWidth > 0) {
            ctx.drawImage(box1Img, p.x, p.y, p.w, p.h);
          } else {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(p.x, p.y, p.w, p.h);
          }
        } else {
          // Crate / Ledge platform
          const box = p.sprite === 'box2' ? box2Img : box1Img;
          ctx.imageSmoothingEnabled = false;
          if (box.complete && box.naturalWidth > 0) {
            const tileW = 34;
            for (let bx = p.x; bx < p.x + p.w - 4; bx += tileW) {
              const drawW = Math.min(tileW, p.x + p.w - bx);
              ctx.drawImage(box, bx, p.y, drawW, p.h);
            }
          } else {
            ctx.fillStyle = '#065f46';
            ctx.fillRect(p.x, p.y, p.w, p.h);
          }
        }
      }

      // Cars in City Escape / Citadel
      for (const car of cars) {
        if (car.x + car.w < cameraX - 80 || car.x > cameraX + viewW + 80) continue;
        const cImg = carImgs[car.spriteIdx];
        if (cImg && cImg.complete && cImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(car.x + car.w / 2, car.y + car.h / 2);
          ctx.imageSmoothingEnabled = false;
          if (car.spriteIdx === 3) {
            // taxi.png faces downward in source PNG (16x21); rotate to orient horizontally
            ctx.rotate(car.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
            ctx.drawImage(cImg, -car.h / 2, -car.w / 2, car.h, car.w);
          } else {
            ctx.scale(car.dir > 0 ? -1 : 1, 1);
            ctx.drawImage(cImg, -car.w / 2, -car.h / 2, car.w, car.h);
          }
          ctx.restore();
        }
      }

      // Collectibles (Coins, Gems, PowerUps, Rescued Companion Cage)
      for (const col of collectibles) {
        if (col.collected) continue;
        if (col.x + col.w < cameraX - 40 || col.x > cameraX + viewW + 40) continue;
        const bobY = col.y + Math.sin(elapsedTime * 4.5 + col.bobOffset) * 4;
        ctx.imageSmoothingEnabled = false;
        if (col.kind === 'coin') {
          ctx.drawImage(coinSprite, col.x, bobY, col.w, col.h);
        } else if (col.kind === 'gem') {
          ctx.drawImage(gemSprite, col.x, bobY, col.w, col.h);
        } else if (col.kind === 'powerup' && col.powerType) {
          ctx.drawImage(powerSprites[col.powerType], col.x, bobY, col.w, col.h);
        } else if (col.kind === 'companion') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
          ctx.fillRect(col.x - 4, col.y - 4, col.w + 8, col.h + 8);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          ctx.strokeRect(col.x, col.y, col.w, col.h);
          // Handcrafted vector paw emblem inside rescue cage
          const cx = col.x + col.w / 2;
          const cy = col.y + col.h * 0.58;
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 4, 8, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          for (const [ox, oy] of [
            [-7, -5],
            [-2.5, -8],
            [2.5, -8],
            [7, -5],
          ]) {
            ctx.beginPath();
            ctx.arc(cx + ox, cy + oy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fef3c7';
          ctx.fillText('RESCUE', cx, col.y - 8);
        }
      }

      // Exit Crystal Portal
      const bossBlocking = Boolean(bossRef && bossRef.alive);
      const pulse = 0.8 + Math.sin(elapsedTime * 5) * 0.2;
      ctx.save();
      ctx.fillStyle = bossBlocking ? 'rgba(244, 63, 94, 0.28)' : 'rgba(52, 211, 153, 0.32)';
      ctx.beginPath();
      ctx.ellipse(goalX + 24, GROUND_Y - 58, 28 * pulse, 58 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = bossBlocking ? '#fb7185' : '#4ade80';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(bossBlocking ? 'BOSS LOCK' : 'EXIT PORTAL', goalX + 24, GROUND_Y - 124);
      ctx.restore();

      // Enemies + HP Bars
      for (const en of enemies) {
        if (!en.alive) continue;
        if (en.x + en.w < cameraX - 80 || en.x > cameraX + viewW + 80) continue;
        const spr = getEnemySprite(en.type);
        ctx.save();
        ctx.translate(en.x + en.w / 2, en.y + en.h / 2);
        ctx.scale(en.facing > 0 ? 1 : -1, 1);
        ctx.imageSmoothingEnabled = false;
        if (en.hitFlash > 0) {
          ctx.filter = 'brightness(2.4) contrast(1.4)';
        }
        ctx.drawImage(spr, -en.w / 2, -en.h / 2, en.w, en.h);
        ctx.restore();

        // Enemy HP bar
        if (en.isBoss || en.health < en.maxHealth || en.fromLeft) {
          const barW = en.isBoss ? 110 : 44;
          const barH = en.isBoss ? 8 : 5;
          const bx = en.x + en.w / 2 - barW / 2;
          const by = en.y - 12;
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(bx, by, barW, barH);
          ctx.fillStyle = en.isBoss ? '#f43f5e' : en.fromLeft ? '#fb923c' : '#22c55e';
          ctx.fillRect(bx + 1, by + 1, Math.max(0, ((barW - 2) * en.health) / en.maxHealth), barH - 2);
        }
      }

      // Projectiles
      for (const pr of projectiles) {
        ctx.save();
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Player Frog Hero (using actual player_tileset.png sprite!)
      const blinkHide = player.invuln > 0 && Math.floor(player.invuln * 18) % 2 === 0;
      if (!blinkHide) {
        ctx.save();
        ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
        if (player.shieldTimer > 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (playerImg.complete && playerImg.naturalWidth > 0) {
          const row = player.grounded ? player.animFrame : 1;
          ctx.scale(player.facing > 0 ? -2.6 : 2.6, 2.6);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(playerImg, 0, row * 16, 16, 16, -8, -8, 16, 16);
        } else {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(-20, -20, 40, 40);
        }
        ctx.restore();
      }

      // Particles & Floating Damage Numbers
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      for (const pp of popups) {
        ctx.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.4));
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      update(dt);
      render();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      clearInputsRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAllInputs);
    };
  }, [missionId, runNonce]);

  const handleRestart = () => {
    audioManager.playNamedSfx('click');
    setRunNonce((n) => n + 1);
  };

  const togglePause = () => {
    audioManager.playNamedSfx('click');
    setGameState((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
  };

  const movementPad = (
    <div className="flex gap-2 sm:gap-3 pointer-events-auto">
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          touchInputRef.current.left = true;
        }}
        onPointerUp={() => {
          touchInputRef.current.left = false;
        }}
        onPointerCancel={() => {
          touchInputRef.current.left = false;
        }}
        className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-slate-900/85 border-2 border-white/45 flex items-center justify-center active:bg-white/35 shadow-lg touch-none select-none cursor-pointer"
        aria-label="Move Left"
      >
        <MoveArrowIcon direction="left" className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          touchInputRef.current.right = true;
        }}
        onPointerUp={() => {
          touchInputRef.current.right = false;
        }}
        onPointerCancel={() => {
          touchInputRef.current.right = false;
        }}
        className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-slate-900/85 border-2 border-white/45 flex items-center justify-center active:bg-white/35 shadow-lg touch-none select-none cursor-pointer"
        aria-label="Move Right"
      >
        <MoveArrowIcon direction="right" className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>
    </div>
  );

  const actionPad = (
    <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto">
      {/* Compact Ability Row: Heal + Special */}
      <div className="flex gap-2 items-center">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (hudStats.healCharges <= 0) return;
            touchInputRef.current.healQueued = true;
          }}
          disabled={hudStats.healCharges <= 0}
          className={`w-11 h-11 sm:w-13 sm:h-13 rounded-xl border-2 flex flex-col items-center justify-center font-black shadow-lg touch-none select-none transition-transform cursor-pointer ${
            hudStats.healCharges > 0 && hudStats.health < hudStats.maxHealth
              ? 'bg-gradient-to-br from-emerald-400 to-green-600 border-emerald-200 text-slate-950 animate-pulse active:scale-95'
              : hudStats.healCharges > 0
              ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200 active:scale-95'
              : 'bg-slate-900/75 border-white/20 text-slate-500 opacity-60 cursor-not-allowed'
          }`}
          aria-label="Heal"
        >
          <HealPotionIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-[9px] leading-none mt-0.5 tabular-nums">{hudStats.healCharges}</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (hudStats.specialCharge < 100) return;
            touchInputRef.current.specialQueued = true;
          }}
          disabled={hudStats.specialCharge < 100}
          className={`w-11 h-11 sm:w-13 sm:h-13 rounded-xl border-2 flex flex-col items-center justify-center font-black shadow-lg touch-none select-none transition-transform cursor-pointer ${
            hudStats.specialCharge >= 100
              ? 'bg-gradient-to-br from-amber-400 to-orange-500 border-yellow-200 text-slate-950 animate-pulse active:scale-95'
              : 'bg-slate-900/75 border-white/20 text-slate-400 opacity-65 cursor-not-allowed'
          }`}
          aria-label="Special Attack"
        >
          <EnergyBoltIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-[9px] leading-none mt-0.5 tabular-nums">{hudStats.specialCharge}%</span>
        </button>
      </div>

      {/* Primary Row: Jump + Shoot */}
      <div className="flex gap-2 sm:gap-2.5 items-end">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            touchInputRef.current.jumpQueued = true;
          }}
          className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500/90 border-2 border-emerald-200 flex items-center justify-center active:scale-95 shadow-lg touch-none select-none cursor-pointer"
          aria-label="Jump"
        >
          <JumpLeapIcon className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            touchInputRef.current.shootHeld = true;
          }}
          onPointerUp={() => {
            touchInputRef.current.shootHeld = false;
          }}
          onPointerCancel={() => {
            touchInputRef.current.shootHeld = false;
          }}
          className="w-15 h-15 sm:w-19 sm:h-19 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 border-2 border-cyan-200 flex items-center justify-center active:scale-95 shadow-xl shadow-black/50 touch-none select-none cursor-pointer"
          aria-label="Shoot"
        >
          <BlasterShotIcon className="w-7 h-7 sm:w-8 sm:h-8" />
        </button>
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="w-full h-full bg-[#050817] text-white relative overflow-hidden select-none touch-none cursor-default"
    >
      {/* Top HUD (Safe-Area Inset Aware) */}
      <div
        style={{
          paddingTop: 'calc(8px + var(--sai-top))',
          paddingLeft: 'calc(10px + var(--sai-left))',
          paddingRight: 'calc(10px + var(--sai-right))',
        }}
        className="absolute top-0 inset-x-0 z-20 pb-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent pointer-events-none flex flex-col gap-1.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800 rounded-xl font-bold text-xs sm:text-sm border border-white/25 cursor-pointer"
            >
              <PauseBarsIcon className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
            <div className="bg-black/60 px-2.5 py-1 rounded-xl border border-white/12 max-w-[44vw] sm:max-w-none">
              <div className="font-bold text-[11px] sm:text-sm text-emerald-400 leading-tight truncate">
                Ch.{chapter.id}: {chapter.name}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-300 leading-tight truncate">
                M{missionId}: {mission.name} · {hudStats.weaponLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 text-[11px] sm:text-sm font-bold tabular-nums">
            <div className="flex items-center gap-1.5 bg-black/65 px-2 py-1 rounded-xl border border-white/15">
              {hudStats.shieldSec > 0 ? (
                <ShieldIcon className="w-4 h-4" />
              ) : (
                <HeartIcon className="w-4 h-4" />
              )}
              <div className="w-12 sm:w-22 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-white/20">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${(hudStats.health / hudStats.maxHealth) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-200">{hudStats.health}</span>
            </div>
            <div className="inline-flex items-center gap-1 bg-black/65 px-2 py-1 rounded-xl border border-emerald-400/35 text-emerald-300">
              <HealPotionIcon className="w-3.5 h-3.5" />
              <span>{hudStats.healCharges}</span>
            </div>
            <div className="inline-flex items-center gap-1 bg-black/65 px-2 py-1 rounded-xl border border-white/15">
              <CoinIcon className="w-3.5 h-3.5" />
              <span>{hudStats.coins}</span>
            </div>
            <div className="hidden sm:inline-flex items-center gap-1 bg-black/65 px-2 py-1 rounded-xl border border-white/15">
              <GemCrystalIcon className="w-3.5 h-3.5" />
              <span>{hudStats.gems}</span>
            </div>
          </div>
        </div>

        {/* Mission Progress Bar */}
        <div className="flex items-center gap-2 max-w-md w-full mx-auto bg-black/60 px-3 py-1 rounded-full border border-white/15">
          <span className="text-[10px] font-bold text-emerald-300 shrink-0">PROGRESS</span>
          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
              style={{ width: `${hudStats.progressPct}%` }}
            />
          </div>
          <span className="text-[10px] font-bold text-white shrink-0 tabular-nums">
            {hudStats.progressPct}%
          </span>
        </div>

        {/* Boss HP Banner */}
        {hudStats.bossName && (
          <div className="max-w-md w-full mx-auto bg-rose-950/90 border border-rose-400/70 rounded-xl px-3 py-1.5 text-center shadow-lg">
            <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-black text-rose-100 uppercase tracking-wider mb-1 tabular-nums">
              <BossEmblemIcon className="w-3.5 h-3.5" />
              <span>
                {hudStats.bossName} ({hudStats.bossHp}/{hudStats.bossMaxHp})
              </span>
            </div>
            <div className="w-full h-2.5 bg-black/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all"
                style={{ width: `${(hudStats.bossHp / Math.max(1, hudStats.bossMaxHp)) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Left-Flank Incoming Alert */}
      {hudStats.leftWarning && gameState === 'PLAYING' && (
        <div
          style={{
            top: 'calc(6.8rem + var(--sai-top))',
            left: 'calc(12px + var(--sai-left))',
          }}
          className="absolute z-20 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400/95 border border-amber-200 text-slate-950 font-black text-[11px] sm:text-xs shadow-lg animate-pulse pointer-events-none"
        >
          <AmbushArrowIcon className="w-4 h-4" />
          <span>ENEMIES FROM LEFT!</span>
        </div>
      )}

      {/* Rescue Toast */}
      {hudStats.rescuedBanner && (
        <div
          style={{ top: 'calc(6.8rem + var(--sai-top))' }}
          className="absolute inset-x-0 z-20 flex justify-center pointer-events-none"
        >
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-400 border border-emerald-200 text-slate-950 font-black text-xs sm:text-sm shadow-xl">
            <PawCrestIcon className="w-4 h-4" />
            <span>{hudStats.rescuedBanner}</span>
          </div>
        </div>
      )}

      {/* Responsive Game Canvas (Edge-to-Edge) */}
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Mobile Touch Controls (Safe-Area Inset Aware) */}
      {gameState === 'PLAYING' && (
        <div
          style={{
            bottom: 'calc(12px + var(--sai-bottom))',
            paddingLeft: 'calc(12px + var(--sai-left))',
            paddingRight: 'calc(12px + var(--sai-right))',
          }}
          className="absolute inset-x-0 z-30 flex justify-between items-end pointer-events-none"
        >
          {handedness === 'left' ? (
            <>
              {actionPad}
              {movementPad}
            </>
          ) : (
            <>
              {movementPad}
              {actionPad}
            </>
          )}
        </div>
      )}

      {/* PAUSE MODAL */}
      {gameState === 'PAUSED' && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 safe-area-root cursor-default">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-cyan-400/60 rounded-3xl p-5 sm:p-8 max-w-sm w-full max-h-[90dvh] overflow-y-auto text-center shadow-2xl shadow-black/80 cursor-default">
            <h2 className="text-2xl font-black text-white mb-1 tracking-wide">PAUSED</h2>
            <p className="text-xs text-slate-400 mb-5">
              Chapter {chapter.id} · Mission {missionId}: {mission.name}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full h-12 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 border border-emerald-200/80 rounded-2xl font-black text-sm text-slate-950 inline-flex items-center justify-center gap-2 shadow-md shadow-black/40 cursor-pointer"
              >
                <PlayArrowIcon className="w-4 h-4" />
                <span>Resume Mission</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full h-12 bg-white/10 hover:bg-white/18 border border-white/15 rounded-2xl font-bold text-sm text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RetryArrowIcon className="w-4 h-4" />
                <span>Retry Mission</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  onExitToMap();
                }}
                className="w-full h-12 bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 rounded-2xl font-bold text-sm text-rose-200 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <MoveArrowIcon direction="left" className="w-3.5 h-3.5" />
                <span>Back to Chapter Map</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WIN MODAL */}
      {gameState === 'WIN' && winSummary && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 safe-area-root cursor-default">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-emerald-500 rounded-3xl p-5 sm:p-8 max-w-md w-full max-h-[90dvh] overflow-y-auto text-center shadow-2xl shadow-black/80 cursor-default">
            <div className="flex items-center justify-center gap-2 mb-1.5">
              {mission.isFinalBoss ? (
                <CrownIcon className="w-7 h-7" />
              ) : (
                <TrophyIcon className="w-7 h-7" />
              )}
              <h2 className="text-2xl sm:text-3xl font-black text-emerald-400">
                {mission.isFinalBoss
                  ? 'KINGDOM SAVED!'
                  : mission.isBoss
                  ? 'CHAPTER BOSS CLEARED!'
                  : 'MISSION COMPLETE!'}
              </h2>
            </div>
            <p className="text-slate-300 text-xs sm:text-sm mb-4">
              Mission {missionId}: {mission.name} cleared in {winSummary.timeSec}s
            </p>
            <div className="flex justify-center gap-2.5 mb-4">
              {Array.from({ length: 3 }, (_, i) => (
                <StarCrestIcon
                  key={i}
                  className="w-9 h-9"
                  filled={i < winSummary.stars}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 mb-5 text-xs sm:text-sm font-bold bg-black/45 p-3.5 rounded-2xl border border-white/10 tabular-nums">
              <div className="inline-flex items-center justify-center gap-1.5">
                <CoinIcon className="w-4 h-4" />
                <span>+{winSummary.coins}</span>
              </div>
              <div className="inline-flex items-center justify-center gap-1.5">
                <GemCrystalIcon className="w-4 h-4" />
                <span>{winSummary.gems} Gems</span>
              </div>
              <div className="inline-flex items-center justify-center gap-1.5">
                <StarCrestIcon className="w-4 h-4" filled />
                <span>{winSummary.score}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  onExitToMap();
                }}
                className="flex-1 h-12 px-4 bg-white/10 hover:bg-white/18 border border-white/15 rounded-2xl font-bold text-sm text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapScrollIcon className="w-4 h-4" />
                <span>Chapter Map</span>
              </button>
              {missionId < TOTAL_STORY_MISSIONS && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playNamedSfx('click');
                    onNextMission(missionId + 1);
                  }}
                  className="flex-1 h-12 px-4 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 border border-emerald-200/80 text-slate-950 rounded-2xl font-black text-sm shadow-lg shadow-black/40 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Next Mission</span>
                  <MoveArrowIcon direction="right" className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT MODAL (MISSION FAILED) */}
      {gameState === 'DEFEAT' && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 safe-area-root cursor-default">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-rose-500/85 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90dvh] overflow-y-auto text-center shadow-2xl shadow-black/80 cursor-default">
            <h2 className="text-2xl sm:text-3xl font-black text-rose-500 tracking-wide mb-2">
              MISSION FAILED
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mb-5 leading-relaxed max-w-sm mx-auto">
              Enemy waves overwhelmed your frog hero! Use Heal Potions mid-battle and watch your left flank.
            </p>
            <div className="flex flex-col gap-3">
              {!reviveUsed && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playNamedSfx('click');
                    setReviveAdOpen(true);
                  }}
                  className="w-full h-12 px-4 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 border border-emerald-200/80 text-slate-950 rounded-2xl font-black text-sm shadow-lg shadow-black/40 inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
                >
                  <HealPotionIcon className="w-5 h-5" />
                  <span>Watch Ad &amp; Heal Revive (+65% HP)</span>
                </button>
              )}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playNamedSfx('click');
                    onExitToMap();
                  }}
                  className="flex-1 h-12 px-4 bg-white/10 hover:bg-white/18 border border-white/15 rounded-2xl font-bold text-sm text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MapScrollIcon className="w-4 h-4" />
                  <span>Return to Map</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex-1 h-12 px-4 bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 border border-rose-200/60 rounded-2xl font-black text-sm text-white shadow-lg shadow-black/40 inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
                >
                  <RetryArrowIcon className="w-4 h-4" />
                  <span>Retry Mission</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <RewardedAdModal
        open={reviveAdOpen}
        rewardKind="extra_heart"
        onRewardEarned={() => {
          saveManager.recordAdWatched(0);
          setReviveUsed(true);
          setReviveAdOpen(false);
          reviveActionRef.current?.();
        }}
        onClose={() => setReviveAdOpen(false)}
      />
    </div>
  );
};
