import React, { useState } from 'react';
import { ADVENTURE_CHAPTERS, type ChapterDef } from '../game/adventureData';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';

interface AdventureMapScreenProps {
  onSelectLevel: (levelId: number) => void;
  onOpenAnimalRescue: () => void;
  onBack: () => void;
}

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  onSelectLevel,
  onOpenAnimalRescue,
  onBack,
}) => {
  const save = saveManager.getData();
  const highestUnlocked = save.unlocked_level || 1;
  const [activeChapterId, setActiveChapterId] = useState<number>(() => {
    const ch = ADVENTURE_CHAPTERS.find((c) => highestUnlocked >= c.levelStart && highestUnlocked <= c.levelEnd);
    return ch ? ch.id : 1;
  });
  const [selectedMissionId, setSelectedMissionId] = useState<number | null>(null);

  const activeChapter = ADVENTURE_CHAPTERS.find((c) => c.id === activeChapterId) || ADVENTURE_CHAPTERS[0];

  const totalStars = Object.values(save.level_progress || {}).reduce((acc, p) => acc + (p?.stars || 0), 0);

  return (
    <div className="w-full h-full bg-[#050817] text-white flex flex-col select-none overflow-y-auto p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6 border-b border-white/10 pb-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              audioManager.playSfx('click');
              onBack();
            }}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition-all"
          >
            ← Menu
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              Adventure World Map
            </h1>
            <p className="text-xs text-slate-400">Restore the 5 Forest Crystals across 50 Epic Levels</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-emerald-500/20 border border-emerald-500/40 rounded-xl flex items-center gap-2">
            <span className="text-yellow-400 text-lg">⭐</span>
            <span className="font-bold text-white">{totalStars} Stars</span>
          </div>
          <button
            onClick={() => {
              audioManager.playSfx('click');
              onOpenAnimalRescue();
            }}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-purple-900/40 transition-all"
          >
            🐾 Sanctuary
          </button>
        </div>
      </div>

      {/* Chapters Selector */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        {ADVENTURE_CHAPTERS.map((ch) => {
          const isUnlocked = totalStars >= ch.requiredStars || ch.id === 1;
          const isActive = ch.id === activeChapterId;
          return (
            <button
              key={ch.id}
              onClick={() => {
                if (!isUnlocked) {
                  audioManager.playSfx('click');
                  return;
                }
                audioManager.playSfx('click');
                setActiveChapterId(ch.id);
              }}
              className={`relative p-4 rounded-2xl border text-left transition-all ${
                isActive
                  ? 'bg-gradient-to-br from-emerald-900/60 to-slate-900 border-emerald-400 shadow-lg shadow-emerald-900/30 ring-2 ring-emerald-400/50'
                  : isUnlocked
                  ? 'bg-slate-900/80 border-white/10 hover:border-white/30'
                  : 'bg-slate-950/60 border-white/5 opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{ch.badge}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-black/40 text-slate-300">
                  Ch. {ch.id}
                </span>
              </div>
              <h3 className="font-bold text-sm md:text-base text-white mb-1 truncate">{ch.name}</h3>
              <p className="text-xs text-slate-400 mb-2 truncate">{ch.subtitle}</p>
              {!isUnlocked && (
                <div className="flex items-center gap-1 text-xs text-yellow-400 font-semibold">
                  <span>🔒 {ch.requiredStars} Stars Req.</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Chapter Details & Levels */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 md:p-8 flex-1 flex flex-col">
        <div className="mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-3xl">{activeChapter.badge}</span>
              <h2 className="text-2xl font-black text-white">Chapter {activeChapter.id}: {activeChapter.name}</h2>
            </div>
            <p className="text-sm text-slate-300 max-w-2xl">{activeChapter.description}</p>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 text-right">
            <span className="text-xs text-emerald-400 font-semibold block">Chapter Crystal</span>
            <span className="text-sm font-bold text-white">💎 {activeChapter.crystalName}</span>
          </div>
        </div>

        {/* Levels Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {Array.from({ length: 10 }, (_, i) => {
            const levelId = activeChapter.levelStart + i;
            const isUnlocked = levelId <= highestUnlocked;
            const progress = save.level_progress?.[levelId];
            const stars = progress?.stars || 0;
            const isBoss = levelId % 10 === 0;

            return (
              <button
                key={levelId}
                onClick={() => {
                  if (!isUnlocked) {
                    audioManager.playSfx('click');
                    return;
                  }
                  audioManager.playSfx('click');
                  setSelectedMissionId(levelId);
                }}
                className={`relative p-5 rounded-2xl border flex flex-col items-center justify-center transition-all transform hover:scale-105 active:scale-95 ${
                  isUnlocked
                    ? isBoss
                      ? 'bg-gradient-to-br from-purple-900/80 to-slate-900 border-purple-500 shadow-lg shadow-purple-900/40 ring-2 ring-purple-400/40'
                      : 'bg-gradient-to-br from-slate-900 to-slate-950 border-emerald-500/40 hover:border-emerald-400 shadow-md shadow-emerald-950/50'
                    : 'bg-slate-950/80 border-white/5 opacity-40 cursor-not-allowed'
                }`}
              >
                {isBoss && (
                  <span className="absolute -top-3 px-2 py-0.5 bg-purple-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full border border-purple-400">
                    Boss Level
                  </span>
                )}
                <span className="text-xl md:text-2xl font-black text-white mb-1">
                  {levelId}
                </span>
                <span className="text-xs text-slate-400 mb-2 font-medium">
                  {isBoss ? 'Final Boss' : `Mission ${levelId}`}
                </span>

                <div className="flex items-center gap-1">
                  {Array.from({ length: 3 }, (_, sIdx) => (
                    <span
                      key={sIdx}
                      className={`text-sm ${
                        sIdx < stars ? 'text-yellow-400' : 'text-slate-700'
                      }`}
                    >
                      ★
                    </span>
                  ))}
                </div>

                {!isUnlocked && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] rounded-2xl flex items-center justify-center">
                    <span className="text-2xl">🔒</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* LAUNCH MISSION BRIEFING MODAL */}
      {selectedMissionId !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-emerald-500/60 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl animate-fadeIn">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1 block">Chapter {activeChapter.id}: {activeChapter.name}</span>
            <h2 className="text-2xl font-black text-white mb-2">Mission {selectedMissionId} Briefing</h2>
            <p className="text-slate-300 text-sm mb-6 bg-black/40 p-4 rounded-2xl border border-white/10">
              Navigate the 2D side-scrolling terrain, defeat enemy waves approaching from the left, collect treasures, and reach the exit goal!
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setSelectedMissionId(null)}
                className="flex-1 py-3.5 bg-white/10 hover:bg-white/20 rounded-2xl font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  audioManager.playSfx('click');
                  const mId = selectedMissionId;
                  setSelectedMissionId(null);
                  onSelectLevel(mId);
                }}
                className="flex-1 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-600/30 transition-all"
              >
                🚀 LAUNCH MISSION
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
