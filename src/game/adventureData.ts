export interface ChapterDef {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  levelStart: number;
  levelEnd: number;
  requiredStars: number;
  crystalName: string;
  themeColor: string;
  badge: string;
}

export interface AnimalCompanionDef {
  id: string;
  name: string;
  species: string;
  chapterId: number;
  rescueLevel: number;
  personality: string;
  bio: string;
  dialogue: string;
  rewardCoins: number;
}

export const ADVENTURE_CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    name: 'The Lost Forest',
    subtitle: 'Where the Journey Begins',
    description: 'A mysterious storm scattered the 5 Magical Forest Crystals. Help the forest creatures and recover the first crystal!',
    levelStart: 1,
    levelEnd: 10,
    requiredStars: 0,
    crystalName: 'Emerald Crystal of Growth',
    themeColor: '#22c55e',
    badge: '🌿',
  },
  {
    id: 2,
    name: 'Jungle Secrets',
    subtitle: 'Canopy Ruins & Vine Trails',
    description: 'Venture deep into the ancient jungle, avoid swinging hazards, and retrieve the second crystal from temple ruins.',
    levelStart: 11,
    levelEnd: 20,
    requiredStars: 15,
    crystalName: 'Sunstone Crystal of Vitality',
    themeColor: '#eab308',
    badge: '🌴',
  },
  {
    id: 3,
    name: 'Frozen Kingdom',
    subtitle: 'Glaciers & Slippery Ice',
    description: 'Navigate treacherous ice sheets, snowstorms, and frozen rivers to uncover the third crystal.',
    levelStart: 21,
    levelEnd: 30,
    requiredStars: 45,
    crystalName: 'Sapphire Crystal of Wisdom',
    themeColor: '#3b82f6',
    badge: '❄️',
  },
  {
    id: 4,
    name: 'Ocean Mystery',
    subtitle: 'Tidal Currents & Coral Reefs',
    description: 'Dive into turquoise waters and swim across swirling ocean currents to rescue trapped sea creatures and find the fourth crystal.',
    levelStart: 31,
    levelEnd: 40,
    requiredStars: 75,
    crystalName: 'Aquamarine Crystal of Tides',
    themeColor: '#06b6d4',
    badge: '🌊',
  },
  {
    id: 5,
    name: 'The Final Kingdom',
    subtitle: 'Mount Crystal & The Summit',
    description: 'Face the ultimate trials, defeat guardian challenges, unite all five crystals, and restore peace to the realm!',
    levelStart: 41,
    levelEnd: 50,
    requiredStars: 110,
    crystalName: 'Prismatic Crown Crystal',
    themeColor: '#a855f7',
    badge: '👑',
  },
];

export const ANIMAL_COMPANIONS: AnimalCompanionDef[] = [
  {
    id: 'bunn',
    name: 'Bunn',
    species: 'Baby Rabbit',
    chapterId: 1,
    rescueLevel: 3,
    personality: 'Curious & Energetic',
    bio: 'Rescued near the forest path after getting lost in the stormy gale.',
    dialogue: 'Thank you for saving me, brave frog hero! Good luck finding the crystal!',
    rewardCoins: 50,
  },
  {
    id: 'moko',
    name: 'Moko',
    species: 'Jungle Monkey',
    chapterId: 2,
    rescueLevel: 15,
    personality: 'Mischievous & Clever',
    bio: 'Trapped by falling vines in the ancient temple ruins.',
    dialogue: 'Ooh-ooh-aah! Take this shiny banana coin as thanks for your help!',
    rewardCoins: 100,
  },
  {
    id: 'pippin',
    name: 'Pippin',
    species: 'Snow Penguin',
    chapterId: 3,
    rescueLevel: 25,
    personality: 'Cheerful & Chilly',
    bio: 'Stranded on a drifting ice floe during a harsh blizzard.',
    dialogue: 'Brrr! It was so cold out there. You are a true champion of the North!',
    rewardCoins: 150,
  },
  {
    id: 'marina',
    name: 'Marina',
    species: 'Sea Dolphin',
    chapterId: 4,
    rescueLevel: 35,
    personality: 'Graceful & Wise',
    bio: 'Caught in swirling whirlpools near the coral labyrinth.',
    dialogue: 'May the ocean currents guide your leaps safely to victory!',
    rewardCoins: 200,
  },
  {
    id: 'solaria',
    name: 'Solaria',
    species: 'Ancient Phoenix Guardian',
    chapterId: 5,
    rescueLevel: 48,
    personality: 'Noble & Majestic',
    bio: 'The ancient guardian of Mount Crystal, freed from shadow curse.',
    dialogue: 'The crystals glow brighter with your pure heart. Restore the kingdom!',
    rewardCoins: 500,
  },
];

export function getChapterForLevel(levelId: number): ChapterDef {
  const ch = ADVENTURE_CHAPTERS.find((c) => levelId >= c.levelStart && levelId <= c.levelEnd);
  return ch || ADVENTURE_CHAPTERS[0];
}
