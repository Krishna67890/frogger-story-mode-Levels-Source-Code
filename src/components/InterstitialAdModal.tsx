import React, { useEffect, useRef, useState } from 'react';
import { adManager } from '../game/adManager';
import { audioManager } from '../game/audioManager';

interface InterstitialAdModalProps {
  open: boolean;
  onComplete: () => void;
}

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  open,
  onComplete,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [unavailable, setUnavailable] = useState<boolean>(false);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!open) {
      setLoading(true);
      setUnavailable(false);
      return;
    }

    setLoading(true);
    setUnavailable(false);
    adManager.markInterstitialShown();

    let cancelled = false;

    void adManager.tryShowInterstitialAd().then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (res === 'shown') {
        onCompleteRef.current();
      } else {
        setUnavailable(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleContinue = () => {
    audioManager.playNamedSfx('click');
    onCompleteRef.current();
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 bg-[#02050d]/94 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-[440px] max-w-[95vw] rounded-[22px] border-2 border-[#38f2ff]/50 bg-[#0c152b] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#060b18] border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#38f2ff] text-[#050d1a] font-ui text-[10px] font-bold shrink-0">
              AD
            </span>
            <span className="font-ui text-xs font-bold text-white truncate">
              Google AdMob Interstitial
            </span>
          </div>
          <button
            type="button"
            onClick={handleContinue}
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
              <div className="w-12 h-12 rounded-full border-3 border-[#38f2ff] border-t-transparent animate-spin" />
              <div className="font-ui text-sm font-bold text-white">
                Connecting to Google AdMob...
              </div>
              <div className="font-ui text-xs text-[#99b3ff]">
                Fetching real interstitial break
              </div>
            </>
          ) : unavailable ? (
            <>
              <div className="w-14 h-14 rounded-full border-2 border-[#38f2ff]/60 bg-[#0a2036] flex items-center justify-center text-3xl">
                🛠️
              </div>
              <div className="space-y-1">
                <div className="font-ui text-base font-bold text-[#38f2ff]">
                  Ads are in Maintenance
                </div>
                <div className="font-ui text-xs text-[#cbd5e1] max-w-xs mx-auto leading-relaxed">
                  AdMob interstitial ads are currently unavailable. You can continue playing!
                </div>
              </div>
              <button
                type="button"
                onClick={handleContinue}
                className="mt-2 w-full h-11 rounded-xl border border-[#a5f3fc] bg-gradient-to-r from-[#38f2ff] to-[#4dff99] font-ui text-xs font-bold text-[#050d1a] hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer shadow-md"
              >
                CONTINUE GAME →
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
