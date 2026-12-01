import type { EnemyType, PowerUpType } from './types';

export const TOTAL_STORY_CHAPTERS = 5;
export const MISSIONS_PER_CHAPTER = 5;
export const TOTAL_STORY_MISSIONS = TOTAL_STORY_CHAPTERS * MISSIONS_PER_CHAPTER; // 25

export type StoryBiomeId = 'forest' | 'river' | 'city' | 'swamp' | 'citadel';

export interface ChapterDef {
  id: 1 | 2 | 3 | 4 | 5;
  biome: StoryBiomeId;
  name: string;
  subtitle: string;
  description: string;
  missionStart: number;
  missionEnd: number;
  bossMissionId: number;
  bossName: string;
  bossTitle: string;
  crystalName: string;
  themeColor: string;
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  groundColor: string;
  groundTrim: string;
  hazardColor: string;
  badge: string;
}

export interface StoryMissionDef {
  id: number;
  chapterId: 1 | 2 | 3 | 4 | 5;
  missionInChapter: number; // 1..5
  name: string;
  briefing: string;
  isBoss: boolean;
  isFinalBoss: boolean;
  worldWidth: number;
  leftWaveIntervalSec: number;
  leftWaveEnemyPool: EnemyType[];
  guardEnemyPool: EnemyType[];
  guardCount: number;
  waterPitCount: number;
  hasTrafficHazards: boolean;
  trafficSpeed: number;
  bossName?: string;
  bossHp?: number;
  bossType?: 'miniboss' | 'final_boss';
  powerUps: PowerUpType[];
  rescuedAnimalId?: string;
}

export interface AnimalCompanionDef {
  id: string;
  name: string;
  species: string;
  chapterId: 1 | 2 | 3 | 4 | 5;
  rescueLevel: number;
  personality: string;
  bio: string;
  dialogue: string;
  rewardCoins: number;
}

export const ADVENTURE_CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    biome: 'forest',
    name: 'The Lost Forest',
    subtitle: 'Emerald Canopy & Ancient Trails',
    description:
      'A dark tempest shattered the Kingdom Crystals. Leap over fallen logs, repel forest ambushers charging from the left, and defeat Bramblefang!',
    missionStart: 1,
    missionEnd: 5,
    bossMissionId: 5,
    bossName: 'Bramblefang',
    bossTitle: 'Thorn Warden of the Woods',
    crystalName: 'Emerald Crystal of Growth',
    themeColor: '#22c55e',
    skyTop: '#062019',
    skyBottom: '#0f4c36',
    hillColor: '#093827',
    groundColor: '#14532d',
    groundTrim: '#4ade80',
    hazardColor: '#0ea5e9',
    badge: '🌿',
  },
  {
    id: 2,
    biome: 'river',
    name: 'Dangerous River',
    subtitle: 'Raging Rapids & Floating Rafts',
    description:
      'Cross wide turbulent rapids on drifting timber rafts while fending off aquatic spitters and river stalkers chasing from behind!',
    missionStart: 6,
    missionEnd: 10,
    bossMissionId: 10,
    bossName: 'Riptide Leviathan',
    bossTitle: 'Terror of the Rapids',
    crystalName: 'Aquamarine Crystal of Tides',
    themeColor: '#06b6d4',
    skyTop: '#071b33',
    skyBottom: '#0e4573',
    hillColor: '#0a3052',
    groundColor: '#164e63',
    groundTrim: '#38bdf8',
    hazardColor: '#0284c7',
    badge: '🌊',
  },
  {
    id: 3,
    biome: 'city',
    name: 'City Escape',
    subtitle: 'Neon Highways & Street Barricades',
    description:
      'Dash through high-speed neon traffic, vault road barriers and crates, and outgun armored street patrols hunting from the left flank!',
    missionStart: 11,
    missionEnd: 15,
    bossMissionId: 15,
    bossName: 'Cyber-Croak MK-II',
    bossTitle: 'Neon Highway Enforcer',
    crystalName: 'Amber Crystal of Velocity',
    themeColor: '#f59e0b',
    skyTop: '#090d24',
    skyBottom: '#1e1b4b',
    hillColor: '#171c3b',
    groundColor: '#1e293b',
    groundTrim: '#facc15',
    hazardColor: '#dc2626',
    badge: '🏙️',
  },
  {
    id: 4,
    biome: 'swamp',
    name: 'Dark Swamp',
    subtitle: 'Toxic Marshes & Shadow Mists',
    description:
      'Brave bubbling poison bogs, phantom wraiths, and cultist summoners lurking in the fog before challenging Mireheart Lich.',
    missionStart: 16,
    missionEnd: 20,
    bossMissionId: 20,
    bossName: 'Mireheart Lich',
    bossTitle: 'Sovereign of the Bog',
    crystalName: 'Amethyst Crystal of Shadow',
    themeColor: '#a855f7',
    skyTop: '#140824',
    skyBottom: '#2e1065',
    hillColor: '#1f0c42',
    groundColor: '#3b0764',
    groundTrim: '#c084fc',
    hazardColor: '#84cc16',
    badge: '🪷',
  },
  {
    id: 5,
    biome: 'citadel',
    name: 'The Final Journey',
    subtitle: 'Obsidian Fortress & Final Showdown',
    description:
      'Storm the volcanic citadel against elite tanks and berserkers surging from both sides, and overthrow Croakzilla in the Final Battle!',
    missionStart: 21,
    missionEnd: 25,
    bossMissionId: 25,
    bossName: 'Croakzilla, Shadow Emperor',
    bossTitle: 'Final Boss of the Realm',
    crystalName: 'Prismatic Crown Crystal',
    themeColor: '#ef4444',
    skyTop: '#1c050a',
    skyBottom: '#450a0a',
    hillColor: '#2d080c',
    groundColor: '#3f1018',
    groundTrim: '#f87171',
    hazardColor: '#ea580c',
    badge: '👑',
  },
];

