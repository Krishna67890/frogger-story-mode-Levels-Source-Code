import React from 'react';
import { ANIMAL_COMPANIONS } from '../game/adventureData';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';
import { LockPadIcon, MoveArrowIcon, PawCrestIcon } from './GameIcons';

interface AnimalRescueScreenProps {
  onBack: () => void;
}

export const AnimalRescueScreen: React.FC<AnimalRescueScreenProps> = ({ onBack }) => {
  const save = saveManager.getData();
  const rescuedMap = save.rescued_animals || {};

  const totalRescued = ANIMAL_COMPANIONS.filter((a) => rescuedMap[a.id]).length;

  return (
    <div className="w-full h-full bg-[#050817] text-white flex flex-col select-none overflow-y-auto p-4 md:p-8 safe-area-root cursor-default">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 gap-2">
        <button
          type="button"
          onClick={() => {
            audioManager.playNamedSfx('click');
            onBack();
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer shrink-0"
        >
          <MoveArrowIcon direction="left" className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div className="text-center">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            Animal Rescue Sanctuary
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 tabular-nums">
            Rescued Companions: {totalRescued} / {ANIMAL_COMPANIONS.length}
          </p>
        </div>
        <div className="w-16 sm:w-20 shrink-0" />
      </div>

      {/* Sanctuary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-5xl mx-auto w-full pb-10">
        {ANIMAL_COMPANIONS.map((animal) => {
          const isRescued = Boolean(rescuedMap[animal.id]);
          return (
            <div
              key={animal.id}
              className={`relative rounded-2xl border-2 p-5 flex flex-col justify-between transition-colors ${
                isRescued
                  ? 'bg-gradient-to-b from-slate-900/95 to-emerald-950/45 border-emerald-500/50 shadow-lg shadow-black/40'
                  : 'bg-slate-950/70 border-white/10 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-13 h-13 rounded-2xl bg-black/45 border border-white/15 flex items-center justify-center">
                    {isRescued ? (
                      <PawCrestIcon className="w-7 h-7" />
                    ) : (
                      <LockPadIcon className="w-6 h-6" />
                    )}
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-lg ${
                      isRescued
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400 border border-white/10'
                    }`}
                  >
                    {isRescued ? 'Rescued!' : `Mission ${animal.rescueLevel}`}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mb-1">{animal.name}</h3>
                <p className="text-xs text-emerald-400 font-semibold mb-3">
                  {animal.species} · Chapter {animal.chapterId}
                </p>
                <p className="text-sm text-slate-300 mb-2 leading-relaxed">{animal.bio}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10">
                {isRescued ? (
                  <p className="text-xs text-emerald-300 italic">"{animal.dialogue}"</p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Complete Mission {animal.rescueLevel} in Story Mode to rescue.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
