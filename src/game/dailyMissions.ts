import type {
  DailyAchievementItem,
  DailyAchievementsState,
  DailyMissionItem,
  DailyMissionsState,
  DailyTrack,
} from './types';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMillisecondsUntilMidnight(): number {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, tomorrow.getTime() - now.getTime());
}

export function formatDailyResetCountdown(): string {
  const ms = getMillisecondsUntilMidnight();
  const totalSec = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickUniqueDaily<T>(pool: T[], count: number, seedStr: string): T[] {
  let s = hashSeed(seedStr);
  const arr = [...pool];
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, count);
}

interface DailyTemplate {
  id: string;
  title: string;
  desc: string;
  track: DailyTrack;
  target: number;
  rewardCoins: number;
}

const DAILY_MISSION_POOL: DailyTemplate[] = [
  {
    id: 'dm_coins_15',
    title: 'Treasure Dash',
    desc: 'Collect 15 coins across any levels today.',
    track: 'coins',
    target: 15,
    rewardCoins: 20,
  },
  {
    id: 'dm_coins_30',
    title: 'Gold Rush',
    desc: 'Collect 30 coins across any levels today.',
    track: 'coins',
    target: 30,
    rewardCoins: 35,
  },
  {
    id: 'dm_levels_2',
    title: 'Pond Sprint',
    desc: 'Complete 2 levels today.',
    track: 'levels',
    target: 2,
    rewardCoins: 20,
  },
  {
    id: 'dm_levels_4',
    title: 'Road Trip Marathon',
    desc: 'Complete 4 levels today.',
    track: 'levels',
    target: 4,
    rewardCoins: 35,
  },
  {
    id: 'dm_flawless_1',
    title: 'Untouched Hopper',
    desc: 'Finish 1 level without losing a heart.',
    track: 'flawless_levels',
    target: 1,
    rewardCoins: 30,
  },
  {
    id: 'dm_flawless_2',
    title: 'Iron Reflexes',
    desc: 'Finish 2 levels without losing a heart.',
    track: 'flawless_levels',
    target: 2,
    rewardCoins: 45,
  },
  {
    id: 'dm_roads_12',
    title: 'Traffic Dodger',
    desc: 'Cross 12 traffic lanes safely today.',
    track: 'roads',
    target: 12,
    rewardCoins: 20,
  },
  {
    id: 'dm_roads_24',
    title: 'Highway Ace',
    desc: 'Cross 24 traffic lanes safely today.',
    track: 'roads',
    target: 24,
    rewardCoins: 35,
  },
  {
    id: 'dm_rivers_6',
    title: 'Log Surfer',
    desc: 'Cross 6 river lanes safely today.',
    track: 'rivers',
    target: 6,
    rewardCoins: 25,
  },
  {
    id: 'dm_rivers_12',
    title: 'Rapids Master',
    desc: 'Cross 12 river lanes safely today.',
    track: 'rivers',
    target: 12,
    rewardCoins: 40,
  },
  {
    id: 'dm_special_2',
    title: 'Star Seeker',
    desc: 'Collect 2 special star coins today.',
    track: 'special_coins',
    target: 2,
    rewardCoins: 30,
  },
  {
    id: 'dm_enemies_6',
    title: 'Swamp Blaster',
    desc: 'Defeat 6 enemies using your blaster today.',
    track: 'enemies',
    target: 6,
    rewardCoins: 25,
  },
  {
    id: 'dm_enemies_14',
    title: 'Monster Hunter',
    desc: 'Defeat 14 enemies across any stages today.',
    track: 'enemies',
    target: 14,
    rewardCoins: 45,
  },
  {
    id: 'dm_powerups_3',
    title: 'Power Collector',
    desc: 'Pick up 3 combat or boost power-ups today.',
    track: 'powerups',
    target: 3,
    rewardCoins: 25,
  },
];

interface DailyAchievementTemplate {
  id: string;
  name: string;
  desc: string;
  icon: string;
  track: DailyTrack;
  target: number;
  rewardCoins: number;
  rewardScore: number;
}

