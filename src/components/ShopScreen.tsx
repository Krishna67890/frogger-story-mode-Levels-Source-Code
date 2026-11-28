import React, { useEffect, useState } from 'react';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';
import { SKIN_ITEMS, UPGRADE_ITEMS } from '../game/shop';
import { RewardedAdModal } from './RewardedAdModal';

interface ShopScreenProps {
  onBack: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({ onBack }) => {
  const [save, setSave] = useState(() => saveManager.getData());
  const [adModalOpen, setAdModalOpen] = useState(false);

  useEffect(() => {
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

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center px-2.5 sm:px-4 py-2 sm:py-3 overflow-hidden safe-area-root">
      <div className="w-full max-w-4xl flex items-center justify-between gap-2 mb-2 shrink-0">
        <div>
          <h1 className="font-ui text-base sm:text-xl font-bold text-[#66ffbf]">
            COINS, REWARDS &amp; FROG SHOP
          </h1>
          <p className="font-ui text-[10px] sm:text-xs text-[#99b3ff]">
            Lifetime: {save.total_coins} 🪙 &bull; Star Coins: {save.total_special_coins} 🌟
          </p>
        </div>
        <div className="rounded-full border border-[#ffd94d]/50 bg-[#1a2238] px-3 py-1 font-ui text-xs sm:text-sm text-[#ffd94d] font-bold">
          🪙 {save.coins} BALANCE
        </div>
      </div>

      <div className="flex-1 w-full max-w-4xl overflow-y-auto space-y-4 pr-0.5">
        {/* Rewarded Ad Bonus */}
        <section className="rounded-2xl border-2 border-[#ffd94d]/50 bg-gradient-to-r from-[#1d1b3a]/90 via-[#152445]/90 to-[#142d38]/90 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="text-3xl">🪙</div>
            <div>
              <h2 className="font-ui text-base sm:text-lg font-bold text-[#ffd94d]">
                FREE BONUS COINS — WATCH REWARDED AD
              </h2>
              <p className="font-ui text-xs text-[#bfd1ff]">
                Watch a short sponsored video to earn +15 Coins instantly • Ads Watched: {save.total_ads_watched ?? 0}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              setAdModalOpen(true);
            }}
            className="shrink-0 px-5 h-10 rounded-xl border-2 border-[#a7f3d0] bg-gradient-to-r from-[#4dff99] to-[#38f2ff] font-ui text-xs sm:text-sm font-bold text-[#050d1a] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            WATCH AD (+15 🪙)
          </button>
        </section>

        {/* Upgrades */}
        <section>
          <h2 className="font-ui text-xl text-[#4dd9ff] mb-3">
            PERMANENT UPGRADES
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {UPGRADE_ITEMS.map((item) => {
              const lvl = save.upgrades[item.key];
              const maxed = lvl >= item.maxLevel;
              const cost = maxed ? 0 : item.costs[lvl];
              const canAfford = !maxed && save.coins >= cost;

              return (
                <div
                  key={item.key}
                  className="rounded-2xl border border-[#4dd9ff]/35 bg-[#131e38]/80 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="text-3xl">{item.icon}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-ui text-lg text-white">{item.name}</h3>
                        <span className="font-ui text-xs text-[#66ffbf]">
                          LV {lvl}/{item.maxLevel}
                        </span>
                      </div>
                      <p className="font-ui text-xs text-[#bfd1ff] mt-1">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={maxed || !canAfford}
                    onClick={() => {
                      if (saveManager.buyUpgrade(item.key)) {
                        audioManager.playNamedSfx('coin');
                      }
                    }}
                    className={`w-full h-9 rounded-xl border font-ui text-sm font-bold transition-transform ${
                      maxed
                        ? 'bg-[#1f2947] border-white/15 text-[#66ffbf] cursor-default'
                        : canAfford
                        ? 'bg-[#ffd94d] hover:bg-[#ffe37a] border-[#ffeb99] text-[#050d1a] hover:scale-[1.02] cursor-pointer'
                        : 'bg-[#1a2238] border-white/15 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'MAXED OUT' : `BUY (${cost} COINS)`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Skins */}
        <section>
          <h2 className="font-ui text-xl text-[#bf80ff] mb-3">
            CHARACTER SKINS
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SKIN_ITEMS.map((skin) => {
              const owned = save.owned_skins.includes(skin.id);
              const equipped = save.selected_skin === skin.id;
              const canAfford = save.coins >= skin.cost;

              return (
                <div
                  key={skin.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    equipped
                      ? 'bg-[#1d3330]/80 border-[#4dff99]'
                      : 'bg-[#131e38]/80 border-[#bf80ff]/35'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl border-2 border-white/30 shrink-0"
                      style={{ backgroundColor: skin.previewColor }}
                    />
                    <div>
                      <h3 className="font-ui text-lg text-white">{skin.name}</h3>
                      <p className="font-ui text-xs text-[#bfd1ff]">{skin.desc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => {
                      if (saveManager.buyOrSelectSkin(skin.id)) {
                        audioManager.playNamedSfx(owned ? 'click' : 'coin');
                      }
                    }}
                    className={`w-full h-9 rounded-xl border font-ui text-sm font-bold transition-transform ${
                      equipped
                        ? 'bg-[#4dff99] border-[#99ffcc] text-[#050d1a] cursor-default'
                        : owned
                        ? 'bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff] text-[#050d1a] cursor-pointer'
                        : canAfford
                        ? 'bg-[#ffd94d] hover:bg-[#ffe37a] border-[#ffeb99] text-[#050d1a] cursor-pointer'
                        : 'bg-[#1a2238] border-white/15 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {equipped
                      ? 'EQUIPPED'
                      : owned
                      ? 'EQUIP'
                      : `UNLOCK (${skin.cost} COINS)`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <button
        type="button"
        onClick={() => {
          audioManager.playNamedSfx('click');
          onBack();
        }}
        className="mt-2.5 shrink-0 w-36 sm:w-44 h-8.5 sm:h-9.5 rounded-[16px] border-2 border-[#99ebff] bg-[#4dd9ff] hover:bg-[#7ae3ff] font-ui text-sm font-bold text-[#0d141f] shadow-md transition-transform hover:scale-105 cursor-pointer"
      >
        BACK
      </button>

      <RewardedAdModal
        open={adModalOpen}
        rewardKind="bonus_coins"
        onRewardEarned={() => {
          saveManager.recordAdWatched(15);
          setAdModalOpen(false);
        }}
        onClose={() => setAdModalOpen(false)}
      />
    </div>
  );
};
