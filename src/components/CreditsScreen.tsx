import React, { useEffect } from 'react';
import { audioManager } from '../game/audioManager';

interface CreditsScreenProps {
  onBack: () => void;
}

export const CreditsScreen: React.FC<CreditsScreenProps> = ({ onBack }) => {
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

  const handleOpenLink = (url: string) => {
    audioManager.playNamedSfx('click');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center justify-center px-3 py-3 overflow-y-auto safe-area-root">
      <div className="flex flex-col items-center text-center gap-2 max-w-md w-full bg-[#0f172e]/92 border-2 border-[#4d99ff]/40 rounded-[22px] p-3.5 sm:p-5 shadow-[0_12px_36px_rgba(0,0,0,0.7)] backdrop-blur-md my-auto max-h-[92dvh] overflow-y-auto">
        <h1 className="font-ui text-sm sm:text-lg font-extrabold text-[#66ffbf] tracking-wider">
          ABOUT &amp; CREDITS
        </h1>

        {/* Developer Logo Avatar */}
        <div className="relative my-0.5 shrink-0">
          <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#4dd9ff] shadow-[0_0_15px_rgba(77,217,255,0.4)] bg-[#050a1f] flex items-center justify-center">
            <img
              src="/assets/devloper.jpg"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/devloper.png';
              }}
              alt="Developer Logo"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Developer Info */}
        <div className="flex flex-col items-center gap-0.5">
          <p className="font-ui text-[9px] text-[#99a6cc] uppercase tracking-widest">DEVELOPED BY</p>
          <h2 className="font-ui text-xs sm:text-base font-bold text-white">
            Krishna Patil Rajput
          </h2>
          <p className="font-ui text-[11px] sm:text-xs text-[#4dd9ff] font-semibold">
            Krish Root Labs
          </p>
          <p className="font-ui text-[10px] text-[#99a6cc]">
            &copy; Krishna Ajaysing Patil
          </p>
        </div>

        <div className="w-full border-t border-[#4d99ff]/30 my-0.5" />

        {/* Social Media Links */}
        <div className="flex flex-col w-full gap-1.5">
          <p className="font-ui text-[10px] sm:text-xs font-semibold text-[#bfd1ff] uppercase tracking-wider">
            Developer Handles
          </p>

          <button
            type="button"
            onClick={() => handleOpenLink('https://www.instagram.com/krish_root_labs')}
            className="flex items-center justify-between w-full h-9 px-3 rounded-lg bg-[#172342] hover:bg-[#1f2f59] border border-[#ff4d94]/50 transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <img
                src="/assets/insta.jpg"
                alt="Instagram"
                className="w-5 h-5 rounded-md object-cover border border-[#ff4d94]"
              />
              <span className="font-ui text-xs text-white font-medium">
                Instagram
              </span>
            </div>
            <span className="font-ui text-[11px] text-[#ff7abc] font-mono group-hover:underline">
              @krish_root_labs &#8599;
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenLink('https://github.com/Krishna67890')}
            className="flex items-center justify-between w-full h-9 px-3 rounded-lg bg-[#172342] hover:bg-[#1f2f59] border border-[#66ffbf]/50 transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <img
                src="/assets/github.png"
                alt="GitHub"
                className="w-5 h-5 rounded-md object-cover bg-white p-0.5 border border-[#66ffbf]"
              />
              <span className="font-ui text-xs text-white font-medium">
                GitHub
              </span>
            </div>
            <span className="font-ui text-[11px] text-[#66ffbf] font-mono group-hover:underline">
              @Krishna67890 &#8599;
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenLink('https://youtube.com')}
            className="flex items-center justify-between w-full h-9 px-3 rounded-lg bg-[#172342] hover:bg-[#1f2f59] border border-[#ff4d4d]/50 transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <img
                src="/assets/Youtube.png"
                alt="YouTube"
                className="w-5 h-5 rounded-md object-contain border border-[#ff4d4d]"
              />
              <span className="font-ui text-xs text-white font-medium">
                YouTube
              </span>
            </div>
            <span className="font-ui text-[11px] text-[#ff6666] font-mono group-hover:underline">
              Krish Root Labs &#8599;
            </span>
          </button>
        </div>

        {/* Back Button */}
        <button
          type="button"
          onClick={() => {
            audioManager.playNamedSfx('click');
            onBack();
          }}
          className="mt-1 w-36 sm:w-40 h-8 rounded-[16px] border-2 border-[#99ebff] bg-[#4dd9ff] hover:bg-[#7ae3ff] font-ui text-xs sm:text-sm font-bold text-[#0d141f] shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer shrink-0"
        >
          BACK
        </button>
      </div>
    </div>
  );
};
