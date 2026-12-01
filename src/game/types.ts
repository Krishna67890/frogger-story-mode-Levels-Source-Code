export type ScreenName =
  | 'splash'
  | 'title'
  | 'level_select'
  | 'missions'
  | 'shop'
  | 'game'
  | 'settings'
  | 'achievements'
  | 'how_to_play'
  | 'credits'
  | 'about'
  | 'adventure_map'
  | 'animal_rescue'
  | 'story_game';

export type GameState =
  | 'MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY';

export type Difficulty = 0 | 1 | 2 | 3;

export type BindableAction =
  | 'ui_left'
  | 'ui_right'
  | 'ui_up'
  | 'ui_down'
  | 'ui_accept'
  | 'ui_cancel';

export type VehicleType = 'car' | 'truck' | 'bus' | 'racer';
export type PlatformType = 'log' | 'turtle' | 'raft';
export type ObstacleType = 'tree' | 'barrier' | 'rock';
export type PowerUpType = 'speed' | 'shield' | 'life' | 'rapid' | 'double' | 'power';
export type SkinId = 'explorer' | 'emerald' | 'golden' | 'cyber';

export type ControlMode = 'joystick' | 'swipe' | 'buttons' | 'combined';
export type Handedness = 'right' | 'left';

export interface TouchControlSettings {
  control_mode: ControlMode;
  handedness: Handedness;
  shoot_enabled: boolean;
  joystick_floating: boolean;
  dual_stick_aim: boolean;
  vibration_enabled: boolean;
  button_size: number; // 0.7 - 1.5
  button_opacity: number; // 0.3 - 1.0
  joystick_sensitivity: number; // 0.5 - 1.8
  move_speed_scale: number; // 0.7 - 1.5
  swipe_sensitivity: number; // 14 - 44 px
  fire_sensitivity: number; // 0.6 - 1.5 (cooldown speed multiplier)
  move_offset_x: number; // px offset from default corner
  move_offset_y: number;
  fire_offset_x: number;
  fire_offset_y: number;
}

export type EnemyType =
  | 'slime'
  | 'beetle'
  | 'spitter'
  | 'hunter'
  | 'sniper'
  | 'guard'
  | 'dasher'
  | 'berserker'
  | 'tank'
  | 'summoner'
  | 'phantom'
  | 'miniboss'
  | 'final_boss';

export type EnemyAIState =
  | 'idle'
  | 'patrol'
  | 'detect'
  | 'chase'
  | 'aim'
  | 'attack'
  | 'dodge'
  | 'defend'
  | 'hit'
  | 'die';

export type ProjectileType = 'standard' | 'rapid' | 'double' | 'power' | 'enemy_bolt' | 'boss_orb';

export interface LevelEnemyDef {
  id: string;
  type: EnemyType;
  rowIndex: number;
  col: number;
  patrolMinCol?: number;
  patrolMaxCol?: number;
  bossName?: string;
}

export type LevelDifficultyLabel = 'Easy' | 'Normal' | 'Medium' | 'Hard' | 'Expert';

export type LevelRowDef =
  | { kind: 'goal'; goalCols: number[] }
  | { kind: 'start' }
  | {
      kind: 'safe';
      checkpoint?: boolean;
      obstacles?: { col: number; type: ObstacleType }[];
    }
  | {
      kind: 'road';
      dir: 1 | -1;
      speed: number;
      vehicleType: VehicleType;
      spawnInterval: number;
      count?: number;
      phaseOffset?: number;
    }
  | {
      kind: 'river';
      dir: 1 | -1;
      speed: number;
      platformType: PlatformType;
      width: number;
      spawnInterval: number;
      count?: number;
      phaseOffset?: number;
    };

export interface LevelCoinDef {
  id: string;
  rowIndex: number;
  col: number;
  special?: boolean;
}

export interface LevelPowerUpDef {
  id: string;
  rowIndex: number;
  col: number;
  type: PowerUpType;
}

export interface LevelDef {
  id: number;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5;
  difficultyLabel: LevelDifficultyLabel;
  cols: number;
  startCol: number;
  parTime: number;
  coinObjective: number;
  firstClearBonus: number;
  hint?: string;
  rows: LevelRowDef[];
  coins: LevelCoinDef[];
  powerUps: LevelPowerUpDef[];
  enemies?: LevelEnemyDef[];
}

export interface LevelProgressRecord {
  stars: number;
  bestTime: number;
  bestScore: number;
  collectedCoins: string[];
  specialCoinsCollected: string[];
  flawless: boolean;
  firstClearClaimed: boolean;
}

