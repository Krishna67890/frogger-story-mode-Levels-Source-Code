import React, { useEffect } from 'react';
import { audioManager } from '../game/audioManager';

interface HowToPlayScreenProps {
  onBack: () => void;
}

const SECTIONS = [
  {
    title: '🎯 OBJECTIVE',
    border: 'border-[#4dff99]',
    heading: 'text-[#4dff99]',
    lines: [
      'Cross busy roads, obstacle medians, and flowing rivers to reach the glowing green Goal Pad.',
      'Conquer all 50 handcrafted levels across 5 difficulty tiers.',
      'Touch yellow Checkpoint flags on safe medians to save mid-level progress.',
      'Collect gold coins and earn up to 3 Stars per level.',
    ],
  },
  {
    title: '🎮 CONTROLS',
    border: 'border-[#4dd9ff]',
    heading: 'text-[#4dd9ff]',
    lines: [
      'Keyboard: Arrow Keys or WASD to hop 1 tile per press.',
      'Mobile / Touch: Swipe anywhere on the screen or tap the on-screen D-Pad.',
      'Esc: Pause Menu & Restart Level.',
      'Gamepad: Left Stick / D-Pad to move.',
    ],
  },
  {
    title: '🚗 HAZARDS & PLATFORMS',
    border: 'border-[#ffd94d]',
    heading: 'text-[#ffd94d]',
    lines: [
      'Traffic: Cars, Trucks, Buses, and fast Racers — avoid getting hit!',
      'Rivers: Hop onto Logs, Wooden Rafts, and Turtles to cross water safely.',
      'Sinking Turtles: Green turtles dive underwater periodically — hop off before they submerge!',
      'Trees, Rocks & Barriers: Solid safe-zone obstacles block movement.',
    ],
  },
  {
    title: '🪙 COINS & FROG SHOP',
    border: 'border-[#ff6666]',
    heading: 'text-[#ff6666]',
    lines: [
      'Earn coins from level pickups, first-clear level bonuses, missions, and achievements.',
      'Replaying completed levels will not grant duplicate coin rewards for already-collected coins.',
      'Spend coins in the Frog Shop on Extra Hearts, Swift Hopper, Coin Magnet, Traffic Shield, and Skins!',
    ],
  },
];

export const HowToPlayScreen: React.FC<HowToPlayScreenProps> = ({ onBack }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        audioManager.playNamedSfx('click');
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center px-2.5 sm:px-4 py-2 sm:py-3 overflow-hidden safe-area-root">
      <h1 className="font-ui text-base sm:text-xl font-bold text-[#66ffbf] mb-2 tracking-wider text-center shrink-0">
        HOW TO PLAY
      </h1>

      <div className="flex-1 w-full max-w-4xl overflow-y-auto space-y-2.5 pr-0.5">
        {SECTIONS.map((s) => (
          <div
            key={s.title}
            className={`rounded-xl border-2 ${s.border} bg-[#141f38]/65 p-3 sm:p-4 shadow-md`}
          >
            <h2 className={`font-ui text-xs sm:text-base font-bold mb-1.5 ${s.heading}`}>{s.title}</h2>
            <ul className="space-y-1">
              {s.lines.map((line) => (
                <li key={line} className="font-ui text-[11px] sm:text-xs text-[#d9e6ff]">
                  &bull; {line}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          audioManager.playNamedSfx('click');
          onBack();
        }}
        className="mt-2 shrink-0 w-36 sm:w-44 h-8 sm:h-9 rounded-[16px] border-2 border-[#99ebff] bg-[#4dd9ff] hover:bg-[#7ae3ff] font-ui text-xs sm:text-sm font-bold text-[#0d141f] shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer"
      >
        BACK
      </button>
    </div>
  );
};
