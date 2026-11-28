import type { AchievementCategory, AchievementDef, GlobalRunStats, SaveData } from './types';
import { LEVELS } from './levels';
import { saveManager } from './saveManager';

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
  'Beginner',
  'Skill',
  'Advanced',
  'Special',
];

export const ACHIEVEMENTS: AchievementDef[] = [
  // Beginner
  {
    id: 'first_hop',
    name: 'First Hop',
    desc: 'Complete your first level.',
    icon: '🐸',
    category: 'Beginner',
    target: 1,
    reward: { coins: 10, score: 100 },
    hidden: false,
  },
  {
    id: 'road_survivor',
    name: 'Road Survivor',
    desc: 'Cross your first road lane safely.',
    icon: '🚗',
    category: 'Beginner',
    target: 1,
    reward: { coins: 5, score: 50 },
    hidden: false,
  },
  {
    id: 'river_explorer',
    name: 'River Explorer',
    desc: 'Complete your first river lane crossing.',
    icon: '🪵',
    category: 'Beginner',
    target: 1,
    reward: { coins: 10, score: 100 },
    hidden: false,
  },
  {
    id: 'first_treasure',
    name: 'First Treasure',
    desc: 'Collect your first coin.',
    icon: '🪙',
    category: 'Beginner',
    target: 1,
    reward: { coins: 5, score: 50 },
    hidden: false,
  },
  {
    id: 'getting_started',
    name: 'Getting Started',
    desc: 'Complete 5 levels.',
    icon: '🚦',
    category: 'Beginner',
    target: 5,
    reward: { coins: 20, score: 250 },
    hidden: false,
  },

  // Skill
  {
    id: 'coin_collector',
    name: 'Coin Collector',
    desc: 'Collect 100 total coins.',
    icon: '💰',
    category: 'Skill',
    target: 100,
    reward: { coins: 25, score: 400 },
    hidden: false,
  },
  {
    id: 'treasure_hunter',
    name: 'Treasure Hunter',
    desc: 'Collect 500 total coins.',
    icon: '👑',
    category: 'Skill',
    target: 500,
    reward: { coins: 75, score: 1500 },
    hidden: false,
  },
  {
    id: 'perfect_crossing',
    name: 'Perfect Crossing',
    desc: 'Complete a level without dying.',
    icon: '✨',
    category: 'Skill',
    target: 1,
    reward: { coins: 20, score: 300 },
    hidden: false,
  },
  {
    id: 'untouchable',
    name: 'Untouchable',
    desc: 'Complete 5 consecutive levels without losing a life.',
    icon: '🛡️',
    category: 'Skill',
    target: 5,
    reward: { coins: 50, score: 800 },
    hidden: false,
  },
  {
    id: 'speed_runner',
    name: 'Speed Runner',
    desc: 'Complete a level within its target par time.',
    icon: '⚡',
    category: 'Skill',
    target: 1,
    reward: { coins: 25, score: 400 },
    hidden: false,
  },
  {
    id: 'survivor',
    name: 'Survivor',
    desc: 'Complete 10 levels.',
    icon: '🏅',
    category: 'Skill',
    target: 10,
    reward: { coins: 35, score: 500 },
    hidden: false,
  },

  // Advanced
  {
    id: 'halfway_hero',
    name: 'Halfway Hero',
    desc: 'Complete Level 25.',
    icon: '🏁',
    category: 'Advanced',
    target: 1,
    reward: { coins: 60, score: 1000 },
    hidden: false,
  },
  {
    id: 'master_jumper',
    name: 'Master Jumper',
    desc: 'Complete 20 levels without losing a life.',
    icon: '🦘',
    category: 'Advanced',
    target: 20,
    reward: { coins: 100, score: 2000 },
    hidden: false,
  },
  {
    id: 'golden_frog',
    name: 'Golden Frog',
    desc: 'Collect all special star coins in 10 levels.',
    icon: '🌟',
    category: 'Advanced',
    target: 10,
    reward: { coins: 90, score: 1800 },
    hidden: false,
  },
  {
    id: 'expert_player',
    name: 'Expert Player',
    desc: 'Complete Level 40.',
    icon: '🔥',
    category: 'Advanced',
    target: 1,
    reward: { coins: 110, score: 2500 },
    hidden: false,
  },
  {
    id: 'frogger_champion',
    name: 'Frogger Champion',
    desc: 'Complete all 50 levels!',
    icon: '🏆',
    category: 'Advanced',
    target: 50,
    reward: { coins: 250, score: 5000 },
    hidden: false,
  },
  {
    id: 'perfectionist',
    name: 'Perfectionist',
    desc: 'Earn 3 stars in all 50 levels.',
    icon: '💎',
    category: 'Advanced',
    target: 50,
    reward: { coins: 500, score: 10000 },
    hidden: false,
  },

  // Special
  {
    id: 'hot_streak',
    name: 'Hot Streak',
    desc: 'Achieve a 10x combo.',
    icon: '🔥',
    category: 'Special',
    target: 10,
    reward: { coins: 40, score: 750 },
    hidden: false,
  },
  {
    id: 'mission_master',
    name: 'Mission Master',
    desc: 'Claim 5 daily missions.',
    icon: '📜',
    category: 'Special',
    target: 5,
    reward: { coins: 50, score: 900 },
    hidden: false,
  },
  {
    id: 'shopaholic',
    name: 'Well Equipped',
    desc: 'Purchase any upgrade or skin in the Frog Shop.',
    icon: '🛍️',
    category: 'Special',
    target: 1,
    reward: { coins: 15, score: 250 },
    hidden: true,
  },
  {
    id: 'first_death',
    name: 'Watch That Curb!',
    desc: 'Lose a life for the first time.',
    icon: '💥',
    category: 'Special',
    target: 1,
    reward: { coins: 5, score: 25 },
    hidden: true,
  },
];