const DAILY_ACHIEVEMENT_POOL: DailyAchievementTemplate[] = [
  {
    id: 'da_slayer',
    name: 'Daily Bog Slayer',
    desc: 'Defeat 10 enemies in combat today.',
    icon: '🔫',
    track: 'enemies',
    target: 10,
    rewardCoins: 30,
    rewardScore: 500,
  },
  {
    id: 'da_sharpshooter',
    name: 'Daily Arena Sweeper',
    desc: 'Defeat 20 enemies across stages today.',
    icon: '💥',
    track: 'enemies',
    target: 20,
    rewardCoins: 50,
    rewardScore: 900,
  },
  {
    id: 'da_flawless',
    name: 'Daily Untouchable',
    desc: 'Complete 2 flawless levels today.',
    icon: '🛡️',
    track: 'flawless_levels',
    target: 2,
    rewardCoins: 45,
    rewardScore: 800,
  },
  {
    id: 'da_star_hunter',
    name: 'Daily Star Collector',
    desc: 'Collect 3 special star coins today.',
    icon: '🌟',
    track: 'special_coins',
    target: 3,
    rewardCoins: 40,
    rewardScore: 700,
  },
  {
    id: 'da_coin_baron',
    name: 'Daily Treasure Baron',
    desc: 'Collect 25 coins today.',
    icon: '💰',
    track: 'coins',
    target: 25,
    rewardCoins: 35,
    rewardScore: 600,
  },
  {
    id: 'da_level_crusher',
    name: 'Daily Stage Crusher',
    desc: 'Clear 5 levels today.',
    icon: '🏁',
    track: 'levels',
    target: 5,
    rewardCoins: 50,
    rewardScore: 1000,
  },
  {
    id: 'da_highway_legend',
    name: 'Daily Highway Legend',
    desc: 'Cross 20 traffic lanes today.',
    icon: '🚗',
    track: 'roads',
    target: 20,
    rewardCoins: 30,
    rewardScore: 500,
  },
  {
    id: 'da_river_king',
    name: 'Daily River Acrobat',
    desc: 'Cross 10 river lanes today.',
    icon: '🪵',
    track: 'rivers',
    target: 10,
    rewardCoins: 35,
    rewardScore: 550,
  },
  {
    id: 'da_overcharged',
    name: 'Daily Overcharged',
    desc: 'Collect 4 power-up orbs today.',
    icon: '⚡',
    track: 'powerups',
    target: 4,
    rewardCoins: 30,
    rewardScore: 500,
  },
  {
    id: 'da_quick_clear',
    name: 'Daily Warm-Up Victor',
    desc: 'Clear 2 levels today.',
    icon: '🐸',
    track: 'levels',
    target: 2,
    rewardCoins: 25,
    rewardScore: 350,
  },
];

export function createDailyMissionsForToday(
  dateKey = getTodayKey(),
  salt = ''
): DailyMissionsState {
  // Pick 5 varied missions ensuring distinct tracks where possible
  const shuffled = pickUniqueDaily(DAILY_MISSION_POOL, DAILY_MISSION_POOL.length, `missions:${dateKey}:${salt}`);
  const chosen: DailyTemplate[] = [];
  const usedTracks = new Set<DailyTrack>();

  for (const tpl of shuffled) {
    if (!usedTracks.has(tpl.track)) {
      chosen.push(tpl);
      usedTracks.add(tpl.track);
      if (chosen.length >= 5) break;
    }
  }
  for (const tpl of shuffled) {
    if (chosen.length >= 5) break;
    if (!chosen.includes(tpl)) chosen.push(tpl);
  }

  const missions: DailyMissionItem[] = chosen.map((tpl) => ({
    id: `${tpl.id}_${dateKey}${salt ? `_${salt}` : ''}`,
    title: tpl.title,
    desc: tpl.desc,
    track: tpl.track,
    target: tpl.target,
    progress: 0,
    rewardCoins: tpl.rewardCoins,
    claimed: false,
  }));

  return {
    dateKey,
    missions,
  };
}

export function createDailyAchievementsForToday(
  dateKey = getTodayKey(),
  salt = ''
): DailyAchievementsState {
  const shuffled = pickUniqueDaily(
    DAILY_ACHIEVEMENT_POOL,
    DAILY_ACHIEVEMENT_POOL.length,
    `achievements:${dateKey}:${salt}`
  );
  const chosen: DailyAchievementTemplate[] = [];
  const usedTracks = new Set<DailyTrack>();

  for (const tpl of shuffled) {
    if (!usedTracks.has(tpl.track)) {
      chosen.push(tpl);
      usedTracks.add(tpl.track);
      if (chosen.length >= 4) break;
    }
  }
  for (const tpl of shuffled) {
    if (chosen.length >= 4) break;
    if (!chosen.includes(tpl)) chosen.push(tpl);
  }

  const items: DailyAchievementItem[] = chosen.map((tpl) => ({
    id: `${tpl.id}_${dateKey}${salt ? `_${salt}` : ''}`,
    name: tpl.name,
    desc: tpl.desc,
    icon: tpl.icon,
    track: tpl.track,
    target: tpl.target,
    progress: 0,
    rewardCoins: tpl.rewardCoins,
    rewardScore: tpl.rewardScore,
    unlocked: false,
    claimed: false,
  }));

  return {
    dateKey,
    items,
  };
}
