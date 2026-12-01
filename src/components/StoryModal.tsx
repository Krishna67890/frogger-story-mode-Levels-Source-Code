import React from 'react';
import type { StoryBiomeId } from '../game/adventureData';
import { BiomeIcon, MoveArrowIcon } from './GameIcons';

interface StoryModalProps {
  title: string;
  speaker: string;
  biome: StoryBiomeId;
  message: string;
  onClose: () => void;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  title,
  speaker,
  biome,
  message,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 safe-area-root cursor-default">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border-2 border-emerald-500/50 rounded-2xl p-6 text-white shadow-2xl shadow-black/70">
        <div className="flex items-center gap-4 mb-4 border-b border-white/10 pb-3.5">
          <div className="w-13 h-13 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400/70 flex items-center justify-center shadow-inner shrink-0">
            <BiomeIcon biome={biome} className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] uppercase tracking-widest text-emerald-400 font-bold block">
              {title}
            </span>
            <h3 className="text-xl font-black text-white truncate">{speaker}</h3>
          </div>
        </div>

        <div className="bg-black/45 rounded-xl p-4 border border-white/10 mb-6 min-h-[88px] flex items-center">
          <p className="text-slate-200 text-sm sm:text-base leading-relaxed">{message}</p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm rounded-xl border border-emerald-200/70 shadow-md shadow-black/40 transition-transform active:scale-95 cursor-pointer"
          >
            <span>Continue Adventure</span>
            <MoveArrowIcon direction="right" className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
