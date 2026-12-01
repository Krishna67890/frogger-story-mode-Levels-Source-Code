import React from 'react';
import type { StoryBiomeId } from '../game/adventureData';

export interface IconProps {
  className?: string;
}

/** Green crystal portal + play arrow for Launch Mission */
export const PortalLaunchIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#064e3b" stroke="#070d1c" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="7.5" stroke="#34d399" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="5" fill="#065f46" stroke="#6ee7b7" strokeWidth="1" strokeDasharray="3 2" />
    <path d="M10 8.5L16 12L10 15.5V8.5Z" fill="#ecfdf5" stroke="#070d1c" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** Handcrafted ruby heart for HP meter */
export const HeartIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M10 17.5L8.6 16.2C4.2 12.3 1.5 9.8 1.5 6.6C1.5 4.1 3.5 2.2 6 2.2C7.4 2.2 8.8 2.9 10 4C11.2 2.9 12.6 2.2 14 2.2C16.5 2.2 18.5 4.1 18.5 6.6C18.5 9.8 15.8 12.3 11.4 16.2L10 17.5Z"
      fill="#ef4444"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M4.5 5.8C4.5 4.9 5.2 4.2 6.1 4.2" stroke="#fecaca" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Emerald healing potion flask with white cross for Heal & Revive */
export const HealPotionIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <rect x="9" y="2.5" width="6" height="3" rx="1" fill="#d97706" stroke="#070d1c" strokeWidth="1.5" />
    <path
      d="M9.5 5.5H14.5V8.2L18.2 12.5C18.9 13.3 19.2 14.3 19.2 15.4V17.5C19.2 19.4 17.7 21 15.7 21H8.3C6.3 21 4.8 19.4 4.8 17.5V15.4C4.8 14.3 5.1 13.3 5.8 12.5L9.5 8.2V5.5Z"
      fill="#10b981"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M6.8 14.5H17.2V17.4C17.2 18.4 16.5 19.1 15.5 19.1H8.5C7.5 19.1 6.8 18.4 6.8 17.4V14.5Z"
      fill="#34d399"
    />
    <path d="M12 11.5V17.5M9 14.5H15" stroke="#ecfdf5" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

/** Cyan crystal shield icon */
export const ShieldIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M10 2L17 4.6V9.8C17 13.8 14 16.9 10 18.2C6 16.9 3 13.8 3 9.8V4.6L10 2Z"
      fill="#0ea5e9"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M10 4.2V15.8C12.8 14.7 14.8 12.5 14.8 9.8V5.9L10 4.2Z" fill="#7dd3fc" opacity="0.55" />
  </svg>
);

/** Golden crystal energy bolt for Special Attack */
export const EnergyBoltIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M13.5 2L5 13.2H11.2L9.8 22L19 10.6H12.7L13.5 2Z"
      fill="#fbbf24"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M12.5 5.4L8 11.8H11.8L11.2 16.5L15.8 11.6H12.2L12.5 5.4Z" fill="#fef08a" />
  </svg>
);

/** Emerald-cyan vortex glyph for Magical Trail distance */
export const MagicTrailIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="#0f172a" stroke="#070d1c" strokeWidth="1.5" />
    <path
      d="M12 4.8C16.2 4.8 19.2 7.8 19.2 11.8C19.2 15.2 16.5 17.8 13.2 17.8C10.5 17.8 8.6 15.9 8.6 13.4C8.6 11.3 10.2 9.8 12.2 9.8C13.7 9.8 14.8 10.9 14.8 12.3"
      stroke="#22d3ee"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M12 19.2C7.8 19.2 4.8 16.2 4.8 12.2C4.8 9.2 6.8 6.8 9.6 6.2"
      stroke="#34d399"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12.2" r="1.7" fill="#ecfeff" />
  </svg>
);

/** Handcrafted cyan/amber energy blaster burst for Shoot */
export const BlasterShotIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M3 10.5H10.5L14 7L21.5 12L14 17L10.5 13.5H3V10.5Z"
      fill="#38bdf8"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="15" cy="12" r="2.5" fill="#fef08a" />
    <path d="M5.5 12H10" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Crisp upward arcade frog leap chevron for Jump button */