export const ANIMAL_COMPANIONS: AnimalCompanionDef[] = [
  {
    id: 'bunn',
    name: 'Bunn',
    species: 'Baby Forest Rabbit',
    chapterId: 1,
    rescueLevel: 3,
    personality: 'Curious & Energetic',
    bio: 'Found near the moss bridges after getting cornered by slime scouts.',
    dialogue: 'Thank you for saving me, brave frog hero! Take my lucky clover!',
    rewardCoins: 50,
  },
  {
    id: 'finley',
    name: 'Finley',
    species: 'River Otter',
    chapterId: 2,
    rescueLevel: 8,
    personality: 'Playful & Swift',
    bio: 'Stranded on a broken timber raft in the middle of the roaring rapids.',
    dialogue: 'You jumped across those logs like lightning! The river spirits bless you!',
    rewardCoins: 100,
  },
  {
    id: 'pip',
    name: 'Pip',
    species: 'Courier Pigeon',
    chapterId: 3,
    rescueLevel: 13,
    personality: 'Alert & Streetwise',
    bio: 'Trapped atop a neon street barricade during the City Escape blockade.',
    dialogue: 'Coo! Watch your left flank—their pursuit drones come fast down this avenue!',
    rewardCoins: 150,
  },
  {
    id: 'wisp',
    name: 'Wisp',
    species: 'Lantern Firefly',
    chapterId: 4,
    rescueLevel: 18,
    personality: 'Mystic & Gentle',
    bio: 'Imprisoned in a shadow jar deep inside the Dark Swamp ruins.',
    dialogue: 'My lantern light will guide your shots through the cursed mist!',
    rewardCoins: 200,
  },
  {
    id: 'solaria',
    name: 'Solaria',
    species: 'Phoenix Guardian',
    chapterId: 5,
    rescueLevel: 23,
    personality: 'Noble & Majestic',
    bio: 'Ancient guardian of the Crown Crystal, freed from the Obsidian Spire.',
    dialogue: 'Only Croakzilla stands between our world and peace. Strike true!',
    rewardCoins: 500,
  },
];

const MISSION_TITLES: string[] = [
  // Chapter 1: The Lost Forest (1-5)
  'Whispering Pines',
  'Mossy Ravine',
  'Bunn’s Hideout',
  'Canopy Ambush',
  'Boss: Bramblefang',
  // Chapter 2: Dangerous River (6-10)
  'Timber Crossing',
  'Whitewater Rush',
  'Otter’s Drift',
  'Whirlpool Gauntlet',
  'Boss: Riptide Leviathan',
  // Chapter 3: City Escape (11-15)
  'Downtown Barricade',
  'Neon Expressway',
  'Skyline Rooftops',
  'Midnight Pursuit',
  'Boss: Cyber-Croak',
  // Chapter 4: Dark Swamp (16-20)
  'Misty Reed Marsh',
  'Venom Bog Crossing',
  'Firefly Shrine',
  'Cursed Catacombs',
  'Boss: Mireheart Lich',
  // Chapter 5: The Final Journey (21-25)
  'Ashen Approach',
  'Iron Bastion',
  'Phoenix Spire',
  'Throne Corridor',
  'Final Boss: Croakzilla',
];