export interface StoryMissionProgressRecord {
  stars: number;
  bestTime: number;
  bestScore: number;
  gems: number;
  completed: boolean;
}

export interface ShopUpgrades {
  extraHearts: number;
  swiftHopper: number;
  coinMagnet: number;
  shieldCharges: number;
}

export type DailyTrack =
  | 'coins'
  | 'special_coins'
  | 'levels'
  | 'flawless_levels'
  | 'roads'
  | 'rivers'
  | 'enemies'
  | 'powerups';

export interface DailyMissionItem {
  id: string;
  title: string;
  desc: string;
  track: DailyTrack;
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMissionItem[];
}

export interface DailyAchievementItem {
  id: string;
  name: string;
  desc: string;
  icon: string;
  track: DailyTrack;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardScore: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface DailyAchievementsState {
  dateKey: string;
  items: DailyAchievementItem[];
}

export interface MissionState {
  id: string;
  desc: string;
  target: number;
  base_reward: number;
  progress: number;
  _mission_count: number;
  _last_id: string;
}

export interface RunState {
  score: number;
  lives: number;
  level: number;
  coins: number;
  combo: number;
  max_combo: number;
  difficulty: Difficulty;
  xp: number;
  xp_level: number;
  run_crossings: number;
  run_deaths: number;
  run_tiles: number;
  run_coins: number;
  run_time: number;
  run_levels_flawless: number;
  run_perfect_crossings: number;
  mission?: MissionState;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  category: AchievementCategory;
  target: number;
  reward: { coins: number; score: number };
  hidden: boolean;
}

export type AchievementCategory =
  | 'Beginner'
  | 'Skill'
  | 'Advanced'
  | 'Special';

export interface SaveData {
  best_score: number;
  highest_level: number;
  unlocked_level: number;
  coins: number;
  total_coins: number;
  total_special_coins: number;
  games_played: number;
  total_distance: number;
  total_crossings: number;
  total_roads_crossed: number;
  total_rivers_crossed: number;
  total_deaths: number;
  total_tiles: number;
  flawless_levels: number;
  consecutive_no_death_levels: number;
  best_no_death_streak: number;
  missions_completed_count: number;
  total_enemies_defeated: number;
  rewarded_enemy_keys: string[];
  total_ads_watched: number;

  level_progress: Record<number, LevelProgressRecord>;
  upgrades: ShopUpgrades;
  owned_skins: SkinId[];
  selected_skin: SkinId;
  daily_missions: DailyMissionsState | null;
  daily_achievements: DailyAchievementsState | null;
  touch_controls: TouchControlSettings;

  // Audio
  music_volume: number;
  sfx_volume: number;
  master_volume: number;
  ambient_volume: number;
  music_enabled: boolean;
  sfx_enabled: boolean;
  mute: boolean;

  // Video / Display
  fullscreen: boolean;
  borderless: boolean;
  vsync: boolean;
  fps_limit: number;
  brightness: number;
  ui_scale: number;
  window_size: [number, number];

  // Gameplay
  difficulty: Difficulty;
  camera_shake: boolean;
  auto_save: boolean;
  tutorial: boolean;
  hud_visible: boolean;

  // Accessibility
  color_blind: boolean;
  larger_text: boolean;
  high_contrast: boolean;
  reduce_motion: boolean;

  // Meta
  achievements: Record<string, boolean>;
  mission_best: Record<string, number>;
  rescued_animals: Record<string, boolean>;
  viewed_intro: boolean;
  continue_save: RunState | null;
  controls: Partial<Record<BindableAction, string>>;

  // Story Mode (separate from Classic Mode)
  story_unlocked_mission: number;
  story_progress: Record<number, StoryMissionProgressRecord>;
  story_intro_viewed: boolean;
}

export interface GlobalRunStats {
  score: number;
  lives: number;
  level: number;
  coins: number;
  combo: number;
  max_combo: number;
  highest_level: number;
  difficulty: Difficulty;
  phase: number;
  phase_level: number;
  xp: number;
  xp_level: number;
  total_crossings: number;
  total_deaths: number;
  total_tiles: number;
  total_coins_all: number;
  flawless_levels: number;
  run_crossings: number;
  run_deaths: number;
  run_tiles: number;
  run_coins: number;
  run_time: number;
  run_levels_flawless: number;
  run_used_only_logs: boolean;
  run_touched_water: boolean;
  run_perfect_crossings: number;
  run_goal_times: number[];
}