export const JumpLeapIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M12 4L19.5 11.5L16.5 14.2L13.8 11.5V19.5H10.2V11.5L7.5 14.2L4.5 11.5L12 4Z"
      fill="#ecfdf5"
      stroke="#070d1c"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M8.5 21H15.5" stroke="#bbf7d0" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Clean circular retry arrow icon */
export const RetryArrowIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M19.5 12A7.5 7.5 0 1 1 17.1 6.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M18.8 3.2V8.2H13.8"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Handcrafted adventure map with trail and waypoint pin */
export const MapScrollIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M3.5 6.2L9 4L15 6.2L20.5 4V17.8L15 20L9 17.8L3.5 20V6.2Z"
      fill="#fde68a"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M9 4V17.8M15 6.2V20" stroke="#d97706" strokeWidth="1.3" />
    <path d="M6 14.5C8 12.5 10.5 13 12 11.5C13.5 10 15.5 10.5 17.5 8.5" stroke="#059669" strokeWidth="1.6" strokeDasharray="2 2" strokeLinecap="round" />
    <circle cx="17.5" cy="8.5" r="2" fill="#ef4444" stroke="#070d1c" strokeWidth="1" />
  </svg>
);

/** Crimson horned boss emblem (replaces sword emoji) */
export const BossEmblemIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M4.5 5.5L8 9.2C9.2 8.4 10.6 8 12 8C13.4 8 14.8 8.4 16 9.2L19.5 5.5L18.2 11.5C18.7 12.4 19 13.4 19 14.5C19 18 15.9 20.5 12 20.5C8.1 20.5 5 18 5 14.5C5 13.4 5.3 12.4 5.8 11.5L4.5 5.5Z"
      fill="#e11d48"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <rect x="8.2" y="13" width="2.4" height="2.4" rx="0.6" fill="#fef08a" />
    <rect x="13.4" y="13" width="2.4" height="2.4" rx="0.6" fill="#fef08a" />
    <path d="M9.5 17.5H14.5" stroke="#fecdd3" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Handcrafted gold coin icon */
export const CoinIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="#f59e0b" stroke="#070d1c" strokeWidth="1.6" />
    <circle cx="10" cy="10" r="5.5" fill="#fde047" />
    <rect x="9" y="6.8" width="2" height="6.4" rx="1" fill="#b45309" />
  </svg>
);

/** Faceted cyan crystal gem icon */
export const GemCrystalIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M5.5 3.2H14.5L18 7.6L10 17.5L2 7.6L5.5 3.2Z"
      fill="#06b6d4"
      stroke="#070d1c"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M5.5 3.2L7.5 7.6L10 17.5L12.5 7.6L14.5 3.2" stroke="#cffafe" strokeWidth="1.1" />
    <path d="M2 7.6H18" stroke="#a5f3fc" strokeWidth="1.1" />
  </svg>
);

/** Handcrafted pixel-styled 5-point star */
export const StarCrestIcon: React.FC<IconProps & { filled?: boolean }> = ({
  className = 'w-4 h-4',
  filled = true,
}) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M10 2.2L12.4 7L17.7 7.8L13.8 11.5L14.7 16.8L10 14.3L5.3 16.8L6.2 11.5L2.3 7.8L7.6 7L10 2.2Z"
      fill={filled ? '#facc15' : '#1e293b'}
      stroke={filled ? '#070d1c' : '#475569'}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {filled && (
      <path d="M10 4.6L11.2 7.2L14 7.7" stroke="#fef9c3" strokeWidth="1.1" strokeLinecap="round" />
    )}
  </svg>
);

/** Brass & steel padlock icon */
export const LockPadIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d="M8 10V7.5C8 5.3 9.8 3.5 12 3.5C14.2 3.5 16 5.3 16 7.5V10" stroke="#94a3b8" strokeWidth="2.3" strokeLinecap="round" />
    <rect x="5.5" y="10" width="13" height="10.5" rx="2.5" fill="#475569" stroke="#070d1c" strokeWidth="1.6" />
    <circle cx="12" cy="14.5" r="1.6" fill="#fbbf24" />
    <path d="M12 15.8V17.6" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Sanctuary companion paw emblem */
