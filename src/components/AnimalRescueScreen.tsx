import React from 'react';
import { ANIMAL_COMPANIONS } from '../game/adventureData';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';

interface AnimalRescueScreenProps {
  onBack: () => void;
}

export const AnimalRescueScreen: React.FC<AnimalRescueScreenProps> = ({ onBack }) => {
  const save = saveManager.getData();
  const rescuedMap = save.rescued_animals || {};

  const totalRescued = ANIMAL_COMPANIONS.filter((a) => rescuedMap[a.id]).length;

  return (
    <div className="w-full h-full bg-[#050817] text-white flex flex-col select-none overflow-y-auto p-4 md:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => {
            audioManager.playSfx('click');
            onBack();
          }}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition-all"
        >
          ← Back
        </button>
        <div className="text-center">
          <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            Animal Rescue Sanctuary
          </h1>
          <p className="text-sm text-slate-400">Rescued Companions: {totalRescued} / {ANIMAL_COMPANIONS.length}</p>
        </div>
        <div className="w-20" />
      </div>

      {/* Sanctuary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto w-full pb-10">
        {ANIMAL_COMPANIONS.map((animal) => {
          const isRescued = Boolean(rescuedMap[animal.id]);
          return (
            <div
              key={animal.id}
              className={`relative rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                isRescued
                  ? 'bg-gradient-to-b from-slate-900/90 to-emerald-950/40 border-emerald-500/50 shadow-lg shadow-emerald-900/20'
                  : 'bg-slate-950/60 border-white/10 opacity-70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-14 h-14 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center text-3xl">
                    {isRescued ? '🐾' : '🔒'}
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      isRescued
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isRescued ? 'Rescued!' : `Level ${animal.rescueLevel}`}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mb-1">{animal.name}</h3>
                <p className="text-xs text-emerald-400 font-medium mb-3">{animal.species} • Chapter {animal.chapterId}</p>
                <p className="text-sm text-slate-300 mb-2">{animal.bio}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10">
                {isRescued ? (
                  <p className="text-xs text-emerald-300 italic">"{animal.dialogue}"</p>
                ) : (
                  <p className="text-xs text-slate-500">Complete Level {animal.rescueLevel} in Adventure Mode to rescue.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
