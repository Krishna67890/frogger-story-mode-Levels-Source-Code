import type { GlobalRunStats, MissionState } from './types';
import { saveManager } from './saveManager';

interface MissionTemplate {
  id: string;
  desc: string;
  track: string;
  base: number;
  per_level: number;
  base_reward: number;
}

const TEMPLATES: MissionTemplate[] = [
  { id: 'crossings', desc: 'Cross the road {target} times', track: 'crossings', base: 5, per_level: 2, base_reward: 100 },
  { id: 'coins', desc: 'Collect {target} coins', track: 'coins', base: 50, per_level: 25, base_reward: 150 },
  { id: 'perfect', desc: 'Complete {target} perfect crossings', track: 'perfect', base: 3, per_level: 2, base_reward: 250 },
  { id: 'flawless', desc: 'Finish {target} flawless levels', track: 'flawless', base: 2, per_level: 1, base_reward: 300 },
  { id: 'level', desc: 'Reach level {target}', track: 'level', base: 5, per_level: 5, base_reward: 200 },
  { id: 'tiles', desc: 'Travel {target} total tiles', track: 'tiles', base: 500, per_level: 250, base_reward: 200 },
  { id: 'score', desc: 'Earn {target} total score', track: 'score', base: 10000, per_level: 5000, base_reward: 500 },
  { id: 'time', desc: 'Survive for {target} minutes', track: 'time', base: 5, per_level: 5, base_reward: 300 },
  { id: 'no_water', desc: 'Finish a level without touching water', track: 'no_water', base: 1, per_level: 1, base_reward: 250 },
  { id: 'high_speed', desc: 'Cross 3 levels in a row without dying', track: 'combo', base: 3, per_level: 2, base_reward: 350 },
];

const REWARD_MULT: Record<number, number> = {
  0: 1.0,
  1: 1.5,
  2: 2.0,
  3: 3.0,
};

export function readMissionTrack(id: string, stats: GlobalRunStats): number {
  switch (id) {
    case 'crossings': return stats.run_crossings;
    case 'coins': return stats.run_coins;
    case 'perfect': return stats.run_perfect_crossings;
    case 'flawless': return stats.run_levels_flawless;
    case 'level': return stats.level;
    case 'tiles': return stats.run_tiles;
    case 'score': return stats.score;
    case 'time': return Math.floor(stats.run_time / 60);
    case 'high_speed':
    case 'combo': return stats.max_combo;
    case 'no_water': return stats.run_touched_water ? 0 : 1;
    default: return 0;
  }
}

export function generateNextMission(
  stats: GlobalRunStats,
  prev?: MissionState | null
): MissionState {
  const lastId = prev?._last_id ?? '';
  const missionCount = (prev?._mission_count ?? 0) + 1;
  const pool = TEMPLATES.filter((t) => t.id !== lastId);
  const tpl = pool[Math.floor(Math.random() * pool.length)];

  let target = tpl.base + (stats.level - 1) * tpl.per_level;
  if (tpl.id === 'time') {
    target = Math.min(target, 60);
  }

  return {
    id: tpl.id,
    desc: tpl.desc.replace('{target}', String(target)),
    target,
    base_reward: tpl.base_reward,
    progress: readMissionTrack(tpl.track, stats),
    _mission_count: missionCount,
    _last_id: tpl.id,
  };
}

export function checkMissionProgress(
  mission: MissionState,
  stats: GlobalRunStats
): {
  mission: MissionState;
  completedReward: { coins: number; score: number } | null;
} {
  const progress = readMissionTrack(mission.id, stats);
  const updated: MissionState = { ...mission, progress };
  if (progress >= mission.target) {
    const rewardCoins = Math.max(1, Math.floor(mission.base_reward * 0.1));
    const rewardScore = Math.floor(mission.base_reward * (REWARD_MULT[stats.difficulty] ?? 1.0));
    saveManager.setMissionBest(mission.id, mission._mission_count);
    const next = generateNextMission(stats, updated);
    return {
      mission: next,
      completedReward: { coins: rewardCoins, score: rewardScore },
    };
  }
  return { mission: updated, completedReward: null };
}