export const PawCrestIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <circle cx="6.5" cy="9" r="2.2" fill="#fcd34d" stroke="#070d1c" strokeWidth="1.3" />
    <circle cx="10.3" cy="6.2" r="2.2" fill="#fcd34d" stroke="#070d1c" strokeWidth="1.3" />
    <circle cx="14.7" cy="6.2" r="2.2" fill="#fcd34d" stroke="#070d1c" strokeWidth="1.3" />
    <circle cx="18.2" cy="9" r="2.1" fill="#fcd34d" stroke="#070d1c" strokeWidth="1.3" />
    <path
      d="M7.5 14.5C7.5 12.2 9.5 10.6 12 10.6C14.5 10.6 16.5 12.2 16.5 14.5C16.5 17 14.8 18.6 12 18.6C9.2 18.6 7.5 17 7.5 14.5Z"
      fill="#fbbf24"
      stroke="#070d1c"
      strokeWidth="1.5"
    />
  </svg>
);

/** Royal crown icon for Kingdom Saved / Final Chapter */
export const CrownIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M3.5 18L2.5 8L8 12L12 5.5L16 12L21.5 8L20.5 18H3.5Z"
      fill="#fbbf24"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <rect x="4" y="18" width="16" height="2.6" rx="1" fill="#d97706" stroke="#070d1c" strokeWidth="1.4" />
    <circle cx="12" cy="14" r="1.4" fill="#ef4444" />
  </svg>
);

/** Golden victory trophy icon */
export const TrophyIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M7 4H17V10.5C17 13.3 14.8 15.5 12 15.5C9.2 15.5 7 13.3 7 10.5V4Z"
      fill="#fbbf24"
      stroke="#070d1c"
      strokeWidth="1.6"
    />
    <path d="M7 6H4.2C4.2 9.2 5.5 11 7 11.2M17 6H19.8C19.8 9.2 18.5 11 17 11.2" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 15.5V19M8.5 19.5H15.5" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Chronicle lore tome icon */
export const ChronicleBookIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M4.5 5C4.5 4.2 5.2 3.5 6 3.5H18.5V19.5H6C5.2 19.5 4.5 18.8 4.5 18V5Z"
      fill="#10b981"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M7.5 3.5V19.5" stroke="#065f46" strokeWidth="1.6" />
    <rect x="10" y="7" width="6" height="4" rx="0.8" fill="#d1fae5" stroke="#070d1c" strokeWidth="1.1" />
  </svg>
);

/** Directional left-flank ambush chevrons */
export const AmbushArrowIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M4 12L10 6.5V10H14.5L19.5 6.5V17.5L14.5 14H10V17.5L4 12Z"
      fill="#fb923c"
      stroke="#070d1c"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

/** Left/Right directional move arrow for touch pad */
export const MoveArrowIcon: React.FC<IconProps & { direction: 'left' | 'right' }> = ({
  className = 'w-6 h-6',
  direction,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`shrink-0 ${direction === 'left' ? 'rotate-180' : ''} ${className}`}
    aria-hidden="true"
  >
    <path
      d="M7 5.5L17.5 12L7 18.5V5.5Z"
      fill="#f8fafc"
      stroke="#070d1c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

/** Crisp play triangle */
export const PlayArrowIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d="M5.5 3.8L16 10L5.5 16.2V3.8Z" fill="currentColor" stroke="#070d1c" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** Crisp dual pause bars */
export const PauseBarsIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <rect x="4.5" y="3.5" width="4" height="13" rx="1" fill="currentColor" />
    <rect x="11.5" y="3.5" width="4" height="13" rx="1" fill="currentColor" />
  </svg>
);

