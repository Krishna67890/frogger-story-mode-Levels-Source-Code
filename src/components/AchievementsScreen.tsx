import React, { useEffect, useState } from 'react';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENTS,
  getAchievementProgress,
} from '../game/achievements';
import { audioManager } from '../game/audioManager';
import { formatDailyResetCountdown } from '../game/dailyMissions';
import { saveManager } from '../game/saveManager';
import type { AchievementCategory, DailyAchievementsState } from '../game/types';

interface AchievementsScreenProps {
  onBack: () => void;
}

type AchievementTab = 'Daily' | AchievementCategory;

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({ onBack }) => {
  const [tab, setTab] = useState<AchievementTab>('Daily');
  const [save, setSave] = useState(() => saveManager.getData());
  const [dailyAch, setDailyAch] = useState<DailyAchievementsState>(() =>
    saveManager.ensureDailyAchievements()
  );
  const [countdown, setCountdown] = useState<string>(() => formatDailyResetCountdown());
  const [claimedToast, setClaimedToast] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setSave({ ...saveManager.getData() });
      setDailyAch({ ...saveManager.ensureDailyAchievements() });
    };
    const unsub = saveManager.subscribe(sync);
    const tick = window.setInterval(() => {
      setCountdown(formatDailyResetCountdown());
      const latest = saveManager.ensureDailyAchievements();
      if (latest.dateKey !== dailyAch.dateKey) {
        setDailyAch({ ...latest });
      }
    }, 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        audioManager.playNamedSfx('click');
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unsub();
      window.clearInterval(tick);
      window.removeEventListener('keydown', onKey);
    };
  }, [dailyAch.dateKey, onBack]);

  const items = tab === 'Daily' ? [] : ACHIEVEMENTS.filter((a) => a.category === tab);
  const totalUnlocked = ACHIEVEMENTS.filter((a) => save.achievements[a.id]).length;
  const dailyUnlockedCount = dailyAch.items.filter((d) => d.unlocked).length;
  const dailyClaimableCount = dailyAch.items.filter(
    (d) => d.progress >= d.target && !d.claimed
  ).length;

  const handleClaimDaily = (id: string) => {
    const res = saveManager.claimDailyAchievement(id);
    if (res.coins > 0) {
      audioManager.playNamedSfx('achievement');
      setClaimedToast(`+${res.coins} 🪙 DAILY ACHIEVEMENT CLAIMED!`);
      setTimeout(() => setClaimedToast(null), 1800);
    }
  };

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center px-2.5 sm:px-4 py-2 sm:py-3 overflow-hidden safe-area-root">
      <div className="text-center mb-1.5 shrink-0">
        <h1 className="font-ui text-base sm:text-xl font-bold text-[#66ffbf]">
          ACHIEVEMENTS
        </h1>
        <p className="font-ui text-[10px] sm:text-xs text-[#ffd94d] mt-0.5">
          Daily: {dailyUnlockedCount}/{dailyAch.items.length} &bull; Career: {totalUnlocked}/{ACHIEVEMENTS.length} &bull; Resets: {countdown}
        </p>
      </div>

      {claimedToast && (
        <div className="mb-1.5 rounded-xl border border-[#4dff99]/60 bg-[#153b2c] px-3 py-1 font-ui text-xs font-bold text-[#66ffbf] shadow-md animate-bounce">
          🏆 {claimedToast}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-1 sm:gap-2 mb-2 max-w-5xl shrink-0">
        {(['Daily', ...ACHIEVEMENT_CATEGORIES] as AchievementTab[]).map((cat) => {
          const active = cat === tab;
          const badge = cat === 'Daily' && dailyClaimableCount > 0 ? ` (${dailyClaimableCount})` : '';
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                audioManager.playNamedSfx('click');
                setTab(cat);
              }}
              className={`h-7 sm:h-8 px-2.5 sm:px-3 rounded-[12px] border-2 font-ui text-[10px] sm:text-xs font-bold text-[#0d141f] transition-transform hover:scale-[1.02] cursor-pointer ${
                active
                  ? cat === 'Daily'
                    ? 'bg-[#ffd94d] border-[#fff0b3]'
                    : 'bg-[#66ffbf] border-[#b3ffdf]'
                  : 'bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]'
              }`}
            >
              {cat === 'Daily' ? `🌟 Daily${badge}` : cat}
            </button>
          );
        })}
      </div>

      <div className="flex-1 w-full max-w-4xl overflow-y-auto space-y-2.5 sm:space-y-3 pr-1">
        {tab === 'Daily' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="font-ui text-sm sm:text-lg text-[#ffd94d]">
                Daily Achievements ({dailyAch.dateKey}) &mdash; New Every Day!
              </div>
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  saveManager.resetDailyAchievementsNow();
                }}
                className="px-3 py-1 rounded-xl border border-[#4dd9ff]/40 bg-[#131e38] hover:bg-[#1d2d52] font-ui text-[11px] text-[#99ebff] cursor-pointer"
              >
                REFRESH DAILY
              </button>
            </div>

            {dailyAch.items.map((d) => {
              const ready = d.progress >= d.target && !d.claimed;
              const pct = Math.min(100, Math.round((d.progress / Math.max(1, d.target)) * 100));
              return (
                <div
                  key={d.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-[16px] border-2 px-3.5 sm:px-4 py-3 transition-all ${
                    d.claimed
                      ? 'bg-[#4de699]/15 border-[#4dff99]/60 shadow-md'
                      : ready
                      ? 'bg-[#2a2b17]/80 border-[#ffd94d] shadow-lg'
                      : 'bg-[#1a1f33]/75 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="text-2xl sm:text-3xl w-9 sm:w-11 text-center shrink-0">
                      {d.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`font-ui text-base sm:text-lg font-bold truncate ${
                            d.unlocked ? 'text-[#66ffbf]' : 'text-[#d9e6ff]'
                          }`}
                        >
                          {d.name}
                        </div>
                        <span className="font-ui text-[11px] sm:text-xs text-[#ffd94d] shrink-0">
                          +{d.rewardCoins} 🪙 &bull; +{d.rewardScore} PTS
                        </span>
                      </div>
                      <div className="font-ui text-xs sm:text-sm text-[#bfd1ff] mt-0.5">
                        {d.desc}
                      </div>
                      <div className="mt-1.5">
                        <div className="w-full h-2.5 rounded-full bg-[#090f20] border border-white/10 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              d.unlocked ? 'bg-[#4dff99]' : 'bg-[#4dd9ff]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between font-ui text-[11px] text-[#99b3ff] mt-0.5">
                          <span>
                            {d.claimed
                              ? 'CLAIMED ✓'
                              : d.unlocked
                              ? 'COMPLETED! CLAIM REWARD'
                              : `${d.progress} / ${d.target}`}
                          </span>
                          <span>{pct}%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => handleClaimDaily(d.id)}
                    className={`w-full sm:w-36 h-10 rounded-xl border-2 font-ui text-xs font-bold shrink-0 ${
                      d.claimed
                        ? 'bg-[#1f2947] border-white/15 text-[#66ffbf] cursor-default'
                        : ready
                        ? 'bg-[#ffd94d] hover:bg-[#ffe37a] border-[#ffeb99] text-[#050d1a] animate-pulse cursor-pointer'
                        : 'bg-[#131a2e] border-white/10 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {d.claimed ? 'CLAIMED ✓' : ready ? `CLAIM +${d.rewardCoins}🪙` : 'ACTIVE'}
                  </button>
                </div>
              );
            })}
          </>
        ) : (
          <>
            <div className="font-ui text-sm sm:text-lg text-[#ffd94d] mb-1">
              {tab} &mdash; {items.filter((a) => save.achievements[a.id]).length} / {items.length}{' '}
              unlocked
            </div>

            {items.map((a) => {
              const unlocked = Boolean(save.achievements[a.id]);
              const masked = a.hidden && !unlocked;
              const progress = unlocked ? a.target : getAchievementProgress(a.id, save);
              const pct = Math.min(100, Math.round((progress / Math.max(1, a.target)) * 100));

              return (
                <div
                  key={a.id}
                  className={`flex items-center gap-3 sm:gap-4 rounded-[16px] border-2 px-3.5 sm:px-4 py-3 transition-all ${
                    unlocked
                      ? 'bg-[#4de699]/15 border-[#4dff99]/60 shadow-md'
                      : 'bg-[#1a1f33]/70 border-white/10'
                  }`}
                >
                  <div className="text-2xl sm:text-3xl w-9 sm:w-11 text-center shrink-0">
                    {unlocked ? a.icon : masked ? '🔒' : a.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`font-ui text-base sm:text-xl font-bold ${
                          unlocked ? 'text-[#66ffbf]' : 'text-[#d9e6ff]'
                        }`}
                      >
                        {masked ? '???' : a.name}
                      </div>
                      <span className="font-ui text-[11px] sm:text-xs text-[#ffd94d] shrink-0">
                        +{a.reward.coins} 🪙 &bull; +{a.reward.score} PTS
                      </span>
                    </div>
                    <div
                      className={`font-ui text-xs sm:text-sm mt-0.5 ${
                        masked ? 'text-[#808cb3]' : 'text-[#bfd1ff]'
                      }`}
                    >
                      {masked ? 'Mystery achievement. Keep playing to discover it!' : a.desc}
                    </div>

                    {!masked && (
                      <div className="mt-1.5">
                        <div className="w-full h-2.5 rounded-full bg-[#090f20] border border-white/10 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              unlocked ? 'bg-[#4dff99]' : 'bg-[#4dd9ff]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between font-ui text-[11px] text-[#99b3ff] mt-0.5">
                          <span>{unlocked ? 'UNLOCKED ✓' : `${progress} / ${a.target}`}</span>
                          <span>{pct}%</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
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
