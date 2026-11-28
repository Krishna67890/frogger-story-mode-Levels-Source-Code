import type { ShopUpgrades, SkinId } from './types';

export interface UpgradeItemDef {
  key: keyof ShopUpgrades;
  name: string;
  desc: string;
  maxLevel: number;
  costs: number[];
  icon: string;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  desc: string;
  cost: number;
  previewColor: string;
}

export const UPGRADE_ITEMS: UpgradeItemDef[] = [
  {
    key: 'extraHearts',
    name: 'Extra Starting Hearts',
    desc: 'Start every level with +1 extra life per rank.',
    maxLevel: 2,
    costs: [40, 90],
    icon: '❤️',
  },
  {
    key: 'swiftHopper',
    name: 'Swift Hopper',
    desc: 'Increase hop speed by +15% per rank for tighter crossings.',
    maxLevel: 2,
    costs: [35, 80],
    icon: '⚡',
  },
  {
    key: 'coinMagnet',
    name: 'Coin Magnet',
    desc: 'Pull in nearby coins from a wider pickup radius.',
    maxLevel: 2,
    costs: [30, 70],
    icon: '🧲',
  },
  {
    key: 'shieldCharges',
    name: 'Traffic Shield',
    desc: 'Survive 1 vehicle collision per level automatically.',
    maxLevel: 1,
    costs: [120],
    icon: '🛡️',
  },
];

export const SKIN_ITEMS: SkinDef[] = [
  {
    id: 'explorer',
    name: 'City Explorer',
    desc: 'Original classic pixel-art jumper.',
    cost: 0,
    previewColor: '#4da6ff',
  },
  {
    id: 'emerald',
    name: 'Emerald Frog',
    desc: 'Classic bright green arcade pond frog.',
    cost: 25,
    previewColor: '#3be675',
  },
  {
    id: 'golden',
    name: 'Golden Hopper',
    desc: 'Prestigious shimmering gold amphibian.',
    cost: 75,
    previewColor: '#ffd93b',
  },
  {
    id: 'cyber',
    name: 'Cyber Neon Frog',
    desc: 'Glowing synthwave neon frog.',
    cost: 110,
    previewColor: '#38f2ff',
  },
];