/** Emerald seal checkmark */
export const CheckSealIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="#10b981" stroke="#070d1c" strokeWidth="1.4" />
    <path d="M6.5 10.2L8.9 12.6L13.8 7.5" stroke="#ecfdf5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Handcrafted arcade controller icon for Classic Mode button */
export const GamepadIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <rect x="2.5" y="6.5" width="19" height="11" rx="5" fill="#0f172a" stroke="#070d1c" strokeWidth="1.5" />
    <path d="M7.5 9.5V14.5M5 12H10" stroke="#4dff99" strokeWidth="2" strokeLinecap="round" />
    <circle cx="15.5" cy="10.5" r="1.2" fill="#facc15" />
    <circle cx="18" cy="13" r="1.2" fill="#38bdf8" />
  </svg>
);

/** Service wrench emblem for Rewarded Ad fallback modal */
export const WrenchBadgeIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.5 5.5 0 0 1-7.4 7.4l-6.6 6.6a2.1 2.1 0 0 1-3-3l6.6-6.6a5.5 5.5 0 0 1 7.4-7.4l-3.1 3.1Z"
      fill="#fbbf24"
      stroke="#070d1c"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

/** Handcrafted Chapter Biome Emblem replacing biome emojis */
export const BiomeIcon: React.FC<IconProps & { biome: StoryBiomeId }> = ({
  biome,
  className = 'w-6 h-6',
}) => {
  if (biome === 'forest') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
        <path d="M12 3L18.5 11H15L19.5 17H4.5L9 11H5.5L12 3Z" fill="#22c55e" stroke="#070d1c" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="10.2" y="17" width="3.6" height="4.2" rx="0.6" fill="#92400e" stroke="#070d1c" strokeWidth="1.3" />
      </svg>
    );
  }
  if (biome === 'river') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="2.5" y="4" width="19" height="16" rx="4" fill="#0369a1" stroke="#070d1c" strokeWidth="1.6" />
        <path d="M5 10C7 8.5 9 11.5 11.5 10C14 8.5 16.5 11.5 19 10" stroke="#7dd3fc" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M5 14.8C7 13.3 9 16.3 11.5 14.8C14 13.3 16.5 16.3 19 14.8" stroke="#bae6fd" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (biome === 'city') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="3" y="9" width="5.5" height="11.5" fill="#334155" stroke="#070d1c" strokeWidth="1.5" />
        <rect x="9.2" y="4" width="6" height="16.5" fill="#475569" stroke="#070d1c" strokeWidth="1.5" />
        <rect x="15.8" y="11" width="5.2" height="9.5" fill="#334155" stroke="#070d1c" strokeWidth="1.5" />
        <rect x="10.8" y="6.5" width="1.2" height="1.6" fill="#facc15" />
        <rect x="12.6" y="6.5" width="1.2" height="1.6" fill="#facc15" />
        <rect x="10.8" y="9.8" width="1.2" height="1.6" fill="#38bdf8" />
        <rect x="12.6" y="9.8" width="1.2" height="1.6" fill="#38bdf8" />
        <rect x="4.6" y="11.5" width="1.6" height="1.6" fill="#facc15" />
        <rect x="17.5" y="13.5" width="1.6" height="1.6" fill="#38bdf8" />
      </svg>
    );
  }
  if (biome === 'swamp') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
        <ellipse cx="12" cy="17.5" rx="8.5" ry="3" fill="#4c1d95" stroke="#070d1c" strokeWidth="1.5" />
        <path d="M12 6C14.5 9 15 12 12 15C9 12 9.5 9 12 6Z" fill="#c084fc" stroke="#070d1c" strokeWidth="1.4" />
        <path d="M7 9.5C9.5 10.5 11 12.5 11 15C8.5 14.5 7 12.5 7 9.5Z" fill="#a855f7" stroke="#070d1c" strokeWidth="1.3" />
        <path d="M17 9.5C14.5 10.5 13 12.5 13 15C15.5 14.5 17 12.5 17 9.5Z" fill="#a855f7" stroke="#070d1c" strokeWidth="1.3" />
      </svg>
    );
  }
  return <CrownIcon className={className} />;
};
