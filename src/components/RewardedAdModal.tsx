import React, { useEffect, useRef, useState } from 'react';
import { adManager, AdRewardKind } from '../game/adManager';
import { audioManager } from '../game/audioManager';
import { CoinIcon, HeartIcon, WrenchBadgeIcon } from './GameIcons';

interface RewardedAdModalProps {
  open: boolean;
  rewardKind: AdRewardKind;
  onRewardEarned: () => void;
  onClose: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  open,
  rewardKind,
  onRewardEarned,
  onClose,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [unavailable, setUnavailable] = useState<boolean>(false);

  const onRewardRef = useRef(onRewardEarned);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onRewardRef.current = onRewardEarned;
    onCloseRef.current = onClose;
  }, [onRewardEarned, onClose]);

  useEffect(() => {
    if (!open) {
      setLoading(true);
      setUnavailable(false);
      return;
    }

    setLoading(true);
    setUnavailable(false);
    adManager.markRewardedShown();

    let cancelled = false;

    void adManager.tryShowRewardedAd().then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (result === 'rewarded') {
        audioManager.playNamedSfx('powerup');
        onRewardRef.current();
      } else if (result === 'dismissed') {
        onCloseRef.current();
      } else {
        setUnavailable(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const rewardLabel =
    rewardKind === 'extra_heart' ? '+1 EXTRA HEART & REVIVE' : '+15 BONUS COINS';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 bg-[#02050d]/94 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 safe-area-root cursor-default"
    >
      <div className="w-[440px] max-w-[95vw] rounded-[22px] border-2 border-[#ffd94d]/50 bg-[#0d162c] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#070c1a] border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#ffd94d] text-[#050d1a] font-ui text-[10px] font-bold shrink-0">
              AD
            </span>
            <span className="font-ui text-xs font-bold text-white truncate">
              Google AdMob Network
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              onCloseRef.current();
            }}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 font-ui text-xs text-white cursor-pointer flex items-center justify-center"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 text-center flex flex-col items-center justify-center gap-4 bg-[#060c1a]">
          {loading ? (
            <>
              <div className="w-12 h-12 rounded-full border-3 border-[#ffd94d] border-t-transparent animate-spin" />
              <div className="font-ui text-sm font-bold text-white">
                Connecting to Google AdMob...
              </div>
              <div className="font-ui text-xs text-[#99b3ff] inline-flex items-center justify-center gap-1.5">
                {rewardKind === 'extra_heart' ? (
                  <HeartIcon className="w-3.5 h-3.5" />
                ) : (
                  <CoinIcon className="w-3.5 h-3.5" />
                )}
                <span>Fetching real video ad for {rewardLabel}</span>
              </div>
            </>
          ) : unavailable ? (
            <>
              <div className="w-14 h-14 rounded-full border-2 border-[#ffd94d]/60 bg-[#241a08] flex items-center justify-center">
                <WrenchBadgeIcon className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="font-ui text-base font-bold text-[#ffd94d]">
                  Ads are in Maintenance
                </div>
                <div className="font-ui text-xs text-[#cbd5e1] max-w-xs mx-auto leading-relaxed">
                  Real AdMob ads are currently in maintenance or unavailable. Please try again later!
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  onCloseRef.current();
                }}
                className="mt-2 w-full h-11 rounded-xl border border-[#ffd94d]/50 bg-gradient-to-r from-[#ffd94d] to-[#f59e0b] font-ui text-xs font-bold text-[#050d1a] hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer shadow-md"
              >
                GOT IT (CLOSE)
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
