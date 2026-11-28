import React, { useEffect, useState } from 'react';
import { adManager, ADSENSE_CLIENT_ID } from '../game/adManager';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';
import { RewardedAdModal } from './RewardedAdModal';

export const AdBannerStrip: React.FC = () => {
  const [adOpen, setAdOpen] = useState(false);

  useEffect(() => {
    adManager.showNativeBanner();
    if (typeof window !== 'undefined' && Array.isArray((window as any).adsbygoogle)) {
      try {
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      } catch {
        // Ignore if already pushed or blocked
      }
    }
  }, []);

  return (
    <>
      <div className="w-full max-w-5xl rounded-xl border border-[#4dd9ff]/30 bg-[#081329]/90 px-3 py-1.5 flex flex-row items-center justify-between gap-3 shadow-md shrink-0 overflow-hidden">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <span className="px-1.5 py-0.5 rounded bg-[#ffd94d] text-[#050d1a] font-ui text-[9px] font-bold shrink-0">
            AD
          </span>
          <div className="min-w-0 flex-1 h-9 flex items-center overflow-hidden">
            <ins
              className="adsbygoogle"
              style={{ display: 'inline-block', width: '100%', height: '36px' }}
              data-ad-client={ADSENSE_CLIENT_ID}
              data-ad-slot="8087637212"
              data-ad-format="horizontal"
              data-full-width-responsive="true"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            audioManager.playNamedSfx('click');
            setAdOpen(true);
          }}
          className="px-3 py-1.5 rounded-lg border border-[#a7f3d0] bg-gradient-to-r from-[#4dff99] to-[#38f2ff] font-ui text-xs font-bold text-[#050d1a] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0 whitespace-nowrap shadow-sm"
        >
          CLAIM +15🪙 REWARD AD
        </button>
      </div>

      <RewardedAdModal
        open={adOpen}
        rewardKind="bonus_coins"
        onRewardEarned={() => {
          saveManager.recordAdWatched(15);
          setAdOpen(false);
        }}
        onClose={() => setAdOpen(false)}
      />
    </>
  );
};
