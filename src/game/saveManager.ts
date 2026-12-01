import type {
  BindableAction,
  DailyAchievementItem,
  DailyAchievementsState,
  DailyMissionsState,
  DailyTrack,
  LevelProgressRecord,
  RunState,
  SaveData,
  ShopUpgrades,
  SkinId,
  StoryMissionProgressRecord,
  TouchControlSettings,
} from './types';
import { DEFAULT_CONTROLS, TOTAL_LEVELS } from './constants';
import { TOTAL_STORY_MISSIONS } from './adventureData';
import {
  createDailyAchievementsForToday,
  createDailyMissionsForToday,
  getTodayKey,
} from './dailyMissions';
import { SKIN_ITEMS, UPGRADE_ITEMS } from './shop';

const STORAGE_KEY = 'frogger_save_v2';

const DEFAULT_SAVE: SaveData = {
  best_score: 0,
  highest_level: 1,
  unlocked_level: 1,
  coins: 0,
  total_coins: 0,
  total_special_coins: 0,
  games_played: 0,
  total_distance: 0,
  total_crossings: 0,
  total_roads_crossed: 0,
  total_rivers_crossed: 0,
  total_deaths: 0,
  total_tiles: 0,
  flawless_levels: 0,
  consecutive_no_death_levels: 0,
  best_no_death_streak: 0,
  missions_completed_count: 0,
  total_enemies_defeated: 0,
  rewarded_enemy_keys: [],
  total_ads_watched: 0,

  level_progress: {},
  upgrades: {
    extraHearts: 0,
    swiftHopper: 0,
    coinMagnet: 0,
    shieldCharges: 0,
  },
  owned_skins: ['explorer'],
  selected_skin: 'explorer',
  daily_missions: null,
  daily_achievements: null,
  touch_controls: {
    control_mode: 'combined',
    handedness: 'right',
    shoot_enabled: true,
    joystick_floating: false,
    dual_stick_aim: true,
    vibration_enabled: true,
    button_size: 1.0,
    button_opacity: 0.85,
    joystick_sensitivity: 1.0,
    move_speed_scale: 1.0,
    swipe_sensitivity: 22,
    fire_sensitivity: 1.0,
    move_offset_x: 0,
    move_offset_y: 0,
    fire_offset_x: 0,
    fire_offset_y: 0,
  },

  music_volume: 0.7,
  sfx_volume: 0.8,
  master_volume: 1.0,
  ambient_volume: 0.7,
  music_enabled: true,
  sfx_enabled: true,
  mute: false,

  fullscreen: false,
  borderless: false,
  vsync: true,
  fps_limit: 60,
  brightness: 1.0,
  ui_scale: 1.0,
  window_size: [1280, 720],

  difficulty: 0,
  camera_shake: true,
  auto_save: true,
  tutorial: true,
  hud_visible: true,

  color_blind: false,
  larger_text: false,
  high_contrast: false,
  reduce_motion: false,

  achievements: {},
  mission_best: {},
  rescued_animals: {},
  viewed_intro: false,
  continue_save: null,
  controls: {},
  story_unlocked_mission: 1,
  story_progress: {},
  story_intro_viewed: false,
};

export interface CompletionRewardResult {
  newCoinsEarned: number;
  firstClearBonusEarned: number;
  starUpgradeBonusEarned: number;
  totalCoinsAwarded: number;
  unlockedNextLevel: number | null;
}

class SaveManager {
  private data: SaveData;
  private listeners = new Set<() => void>();
  private newlyUnlockedDaily: DailyAchievementItem[] = [];