export const STORY_MISSIONS: StoryMissionDef[] = Array.from(
  { length: TOTAL_STORY_MISSIONS },
  (_, idx) => {
    const id = idx + 1;
    const chapterIdx = Math.floor(idx / MISSIONS_PER_CHAPTER);
    const chapter = ADVENTURE_CHAPTERS[chapterIdx];
    const missionInChapter = (idx % MISSIONS_PER_CHAPTER) + 1;
    const isBoss = missionInChapter === 5;
    const isFinalBoss = id === 25;
    const companion = ANIMAL_COMPANIONS.find((a) => a.rescueLevel === id);

    const enemyPools: Record<1 | 2 | 3 | 4 | 5, { left: EnemyType[]; guard: EnemyType[] }> = {
      1: {
        left: ['slime', 'beetle', 'dasher'],
        guard: ['slime', 'beetle', 'spitter'],
      },
      2: {
        left: ['spitter', 'hunter', 'dasher'],
        guard: ['spitter', 'guard', 'hunter'],
      },
      3: {
        left: ['dasher', 'hunter', 'sniper'],
        guard: ['guard', 'sniper', 'tank'],
      },
      4: {
        left: ['phantom', 'berserker', 'spitter'],
        guard: ['summoner', 'phantom', 'berserker'],
      },
      5: {
        left: ['berserker', 'dasher', 'phantom'],
        guard: ['tank', 'summoner', 'sniper', 'berserker'],
      },
    };

    const pool = enemyPools[chapter.id];
    const worldWidth = isBoss ? 3800 : 3400 + missionInChapter * 280;
    const waterPitCount =
      chapter.id === 1
        ? missionInChapter >= 2
          ? 2
          : 1
        : chapter.id === 2
        ? 4 + Math.floor(missionInChapter / 2)
        : chapter.id === 3
        ? 1
        : chapter.id === 4
        ? 3 + Math.floor(missionInChapter / 2)
        : 3;

    const powerUpCycle: PowerUpType[][] = [
      ['rapid', 'life'],
      ['double', 'life', 'shield'],
      ['power', 'life', 'speed'],
      ['rapid', 'double', 'life'],
      ['power', 'shield', 'rapid', 'life'],
    ];

    const briefing = isFinalBoss
      ? 'Final Showdown! Repel Croakzilla’s minions attacking from the left flank and shatter the Shadow Emperor to save the realm!'
      : isBoss
      ? `Chapter ${chapter.id} Boss Battle! Fight past the ambush waves approaching from the left and defeat ${chapter.bossName} at the end gate!`
      : companion
      ? `Rescue ${companion.name} (${companion.species}) while fighting off enemies charging from the left and reaching the exit portal!`
      : `Traverse ${chapter.name}, blast pursuers approaching from the LEFT, leap hazards, and reach the Crystal Portal!`;

    return {
      id,
      chapterId: chapter.id,
      missionInChapter,
      name: MISSION_TITLES[idx] || `Mission ${id}`,
      briefing,
      isBoss,
      isFinalBoss,
      worldWidth,
      leftWaveIntervalSec: Math.max(3.2, 6.4 - chapter.id * 0.55 - missionInChapter * 0.15),
      leftWaveEnemyPool: pool.left,
      guardEnemyPool: pool.guard,
      guardCount: 5 + chapter.id * 2 + missionInChapter,
      waterPitCount,
      hasTrafficHazards: chapter.id === 3 || (chapter.id === 5 && missionInChapter >= 2),
      trafficSpeed: chapter.id === 3 ? 210 + missionInChapter * 22 : 275,
      bossName: isBoss ? chapter.bossName : undefined,
      bossHp: isFinalBoss ? 900 : isBoss ? 360 + chapter.id * 95 : undefined,
      bossType: isFinalBoss ? 'final_boss' : isBoss ? 'miniboss' : undefined,
      powerUps: powerUpCycle[missionInChapter - 1],
      rescuedAnimalId: companion?.id,
    };
  }
);

export function getChapterForMission(missionId: number): ChapterDef {
  const ch = ADVENTURE_CHAPTERS.find(
    (c) => missionId >= c.missionStart && missionId <= c.missionEnd
  );
  return ch || ADVENTURE_CHAPTERS[0];
}

export function getStoryMissionDef(missionId: number): StoryMissionDef {
  const clamped = Math.max(1, Math.min(TOTAL_STORY_MISSIONS, Math.floor(missionId) || 1));
  return STORY_MISSIONS[clamped - 1];
}

export function getChapterMissions(chapterId: number): StoryMissionDef[] {
  return STORY_MISSIONS.filter((m) => m.chapterId === chapterId);
}
