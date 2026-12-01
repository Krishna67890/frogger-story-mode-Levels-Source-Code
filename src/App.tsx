import React, { useEffect, useState } from 'react';
import { AboutScreen } from './components/AboutScreen';
import { AchievementsScreen } from './components/AchievementsScreen';
import { AdventureMapScreen } from './components/AdventureMapScreen';
import { AnimalRescueScreen } from './components/AnimalRescueScreen';
import { CreditsScreen } from './components/CreditsScreen';
import { GameScreen } from './components/GameScreen';
import { HowToPlayScreen } from './components/HowToPlayScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { MissionsScreen } from './components/MissionsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ShopScreen } from './components/ShopScreen';
import { SplashScreen } from './components/SplashScreen';
import { StoryGameScreen } from './components/StoryGameScreen';
import { TitleScreen } from './components/TitleScreen';
import { adManager } from './game/adManager';
import { audioManager } from './game/audioManager';
import { saveManager } from './game/saveManager';
import type { ScreenName } from './game/types';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenName>('splash');
  const [returnTarget, setReturnTarget] = useState<'title' | 'game'>('title');
  const [settingsTab, setSettingsTab] = useState<'Graphics' | 'Controls'>('Graphics');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(
    () => saveManager.getData().unlocked_level
  );
  const [selectedStoryMissionId, setSelectedStoryMissionId] = useState<number>(
    () => saveManager.getData().story_unlocked_mission || 1
  );
  const [accessibility, setAccessibility] = useState(() => {
    const d = saveManager.getData();
    return {
      brightness: d.brightness,
      highContrast: d.high_contrast,
      largerText: d.larger_text,
    };
  });

  useEffect(() => {
    audioManager.initLifecycle();
    adManager.init();
    return saveManager.subscribe(() => {
      const d = saveManager.getData();
      setAccessibility({
        brightness: d.brightness,
        highContrast: d.high_contrast,
        largerText: d.larger_text,
      });
    });
  }, []);

  return (
    <div
      className="w-full h-[100dvh] overflow-hidden bg-[#050817]"
      style={{
        filter: `brightness(${accessibility.brightness})${
          accessibility.highContrast ? ' contrast(1.25)' : ''
        }`,
        fontSize: accessibility.largerText ? '112%' : '100%',
      }}
    >
      {screen === 'splash' && (
        <SplashScreen onDone={() => setScreen('title')} />
      )}
      {screen === 'title' && (
        <TitleScreen
          onPlayNext={() => {
            setSelectedLevelId(saveManager.getData().unlocked_level);
            setScreen('game');
          }}
          onNavigate={(target) => {
            setReturnTarget('title');
            if (target === 'settings') setSettingsTab('Graphics');
            setScreen(target);
          }}
        />
      )}
      {screen === 'adventure_map' && (
        <AdventureMapScreen
          onSelectMission={(missionId) => {
            setSelectedStoryMissionId(missionId);
            setScreen('story_game');
          }}
          onOpenAnimalRescue={() => setScreen('animal_rescue')}
          onBack={() => setScreen('title')}
        />
      )}
      {screen === 'story_game' && (
        <StoryGameScreen
          missionId={selectedStoryMissionId}
          onExitToMap={() => setScreen('adventure_map')}
          onMissionComplete={({ missionId, stars, gems, score, timeSec, coins, rescuedAnimalId }) => {
            saveManager.recordStoryMissionComplete(
              missionId,
              stars,
              gems,
              score,
              timeSec,
              coins,
              rescuedAnimalId
            );
          }}
          onNextMission={(nextMissionId) => {
            setSelectedStoryMissionId(nextMissionId);
          }}
        />
      )}
      {screen === 'animal_rescue' && (
        <AnimalRescueScreen onBack={() => setScreen('adventure_map')} />
      )}
      {screen === 'level_select' && (
        <LevelSelectScreen
          onSelectLevel={(lvlId) => {
            setSelectedLevelId(lvlId);
            setScreen('game');
          }}
          onBack={() => setScreen('title')}
        />
      )}
      {screen === 'missions' && (
        <MissionsScreen onBack={() => setScreen(returnTarget)} />
      )}
      {screen === 'shop' && (
        <ShopScreen onBack={() => setScreen(returnTarget)} />
      )}
      {screen === 'game' && (
        <GameScreen
          initialLevelId={selectedLevelId}
          onLevelChange={setSelectedLevelId}
          onExitToMenu={() => setScreen('title')}
          onOpenLevelSelect={() => setScreen('level_select')}
          onOpenMissions={() => {
            setReturnTarget('game');
            setScreen('missions');
          }}
          onOpenShop={() => {
            setReturnTarget('game');
            setScreen('shop');
          }}
          onOpenSettings={() => {
            setReturnTarget('game');
            setSettingsTab('Graphics');
            setScreen('settings');
          }}
          onOpenControls={() => {
            setReturnTarget('game');
            setSettingsTab('Controls');
            setScreen('settings');
          }}
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen
          initialTab={settingsTab}
          onBack={() => setScreen(returnTarget)}
        />
      )}
      {screen === 'achievements' && (
        <AchievementsScreen onBack={() => setScreen('title')} />
      )}
      {screen === 'how_to_play' && (
        <HowToPlayScreen onBack={() => setScreen('title')} />
      )}
      {screen === 'credits' && (
        <CreditsScreen onBack={() => setScreen('title')} />
      )}
      {screen === 'about' && (
        <AboutScreen onBack={() => setScreen('title')} />
      )}
    </div>
  );
};

export default App;