  constructor() {
    this.data = this.load();
    this.ensureDailyMissions(false);
    this.ensureDailyAchievements(false);
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('frogger_save_v1');
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const normalizedProgress: Record<number, LevelProgressRecord> = {};
      if (parsed.level_progress) {
        for (const [k, v] of Object.entries(parsed.level_progress)) {
          const rec = v as Partial<LevelProgressRecord>;
          normalizedProgress[Number(k)] = {
            stars: rec.stars ?? 0,
            bestTime: rec.bestTime ?? Number.POSITIVE_INFINITY,
            bestScore: rec.bestScore ?? 0,
            collectedCoins: Array.isArray(rec.collectedCoins) ? rec.collectedCoins : [],
            specialCoinsCollected: Array.isArray(rec.specialCoinsCollected) ? rec.specialCoinsCollected : [],
            flawless: Boolean(rec.flawless),
            firstClearClaimed: Boolean(rec.firstClearClaimed),
          };
        }
      }
      const normalizedStoryProgress: Record<number, StoryMissionProgressRecord> = {};
      if (parsed.story_progress) {
        for (const [k, v] of Object.entries(parsed.story_progress)) {
          const rec = v as Partial<StoryMissionProgressRecord>;
          normalizedStoryProgress[Number(k)] = {
            stars: rec.stars ?? 0,
            bestTime: rec.bestTime ?? Number.POSITIVE_INFINITY,
            bestScore: rec.bestScore ?? 0,
            gems: rec.gems ?? 0,
            completed: Boolean(rec.completed),
          };
        }
      }
      const unlockedStory = Math.max(
        1,
        Math.min(TOTAL_STORY_MISSIONS, Number(parsed.story_unlocked_mission ?? 1) || 1)
      );
      return {
        ...structuredClone(DEFAULT_SAVE),
        ...parsed,
        upgrades: {
          ...DEFAULT_SAVE.upgrades,
          ...(parsed.upgrades ?? {}),
        },
        owned_skins: Array.isArray(parsed.owned_skins) && parsed.owned_skins.length > 0
          ? parsed.owned_skins
          : ['explorer'],
        rewarded_enemy_keys: Array.isArray(parsed.rewarded_enemy_keys)
          ? parsed.rewarded_enemy_keys
          : [],
        touch_controls: {
          ...DEFAULT_SAVE.touch_controls,
          ...(parsed.touch_controls ?? {}),
        },
        level_progress: normalizedProgress,
        achievements: { ...(parsed.achievements ?? {}) },
        mission_best: { ...(parsed.mission_best ?? {}) },
        rescued_animals: { ...(parsed.rescued_animals ?? {}) },
        controls: { ...(parsed.controls ?? {}) },
        daily_missions: parsed.daily_missions ?? null,
        daily_achievements: parsed.daily_achievements ?? null,
        continue_save: parsed.continue_save ?? null,
        story_unlocked_mission: unlockedStory,
        story_progress: normalizedStoryProgress,
        story_intro_viewed: Boolean(parsed.story_intro_viewed),
        music_enabled: parsed.music_enabled !== false,
        sfx_enabled: parsed.sfx_enabled !== false,
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
    this.listeners.forEach((fn) => fn());
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getData(): SaveData {
    return this.data;
  }

  update(patch: Partial<SaveData>): void {
    Object.assign(this.data, patch);
    this.save();
  }

  ensureDailyMissions(persistIfReset = true): DailyMissionsState {
    const today = getTodayKey();
    if (!this.data.daily_missions || this.data.daily_missions.dateKey !== today) {
      this.data.daily_missions = createDailyMissionsForToday(today);
      if (persistIfReset) this.save();
    }
    return this.data.daily_missions;
  }

  ensureDailyAchievements(persistIfReset = true): DailyAchievementsState {
    const today = getTodayKey();
    if (!this.data.daily_achievements || this.data.daily_achievements.dateKey !== today) {
      this.data.daily_achievements = createDailyAchievementsForToday(today);
      if (persistIfReset) this.save();
    }
    return this.data.daily_achievements;
  }

  resetDailyMissionsNow(): DailyMissionsState {
    const salt = String(Date.now()).slice(-5);
    this.data.daily_missions = createDailyMissionsForToday(getTodayKey(), salt);
    this.save();
    return this.data.daily_missions;
  }

  resetDailyAchievementsNow(): DailyAchievementsState {
    const salt = String(Date.now()).slice(-5);
    this.data.daily_achievements = createDailyAchievementsForToday(getTodayKey(), salt);
    this.save();
    return this.data.daily_achievements;
  }

  advanceDailyMission(track: DailyTrack, amount = 1): void {
    if (amount <= 0) return;
    const dm = this.ensureDailyMissions(false);
    const da = this.ensureDailyAchievements(false);
    let changed = false;

    for (const m of dm.missions) {
      if (m.track === track && m.progress < m.target) {
        m.progress = Math.min(m.target, m.progress + amount);
        changed = true;
      }
    }

    for (const a of da.items) {
      if (a.track === track && a.progress < a.target) {
        a.progress = Math.min(a.target, a.progress + amount);
        changed = true;
        if (a.progress >= a.target && !a.unlocked) {
          a.unlocked = true;
          this.newlyUnlockedDaily.push({ ...a });
        }
      }
    }

    if (changed) this.save();
  }

  consumeNewlyUnlockedDailyAchievements(): DailyAchievementItem[] {
    if (this.newlyUnlockedDaily.length === 0) return [];
    const copy = [...this.newlyUnlockedDaily];
    this.newlyUnlockedDaily = [];
    return copy;
  }

  claimDailyMission(missionId: string): number {
    const dm = this.ensureDailyMissions(false);
    const target = dm.missions.find((m) => m.id === missionId);
    if (!target || target.claimed || target.progress < target.target) return 0;
    target.claimed = true;
    this.data.coins += target.rewardCoins;
    this.data.total_coins += target.rewardCoins;
    this.data.missions_completed_count += 1;
    this.save();
    return target.rewardCoins;
  }

  claimDailyAchievement(achievementId: string): { coins: number; score: number } {
    const da = this.ensureDailyAchievements(false);
    const target = da.items.find((a) => a.id === achievementId);
    if (!target || target.claimed || target.progress < target.target) {
      return { coins: 0, score: 0 };
    }
    target.unlocked = true;
    target.claimed = true;
    this.data.coins += target.rewardCoins;
    this.data.total_coins += target.rewardCoins;
    this.save();
    return { coins: target.rewardCoins, score: target.rewardScore };
  }

  recordPowerUpCollected(): void {
    this.advanceDailyMission('powerups', 1);
  }

  recordLaneCrossed(kind: 'road' | 'river'): void {
    if (kind === 'road') {
      this.data.total_roads_crossed += 1;
      this.advanceDailyMission('roads', 1);
    } else {
      this.data.total_rivers_crossed += 1;
      this.advanceDailyMission('rivers', 1);
    }
    this.save();
  }

  isLevelUnlocked(levelId: number): boolean {
    return levelId >= 1 && levelId <= this.data.unlocked_level;
  }

  getLevelProgress(levelId: number): LevelProgressRecord | null {
    return this.data.level_progress[levelId] ?? null;
  }

  isCoinCollectedInLevel(levelId: number, coinId: string): boolean {
    const rec = this.data.level_progress[levelId];
    return Boolean(rec && rec.collectedCoins.includes(coinId));
  }

  /**
   * Immediately persists a newly collected level coin (regular = +1, special = +3)
   * so HUD wallet updates instantly and duplicate rewards are prevented.
   */
  collectLevelCoin(levelId: number, coinId: string, isSpecial = false): number {
    const prev = this.data.level_progress[levelId] ?? {
      stars: 0,
      bestTime: Number.POSITIVE_INFINITY,
      bestScore: 0,
      collectedCoins: [],
      specialCoinsCollected: [],
      flawless: false,
      firstClearClaimed: false,
    };
    if (prev.collectedCoins.includes(coinId)) {
      return 0;
    }
    const coinValue = isSpecial ? 3 : 1;
    this.data.level_progress[levelId] = {
      ...prev,
      collectedCoins: [...prev.collectedCoins, coinId],
      specialCoinsCollected: isSpecial
        ? [...prev.specialCoinsCollected, coinId]
        : prev.specialCoinsCollected,
    };
    this.data.coins += coinValue;
    this.data.total_coins += coinValue;
    if (isSpecial) {
      this.data.total_special_coins += 1;
      this.advanceDailyMission('special_coins', 1);
    }
    this.advanceDailyMission('coins', coinValue);
    this.save();
    return coinValue;
  }

  recordLevelCompletion(
    levelId: number,
    stars: number,
    timeSec: number,
    score: number,
    collectedCoinIdsInRun: string[],
    firstClearBonus: number,
    wasFlawless: boolean
  ): CompletionRewardResult {
    const prev = this.data.level_progress[levelId] ?? {
      stars: 0,
      bestTime: Number.POSITIVE_INFINITY,
      bestScore: 0,
      collectedCoins: [],
      specialCoinsCollected: [],
      flawless: false,
      firstClearClaimed: false,
    };

    const prevCollectedSet = new Set(prev.collectedCoins);
    const newlyCollected = collectedCoinIdsInRun.filter((cid) => !prevCollectedSet.has(cid));
    newlyCollected.forEach((cid) => prevCollectedSet.add(cid));

    const firstClearBonusEarned = prev.firstClearClaimed ? 0 : firstClearBonus;
    const starDiff = Math.max(0, stars - prev.stars);
    const starUpgradeBonusEarned = starDiff * 10;
    const newCoinsEarned = newlyCollected.length;
    const totalCoinsAwarded =
      newCoinsEarned + firstClearBonusEarned + starUpgradeBonusEarned;

    this.data.level_progress[levelId] = {
      stars: Math.max(prev.stars, stars),
      bestTime: Math.min(prev.bestTime, timeSec),
      bestScore: Math.max(prev.bestScore, score),
      collectedCoins: Array.from(prevCollectedSet),
      specialCoinsCollected: prev.specialCoinsCollected,
      flawless: prev.flawless || wasFlawless,
      firstClearClaimed: true,
    };

    this.data.coins += totalCoinsAwarded;
    this.data.total_coins += totalCoinsAwarded;

    if (wasFlawless) {
      this.data.consecutive_no_death_levels += 1;
      if (this.data.consecutive_no_death_levels > this.data.best_no_death_streak) {
        this.data.best_no_death_streak = this.data.consecutive_no_death_levels;
      }
      this.advanceDailyMission('flawless_levels', 1);
    } else {
      this.data.consecutive_no_death_levels = 0;
    }

    this.advanceDailyMission('levels', 1);

    let unlockedNextLevel: number | null = null;
    if (levelId < TOTAL_LEVELS && this.data.unlocked_level < levelId + 1) {
      this.data.unlocked_level = levelId + 1;
      unlockedNextLevel = levelId + 1;
    }
    if (levelId > this.data.highest_level) {
      this.data.highest_level = levelId;
    }
    if (score > this.data.best_score) {
      this.data.best_score = score;
    }

    this.save();
    return {
      newCoinsEarned,
      firstClearBonusEarned,
      starUpgradeBonusEarned,
      totalCoinsAwarded,
      unlockedNextLevel,
    };
  }

  grantBonusCoins(amount: number): void {
    if (amount <= 0) return;
    this.data.coins += amount;
    this.data.total_coins += amount;
    this.save();
  }

  buyUpgrade(key: keyof ShopUpgrades): boolean {
    const item = UPGRADE_ITEMS.find((u) => u.key === key);
    if (!item) return false;
    const currentLvl = this.data.upgrades[key];
    if (currentLvl >= item.maxLevel) return false;
    const cost = item.costs[currentLvl];
    if (this.data.coins < cost) return false;

    this.data.coins -= cost;
    this.data.upgrades[key] = currentLvl + 1;
    this.save();
    return true;
  }

  buyOrSelectSkin(skinId: SkinId): boolean {
    if (this.data.owned_skins.includes(skinId)) {
      this.data.selected_skin = skinId;
      this.save();
      return true;
    }
    const def = SKIN_ITEMS.find((s) => s.id === skinId);
    if (!def || this.data.coins < def.cost) return false;
    this.data.coins -= def.cost;
    this.data.owned_skins.push(skinId);
    this.data.selected_skin = skinId;
    this.save();
    return true;
  }

  hasContinueSave(): boolean {
    return this.data.continue_save !== null && typeof this.data.continue_save === 'object';
  }

  saveContinue(runState: RunState): void {
    this.data.continue_save = structuredClone(runState);
    this.save();
  }

  clearContinueSave(): void {
    this.data.continue_save = null;
    this.save();
  }

  loadContinueSave(): RunState | null {
    return this.data.continue_save ? structuredClone(this.data.continue_save) : null;
  }

  isAchievementUnlocked(id: string): boolean {
    return Boolean(this.data.achievements[id]);
  }

  unlockAchievement(id: string): boolean {
    if (this.data.achievements[id]) return false;
    this.data.achievements[id] = true;
    this.save();
    return true;
  }

  setMissionBest(id: string, val: number): void {
    if ((this.data.mission_best[id] ?? 0) < val) {
      this.data.mission_best[id] = val;
      this.save();
    }
  }

  updateBestScore(score: number): boolean {
    if (score > this.data.best_score) {
      this.data.best_score = score;
      this.save();
      return true;
    }
    return false;
  }

  updateHighestLevel(level: number): void {
    if (level > this.data.highest_level) {
      this.data.highest_level = level;
      this.save();
    }
  }

  incrementGamesPlayed(): void {
    this.data.games_played += 1;
    this.save();
  }

  updateTotalCrossings(val: number): void {
    if (val > this.data.total_crossings) {
      this.data.total_crossings = val;
      this.save();
    }
  }

  updateTotalDeaths(val: number): void {
    if (val > this.data.total_deaths) {
      this.data.total_deaths = val;
      this.save();
    }
  }

  updateTotalTiles(val: number): void {
    if (val > this.data.total_tiles) {
      this.data.total_tiles = val;
      this.save();
    }
  }

  updateFlawlessLevels(val: number): void {
    if (val > this.data.flawless_levels) {
      this.data.flawless_levels = val;
      this.save();
    }
  }

  updateTouchControls(patch: Partial<TouchControlSettings>): void {
    this.data.touch_controls = {
      ...this.data.touch_controls,
      ...patch,
    };
    this.save();
  }

  resetTouchControls(): void {
    this.data.touch_controls = structuredClone(DEFAULT_SAVE.touch_controls);
    this.save();
  }

  claimEnemyReward(levelId: number, enemyId: string, coinReward: number, isSummoned = false): number {
    this.data.total_enemies_defeated += 1;
    this.advanceDailyMission('enemies', 1);
    if (isSummoned || coinReward <= 0) {
      this.save();
      return 0;
    }
    const key = `${levelId}:${enemyId}`;
    if (this.data.rewarded_enemy_keys.includes(key)) {
      this.save();
      return 0;
    }
    this.data.rewarded_enemy_keys.push(key);
    this.data.coins += coinReward;
    this.data.total_coins += coinReward;
    this.advanceDailyMission('coins', coinReward);
    this.save();
    return coinReward;
  }

  recordAdWatched(bonusCoins = 0): void {
    this.data.total_ads_watched = (this.data.total_ads_watched ?? 0) + 1;
    if (bonusCoins > 0) {
      this.data.coins += bonusCoins;
      this.data.total_coins += bonusCoins;
      this.advanceDailyMission('coins', bonusCoins);
    }
    this.save();
  }

  rebindAction(action: BindableAction, code: string): void {
    this.data.controls[action] = code;
    this.save();
  }

  resetControls(): void {
    this.data.controls = {};
    this.save();
  }

  getActionCodes(action: BindableAction): string[] {
    const custom = this.data.controls[action];
    if (custom) return [custom];
    return DEFAULT_CONTROLS[action];
  }

  matchesAction(action: BindableAction, code: string): boolean {
    return this.getActionCodes(action).includes(code);
  }

  // --- Story Mode (completely isolated from Classic Mode level_progress & unlocked_level) ---
  isStoryMissionUnlocked(missionId: number): boolean {
    return missionId >= 1 && missionId <= (this.data.story_unlocked_mission || 1);
  }

  isStoryChapterUnlocked(chapterId: number): boolean {
    if (chapterId <= 1) return true;
    const prevBossMissionId = (chapterId - 1) * 5;
    return Boolean(this.data.story_progress?.[prevBossMissionId]?.completed);
  }

  getStoryMissionProgress(missionId: number): StoryMissionProgressRecord | null {
    return this.data.story_progress?.[missionId] ?? null;
  }

  recordStoryMissionComplete(
    missionId: number,
    stars: number,
    gems: number,
    score: number,
    timeSec: number,
    coinsEarned: number,
    rescuedAnimalId?: string
  ): { unlockedNextMission: number | null; unlockedChapterId: number | null; firstClear: boolean } {
    const prev = this.data.story_progress?.[missionId];
    const firstClear = !prev?.completed;

    this.data.story_progress = {
      ...(this.data.story_progress ?? {}),
      [missionId]: {
        stars: Math.max(prev?.stars ?? 0, stars),
        bestTime: Math.min(prev?.bestTime ?? Number.POSITIVE_INFINITY, timeSec),
        bestScore: Math.max(prev?.bestScore ?? 0, score),
        gems: Math.max(prev?.gems ?? 0, gems),
        completed: true,
      },
    };

    const walletReward = Math.max(0, coinsEarned) + (firstClear ? 25 : 0);
    if (walletReward > 0) {
      this.data.coins += walletReward;
      this.data.total_coins += walletReward;
    }

    if (rescuedAnimalId && !this.data.rescued_animals[rescuedAnimalId]) {
      this.data.rescued_animals = {
        ...this.data.rescued_animals,
        [rescuedAnimalId]: true,
      };
    }

    let unlockedNextMission: number | null = null;
    let unlockedChapterId: number | null = null;
    if (missionId < TOTAL_STORY_MISSIONS) {
      const nextId = missionId + 1;
      if ((this.data.story_unlocked_mission || 1) < nextId) {
        this.data.story_unlocked_mission = nextId;
        unlockedNextMission = nextId;
        if (missionId % 5 === 0) {
          unlockedChapterId = Math.floor(missionId / 5) + 1;
        }
      }
    }

    if (score > this.data.best_score) {
      this.data.best_score = score;
    }

    this.save();
    return { unlockedNextMission, unlockedChapterId, firstClear };
  }
}

export const saveManager = new SaveManager();
