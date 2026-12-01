import React, { useEffect, useState } from 'react';
import { adManager } from '../game/adManager';
import { audioManager } from '../game/audioManager';
import { TIER_NAMES } from '../game/constants';
import { LEVELS } from '../game/levels';
import { saveManager } from '../game/saveManager';
import { AdBannerStrip } from './AdBannerStrip';
import { InterstitialAdModal } from './InterstitialAdModal';

interface LevelSelectScreenProps {
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

const TIER_SHORT_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '1–10',
  2: '11–20',
  3: '21–30',
  4: '31–40',
  5: '41–50',
};

const TIER_FULL_NAMES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Tier 1: Easy Tutorials (1–10)',
  2: 'Tier 2: River & Road (11–20)',
  3: 'Tier 3: Medium Tactics (21–30)',
  4: 'Tier 4: Hard Gauntlet (31–40)',
  5: 'Tier 5: Expert Finale (41–50)',
};

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  onSelectLevel,
  onBack,
}) => {
  const [save, setSave] = useState(() => saveManager.getData());
  const [selectedTier, setSelectedTier] = useState<1 | 2 | 3 | 4 | 5>(() => {
    const tier = Math.floor((saveManager.getData().unlocked_level - 1) / 10) + 1;
    return Math.min(5, Math.max(1, tier)) as 1 | 2 | 3 | 4 | 5;
  });
  const [pendingLevelId, setPendingLevelId] = useState<number | null>(null);
  const [adModalOpen, setAdModalOpen] = useState(false);

  useEffect(() => {
    audioManager.startMusicFadeIn('menu');
    const unsub = saveManager.subscribe(() => {
      setSave({ ...saveManager.getData() });
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        audioManager.playNamedSfx('click');
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKey);
    };
  }, [onBack]);

  const handleSelectLevelWithAd = (lvlId: number) => {
    audioManager.playNamedSfx('click');
    if (adManager.shouldShowInterstitial(6000)) {
      setPendingLevelId(lvlId);
      setAdModalOpen(true);
    } else {
      onSelectLevel(lvlId);
    }
  };

  const tierLevels = LEVELS.filter((l) => l.tier === selectedTier);
  const totalStars = Object.values(save.level_progress).reduce(
    (sum, rec) => sum + (rec.stars || 0),
    0
  );

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center px-2 sm:px-4 py-1.5 sm:py-2.5 overflow-hidden safe-area-root">
      {/* Top Header Row */}
      <div className="w-full max-w-5xl flex flex-row items-center justify-between gap-1.5 sm:gap-3 mb-1 sm:mb-1.5 shrink-0">
        <div className="min-w-0 flex-1">
          <h1 className="font-ui text-xs sm:text-base font-bold text-[#66ffbf] truncate">
            SELECT LEVEL (1–50)
          </h1>
          <p className="font-ui text-[9px] sm:text-xs text-[#99b3ff] truncate">
            Unlocked: {save.unlocked_level}/50 &bull; Stars: {totalStars}/150 &bull; Coins: {save.coins}
          </p>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectLevelWithAd(save.unlocked_level)}
            className="px-2.5 sm:px-3.5 h-6.5 sm:h-7.5 rounded-lg sm:rounded-xl border-2 border-[#8cffbf] bg-[#4dff99] hover:bg-[#70ffad] font-ui text-[10px] sm:text-xs font-bold text-[#050d1a] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
          >
            PLAY LV {save.unlocked_level}
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              onBack();
            }}
            className="px-2.5 sm:px-3.5 h-6.5 sm:h-7.5 rounded-lg sm:rounded-xl border-2 border-[#99ebff] bg-[#4dd9ff] hover:bg-[#7ae3ff] font-ui text-[10px] sm:text-xs font-bold text-[#0d141f] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
          >
            BACK
          </button>
        </div>
      </div>

      {/* Tier Tabs: Strict 5-column single horizontal row */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5 mb-1 w-full max-w-5xl shrink-0">
        {([1, 2, 3, 4, 5] as const).map((tier) => {
          const active = tier === selectedTier;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => {
                audioManager.playNamedSfx('click');
                setSelectedTier(tier);
              }}
              className={`h-6 sm:h-7 px-0.5 sm:px-1.5 rounded-lg sm:rounded-xl border-2 font-ui text-[10px] sm:text-xs font-bold text-[#050d1a] transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer whitespace-nowrap overflow-hidden text-ellipsis ${
                active
                  ? 'bg-[#66ffbf] border-[#b3ffdf]'
                  : 'bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]'
              }`}
            >
              <span className="sm:hidden">{TIER_SHORT_LABELS[tier]}</span>
              <span className="hidden sm:inline">{TIER_NAMES[tier]}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Tier Banner */}
      <div className="font-ui text-[10px] sm:text-xs font-bold text-[#66ffbf] tracking-wide mb-1 text-center shrink-0">
        {TIER_FULL_NAMES[selectedTier]}
      </div>

      {/* 10 Levels Grid for selected tier */}
      <div className="flex-1 w-full max-w-5xl overflow-y-auto pr-0.5">
        <div className="grid grid-cols-2 sm:grid-cols-5 landscape:grid-cols-5 gap-1.5 sm:gap-2">
          {tierLevels.map((lvl) => {
            const unlocked = lvl.id <= save.unlocked_level;
            const prog = save.level_progress[lvl.id];
            const stars = prog?.stars ?? 0;
            const coinsCollected = prog?.collectedCoins.length ?? 0;
            const totalLevelCoins = lvl.coins.length;
            const isBoss = lvl.id % 10 === 0;

            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  if (!unlocked) return;
                  handleSelectLevelWithAd(lvl.id);
                }}
                className={`relative rounded-xl border-2 p-1.5 sm:p-2 landscape:p-1 text-left transition-all flex flex-col justify-between min-h-[58px] sm:min-h-[78px] landscape:min-h-[54px] ${
                  unlocked
                    ? isBoss
                      ? 'bg-[#2a173b]/85 border-[#ffd94d]/70 hover:border-[#ffd94d] hover:scale-[1.02] cursor-pointer shadow-sm'
                      : 'bg-[#131e38]/90 border-[#4dd9ff]/50 hover:border-[#66ffbf] hover:scale-[1.02] cursor-pointer shadow-sm'
                    : 'bg-[#0d1324]/60 border-white/10 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-ui text-xs sm:text-sm font-bold ${
                      unlocked
                        ? isBoss
                          ? 'text-[#ffd94d]'
                          : 'text-[#66ffbf]'
                        : 'text-[#7380a6]'
                    }`}
                  >
                    LV {lvl.id}
                  </span>
                  <span className="text-[11px] sm:text-xs">
                    {!unlocked ? '🔒' : prog?.firstClearClaimed ? '✅' : isBoss ? '👑' : '🐸'}
                  </span>
                </div>

                <div className="font-ui text-[9px] sm:text-[11px] text-[#d9e6ff] truncate my-0.5">
                  {lvl.name}
                </div>

                <div className="flex items-center justify-between font-ui text-[9px] sm:text-[10px]">
                  <div className="text-[10px] sm:text-xs tracking-tight">
                    {[1, 2, 3].map((s) => (
                      <span
                        key={s}
                        className={s <= stars ? 'text-[#ffd94d]' : 'text-white/20'}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <span className="text-[#99b3ff]">
                    🪙 {coinsCollected}/{totalLevelCoins}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-5xl shrink-0 mt-1">
        <AdBannerStrip />
      </div>

      <InterstitialAdModal
        open={adModalOpen}
        onComplete={() => {
          setAdModalOpen(false);
          if (pendingLevelId !== null) {
            const id = pendingLevelId;
            setPendingLevelId(null);
            onSelectLevel(id);
          }
        }}
      />
    </div>
  );
};