function countCompletedLevels(data: SaveData): number {
  return Object.values(data.level_progress).filter((r) => r.firstClearClaimed).length;
}

function countFlawlessLevels(data: SaveData): number {
  return Object.values(data.level_progress).filter((r) => r.flawless).length;
}

function countThreeStarLevels(data: SaveData): number {
  return Object.values(data.level_progress).filter((r) => r.stars >= 3).length;
}

function countSpecialCoinLevelsCleared(data: SaveData): number {
  let count = 0;
  for (const lvl of LEVELS) {
    const specialCoins = lvl.coins.filter((c) => c.special);
    if (specialCoins.length === 0) continue;
    const rec = data.level_progress[lvl.id];
    if (rec && specialCoins.every((sc) => rec.specialCoinsCollected.includes(sc.id))) {
      count++;
    }
  }
  return count;
}

export function getAchievementProgress(
  id: string,
  data: SaveData,
  stats?: GlobalRunStats
): number {
  const completed = countCompletedLevels(data);
  const flawless = countFlawlessLevels(data);
  const threeStar = countThreeStarLevels(data);
  const specialCleared = countSpecialCoinLevelsCleared(data);

  switch (id) {
    case 'first_hop':
      return Math.min(1, completed);
    case 'road_survivor':
      return Math.min(1, data.total_roads_crossed);
    case 'river_explorer':
      return Math.min(1, data.total_rivers_crossed);
    case 'first_treasure':
      return Math.min(1, data.total_coins);
    case 'getting_started':
      return Math.min(5, completed);
    case 'coin_collector':
      return Math.min(100, data.total_coins);
    case 'treasure_hunter':
      return Math.min(500, data.total_coins);
    case 'perfect_crossing':
      return Math.min(1, flawless);
    case 'untouchable':
      return Math.min(5, data.best_no_death_streak);
    case 'speed_runner': {
      const anyPar = LEVELS.some((l) => {
        const rec = data.level_progress[l.id];
        return rec && rec.bestTime <= l.parTime;
      });
      return anyPar ? 1 : 0;
    }
    case 'survivor':
      return Math.min(10, completed);
    case 'halfway_hero':
      return data.level_progress[25]?.firstClearClaimed ? 1 : 0;
    case 'master_jumper':
      return Math.min(20, flawless);
    case 'golden_frog':
      return Math.min(10, specialCleared);
    case 'expert_player':
      return data.level_progress[40]?.firstClearClaimed ? 1 : 0;
    case 'frogger_champion':
      return Math.min(50, completed);
    case 'perfectionist':
      return Math.min(50, threeStar);
    case 'hot_streak':
      return Math.min(10, stats?.max_combo ?? 0);
    case 'mission_master':
      return Math.min(5, data.missions_completed_count);
    case 'shopaholic': {
      const bought =
        data.upgrades.extraHearts > 0 ||
        data.upgrades.swiftHopper > 0 ||
        data.upgrades.coinMagnet > 0 ||
        data.upgrades.shieldCharges > 0 ||
        data.owned_skins.length > 1;
      return bought ? 1 : 0;
    }
    case 'first_death':
      return Math.min(1, Math.max(data.total_deaths, stats?.run_deaths ?? 0));
    default:
      return 0;
  }
}

export function evaluateAchievements(
  stats: GlobalRunStats,
  _missionCount: number,
  onUnlock: (achievement: AchievementDef) => void
): void {
  const data = saveManager.getData();
  for (const def of ACHIEVEMENTS) {
    if (saveManager.isAchievementUnlocked(def.id)) continue;
    const prog = getAchievementProgress(def.id, data, stats);
    if (prog >= def.target) {
      if (saveManager.unlockAchievement(def.id)) {
        if (def.reward.coins > 0) {
          saveManager.grantBonusCoins(def.reward.coins);
        }
        onUnlock(def);
      }
    }
  }
}
