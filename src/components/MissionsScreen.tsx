import React, { useEffect, useState } from 'react';
import { audioManager } from '../game/audioManager';
import { formatDailyResetCountdown } from '../game/dailyMissions';
import { saveManager } from '../game/saveManager';
import type { DailyMissionsState } from '../game/types';

interface MissionsScreenProps {
  onBack: () => void;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({ onBack }) => {
  const [save, setSave] = useState(() => saveManager.getData());
  const [daily, setDaily] = useState<DailyMissionsState>(() =>
    saveManager.ensureDailyMissions()
  );
  const [countdown, setCountdown] = useState<string>(() => formatDailyResetCountdown());
  const [claimedToast, setClaimedToast] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setSave({ ...saveManager.getData() });
      setDaily({ ...saveManager.ensureDailyMissions() });
    };
    const unsub = saveManager.subscribe(sync);
    const tick = window.setInterval(() => {
      setCountdown(formatDailyResetCountdown());
      const latest = saveManager.ensureDailyMissions();
      if (latest.dateKey !== daily.dateKey) {
        setDaily({ ...latest });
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
  }, [daily.dateKey, onBack]);

  const completedCount = daily.missions.filter((m) => m.progress >= m.target).length;

  const handleClaim = (missionId: string) => {
    const coins = saveManager.claimDailyMission(missionId);
    if (coins > 0) {
      audioManager.playNamedSfx('mission_complete');
      setClaimedToast(`+${coins} COINS CLAIMED!`);
      setTimeout(() => setClaimedToast(null), 1800);
    }
  };

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center px-2.5 sm:px-4 py-2 sm:py-3 overflow-hidden safe-area-root">
      <div className="w-full max-w-4xl flex items-center justify-between gap-2 mb-2 shrink-0">
        <div>
          <h1 className="font-ui text-base sm:text-xl font-bold text-[#66ffbf]">
            DAILY MISSIONS
          </h1>
          <p className="font-ui text-[10px] sm:text-xs text-[#99b3ff]">
            {completedCount}/{daily.missions.length} Done &bull; Resets in{' '}
            <span className="text-[#ffd94d]">{countdown}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="rounded-full border border-[#ffd94d]/50 bg-[#1a2238] px-2.5 py-0.5 font-ui text-xs text-[#ffd94d] font-bold">
            🪙 {save.coins}
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              saveManager.resetDailyMissionsNow();
            }}
            className="px-3 py-1.5 rounded-xl border border-[#4dd9ff]/40 bg-[#131e38] hover:bg-[#1d2d52] font-ui text-[11px] sm:text-xs text-[#99ebff] cursor-pointer"
          >
            NEW SET
          </button>
        </div>
      </div>

      {claimedToast && (
        <div className="mb-2 rounded-xl border border-[#4dff99]/60 bg-[#153b2c] px-4 py-1.5 font-ui text-xs sm:text-sm font-bold text-[#66ffbf] shadow-lg animate-bounce">
          🎉 {claimedToast}
        </div>
      )}

      <div className="flex-1 w-full max-w-4xl overflow-y-auto space-y-2.5 sm:space-y-3 pr-1">
        {daily.missions.map((m) => {
          const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
          const ready = m.progress >= m.target && !m.claimed;

          return (
            <div
              key={m.id}
              className={`rounded-2xl border-2 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                m.claimed
                  ? 'bg-[#102922]/60 border-[#4dff99]/35 opacity-80'
                  : ready
                  ? 'bg-[#1a332a]/90 border-[#ffd94d] shadow-lg'
                  : 'bg-[#131e38]/85 border-[#4dd9ff]/30'
              }`}
            >
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-ui text-base sm:text-lg text-white font-bold">
                    {m.claimed ? '✅ ' : ready ? '🎁 ' : '📜 '}
                    {m.title}
                  </h3>
                  <span className="font-ui text-xs sm:text-sm text-[#ffd94d] font-bold shrink-0">
                    +{m.rewardCoins} 🪙
                  </span>
                </div>
                <p className="font-ui text-xs sm:text-sm text-[#bfd1ff]">{m.desc}</p>

                <div className="w-full h-2.5 sm:h-3 rounded-full bg-[#090f20] border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      m.claimed || ready ? 'bg-[#4dff99]' : 'bg-[#4dd9ff]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between font-ui text-[11px] sm:text-xs text-[#99b3ff]">
                  <span>
                    Progress: {m.progress} / {m.target}
                  </span>
                  <span>{pct}%</span>
                </div>
              </div>

              <button
                type="button"
                disabled={!ready}
                onClick={() => handleClaim(m.id)}
                className={`w-full sm:w-40 h-10 sm:h-11 rounded-2xl border-2 font-ui text-xs sm:text-sm font-bold transition-transform ${
                  m.claimed
                    ? 'bg-[#1f2947] border-white/15 text-[#66ffbf] cursor-default'
                    : ready
                    ? 'bg-[#ffd94d] hover:bg-[#ffe37a] border-[#ffeb99] text-[#050d1a] hover:scale-105 cursor-pointer animate-pulse'
                    : 'bg-[#1a2238] border-white/15 text-white/40 cursor-not-allowed'
                }`}
              >
                {m.claimed ? 'CLAIMED ✓' : ready ? 'CLAIM REWARD' : 'IN PROGRESS'}
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          audioManager.playNamedSfx('click');
          onBack();
        }}
        className="mt-2 shrink-0 w-36 sm:w-44 h-8 sm:h-9 rounded-[16px] border-2 border-[#99ebff] bg-[#4dd9ff] hover:bg-[#7ae3ff] font-ui text-xs sm:text-sm font-bold text-[#0d141f] shadow-md transition-transform hover:scale-105 cursor-pointer"
      >
        BACK
      </button>
    </div>
  );
};
