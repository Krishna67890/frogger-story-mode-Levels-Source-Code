import React, { useEffect, useState } from 'react';
import {
  ADVENTURE_CHAPTERS,
  TOTAL_STORY_MISSIONS,
  getChapterForMission,
  getChapterMissions,
  type StoryMissionDef,
} from '../game/adventureData';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';
import {
  AmbushArrowIcon,
  BiomeIcon,
  BlasterShotIcon,
  BossEmblemIcon,
  CheckSealIcon,
  ChronicleBookIcon,
  EnergyBoltIcon,
  GemCrystalIcon,
  LockPadIcon,
  MagicTrailIcon,
  MoveArrowIcon,
  PawCrestIcon,
  PortalLaunchIcon,
  StarCrestIcon,
} from './GameIcons';
import { StoryModal } from './StoryModal';

interface AdventureMapScreenProps {
  onSelectMission: (missionId: number) => void;
  onOpenAnimalRescue: () => void;
  onBack: () => void;
}

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  onSelectMission,
  onOpenAnimalRescue,
  onBack,
}) => {
  const [save, setSave] = useState(() => saveManager.getData());

  useEffect(() => {
    setSave({ ...saveManager.getData() });
    audioManager.startMusicFadeIn('menu');
    return saveManager.subscribe(() => setSave({ ...saveManager.getData() }));
  }, []);

  const storyUnlocked = save.story_unlocked_mission || 1;
  const storyProgress = save.story_progress || {};

  const [activeChapterId, setActiveChapterId] = useState<number>(() => {
    const ch = getChapterForMission(storyUnlocked);
    return ch.id;
  });

  const [selectedMission, setSelectedMission] = useState<StoryMissionDef | null>(null);
  const [showIntroStory, setShowIntroStory] = useState<boolean>(
    () => !save.story_intro_viewed
  );

  const activeChapter =
    ADVENTURE_CHAPTERS.find((c) => c.id === activeChapterId) || ADVENTURE_CHAPTERS[0];
  const chapterMissions = getChapterMissions(activeChapter.id);

  const totalStoryStars = Object.values(storyProgress).reduce(
    (acc, p) => acc + (p?.stars || 0),
    0
  );
  const completedMissionsCount = Object.values(storyProgress).filter(
    (p) => p?.completed
  ).length;

  return (
    <div className="w-full h-full bg-[#050817] text-white flex flex-col select-none overflow-y-auto p-3 sm:p-5 md:p-7 safe-area-root cursor-default">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              onBack();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <MoveArrowIcon direction="left" className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
          <div>
            <h1 className="text-lg sm:text-2xl md:text-3xl font-black bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent leading-tight">
              Story Mode: 5 Chapters
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400">
              {completedMissionsCount} / {TOTAL_STORY_MISSIONS} Missions Cleared · Defeat each Chapter Boss to advance
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="px-3 py-1.5 bg-emerald-500/15 border border-emerald-500/40 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm">
            <StarCrestIcon className="w-4 h-4" filled />
            <span className="font-bold text-white tabular-nums">
              {totalStoryStars}/{TOTAL_STORY_MISSIONS * 3}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              setShowIntroStory(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <ChronicleBookIcon className="w-4 h-4" />
            <span>Lore</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              onOpenAnimalRescue();
            }}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 border border-purple-300/30 rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-black/40 transition-colors cursor-pointer"
          >
            <PawCrestIcon className="w-4 h-4" />
            <span>Sanctuary</span>
          </button>
        </div>
      </div>

      {/* Chapter Selection (5 Chapters) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 mb-5">
        {ADVENTURE_CHAPTERS.map((ch) => {
          const isUnlocked = saveManager.isStoryChapterUnlocked(ch.id);
          const isActive = ch.id === activeChapterId;
          const bossCleared = Boolean(storyProgress[ch.bossMissionId]?.completed);

          return (
            <button
              type="button"
              key={ch.id}
              onClick={() => {
                audioManager.playNamedSfx('click');
                setActiveChapterId(ch.id);
              }}
              className={`relative p-3 sm:p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-br from-emerald-950/75 to-slate-900 border-emerald-400 shadow-lg shadow-black/40'
                  : isUnlocked
                  ? 'bg-slate-900/85 border-white/15 hover:border-white/35'
                  : 'bg-slate-950/75 border-white/5 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-xl bg-black/45 border border-white/10 flex items-center justify-center">
                  <BiomeIcon biome={ch.biome} className="w-5 h-5" />
                </div>
                <span className="text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-md bg-black/45 border border-white/10 text-slate-300 tabular-nums">
                  M{ch.missionStart}–{ch.missionEnd}
                </span>
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-white mb-0.5 truncate">
                {ch.id}. {ch.name}
              </h3>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-slate-400 truncate">
                {bossCleared ? (
                  <>
                    <CheckSealIcon className="w-3.5 h-3.5" />
                    <span className="text-emerald-300 font-semibold truncate">Crystal Restored</span>
                  </>
                ) : isUnlocked ? (
                  <span className="truncate">Boss: {ch.bossName}</span>
                ) : (
                  <>
                    <LockPadIcon className="w-3.5 h-3.5" />
                    <span className="truncate">Beat Mission {(ch.id - 1) * 5}</span>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Chapter Details & 5 Missions */}
      <div className="bg-slate-900/70 border border-white/10 rounded-3xl p-4 sm:p-6 md:p-7 flex-1 flex flex-col">
        <div className="mb-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-9 h-9 rounded-xl bg-black/45 border border-white/15 flex items-center justify-center shrink-0">
                <BiomeIcon biome={activeChapter.biome} className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-2xl font-black text-white">
                Chapter {activeChapter.id}: {activeChapter.name}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {activeChapter.description}
            </p>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl px-3.5 py-2.5 text-left md:text-right shrink-0">
            <span className="text-[10px] sm:text-xs text-emerald-400 font-semibold block mb-0.5">
              Chapter Crystal Reward
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white">
              <GemCrystalIcon className="w-4 h-4" />
              <span>{activeChapter.crystalName}</span>
            </span>
          </div>
        </div>

        {/* 5 Missions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5 sm:gap-4 my-auto">
          {chapterMissions.map((mission) => {
            const isUnlocked = mission.id <= storyUnlocked;
            const progress = storyProgress[mission.id];
            const stars = progress?.stars || 0;
            const isCompleted = Boolean(progress?.completed);

            return (
              <button
                type="button"
                key={mission.id}
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  if (!isUnlocked) return;
                  setSelectedMission(mission);
                }}
                className={`relative p-4 sm:p-5 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-transform ${
                  isUnlocked
                    ? mission.isBoss
                      ? 'bg-gradient-to-br from-rose-950/90 via-slate-900 to-slate-950 border-rose-400/75 shadow-lg shadow-black/40 hover:scale-[1.02] active:scale-[0.98] cursor-pointer'
                      : 'bg-gradient-to-br from-slate-900 to-slate-950 border-emerald-500/45 hover:border-emerald-300 shadow-md shadow-black/40 hover:scale-[1.02] active:scale-[0.98] cursor-pointer'
                    : 'bg-slate-950/80 border-white/5 opacity-50 cursor-not-allowed'
                }`}
              >
                {mission.isBoss && (
                  <span className="mb-2 inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider rounded-md border border-rose-300/70">
                    <BossEmblemIcon className="w-3 h-3" />
                    <span>{mission.isFinalBoss ? 'Final Boss' : 'Chapter Boss'}</span>
                  </span>
                )}
                {!mission.isBoss && mission.rescuedAnimalId && (
                  <span className="mb-2 inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/15 text-amber-300 text-[10px] font-bold rounded-md border border-amber-400/40">
                    <PawCrestIcon className="w-3 h-3" />
                    <span>Rescue</span>
                  </span>
                )}

                <span className="text-xl sm:text-2xl font-black text-white leading-none mb-1 tabular-nums">
                  Mission {mission.id}
                </span>
                <span className="text-xs text-slate-300 mb-2.5 font-semibold line-clamp-1">
                  {mission.name}
                </span>

                <div className="flex items-center gap-1.5 mb-1.5">
                  {Array.from({ length: 3 }, (_, sIdx) => (
                    <StarCrestIcon
                      key={sIdx}
                      className="w-4 h-4 sm:w-4.5 sm:h-4.5"
                      filled={sIdx < stars}
                    />
                  ))}
                </div>

                {isCompleted && (
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                    Cleared
                  </span>
                )}

                {!isUnlocked && (
                  <div className="absolute inset-0 bg-black/65 backdrop-blur-[1.5px] rounded-2xl flex flex-col items-center justify-center gap-1.5">
                    <LockPadIcon className="w-6 h-6" />
                    <span className="text-[10px] font-bold text-slate-300">
                      Clear Mission {mission.id - 1}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* LAUNCH MISSION BRIEFING MODAL */}
      {selectedMission && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 safe-area-root cursor-default">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-emerald-400/60 rounded-3xl p-5 sm:p-7 max-w-md w-full max-h-[92dvh] overflow-y-auto text-center shadow-2xl shadow-black/80 cursor-default">
            <div className="flex items-center justify-center gap-2 mb-1.5">
              <BiomeIcon biome={activeChapter.biome} className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                Chapter {activeChapter.id}: {activeChapter.name} · Mission {selectedMission.id}/25
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white mb-2.5 tracking-tight">
              {selectedMission.name}
            </h2>

            {selectedMission.isBoss && (
              <div className="inline-flex items-center justify-center gap-1.5 mb-3 px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-400/55 text-rose-200 text-xs font-bold">
                <BossEmblemIcon className="w-4 h-4" />
                <span>
                  Boss Target: {selectedMission.bossName} ({selectedMission.bossHp} HP)
                </span>
              </div>
            )}

            <p className="text-slate-200 text-xs sm:text-sm mb-4 bg-black/45 p-4 rounded-2xl border border-white/10 leading-relaxed text-left">
              {selectedMission.briefing}
            </p>

            <div className="grid grid-cols-3 gap-2.5 mb-5 text-[11px] font-bold text-slate-200">
              <div className="bg-slate-800/75 rounded-xl py-2.5 px-2 border border-white/12 flex flex-col items-center gap-1.5">
                <AmbushArrowIcon className="w-5 h-5" />
                <span className="leading-tight">Left Ambushers</span>
              </div>
              <div className="bg-slate-800/75 rounded-xl py-2.5 px-2 border border-white/12 flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-1.5">
                  <BlasterShotIcon className="w-4 h-4" />
                  <EnergyBoltIcon className="w-4 h-4" />
                </div>
                <span className="leading-tight">Shoot &amp; Special</span>
              </div>
              <div className="bg-slate-800/75 rounded-xl py-2.5 px-2 border border-white/12 flex flex-col items-center gap-1.5">
                <MagicTrailIcon className="w-5 h-5" />
                <span className="leading-tight tabular-nums">
                  {Math.round(selectedMission.worldWidth / 100)}m Trail
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  setSelectedMission(null);
                }}
                className="flex-1 h-12 bg-white/10 hover:bg-white/18 border border-white/15 rounded-2xl font-bold text-sm text-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  const mId = selectedMission.id;
                  setSelectedMission(null);
                  onSelectMission(mId);
                }}
                className="flex-[1.35] h-12 px-4 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 border border-emerald-200/80 rounded-2xl font-black text-sm text-slate-950 shadow-lg shadow-black/45 inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <PortalLaunchIcon className="w-5 h-5" />
                <span className="tracking-wide">LAUNCH MISSION</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showIntroStory && (
        <StoryModal
          title={`Chapter ${activeChapter.id} Story`}
          speaker={activeChapter.name}
          biome={activeChapter.biome}
          message={`${activeChapter.description} Watch your left flank—enemy squads pursue from behind as you battle toward the ${activeChapter.crystalName}!`}
          onClose={() => {
            audioManager.playNamedSfx('click');
            if (!save.story_intro_viewed) {
              saveManager.update({ story_intro_viewed: true });
            }
            setShowIntroStory(false);
          }}
        />
      )}
    </div>
  );
};
