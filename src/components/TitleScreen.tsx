import React, { useEffect, useRef, useState } from 'react';
import { adManager } from '../game/adManager';
import { audioManager } from '../game/audioManager';
import { TOTAL_LEVELS } from '../game/constants';
import { saveManager } from '../game/saveManager';
import type { ScreenName } from '../game/types';
import { ChronicleBookIcon, CoinIcon, GamepadIcon } from './GameIcons';
import { RewardedAdModal } from './RewardedAdModal';

interface TitleScreenProps {
  onPlayNext: () => void;
  onNavigate: (screen: ScreenName) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onPlayNext,
  onNavigate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [save, setSave] = useState(() => saveManager.getData());
  const [titleAdOpen, setTitleAdOpen] = useState(false);

  useEffect(() => {
    const sync = () => setSave({ ...saveManager.getData() });
    sync();
    const unsub = saveManager.subscribe(sync);
    adManager.showNativeBanner();
    audioManager.startMusicFadeIn('menu');
    return unsub;
  }, []);

  const claimableMissions = (save.daily_missions?.missions ?? []).filter(
    (m) => m.progress >= m.target && !m.claimed
  ).length;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    const carImgs = [
      loadImg('/graphics/cars/green.png'),
      loadImg('/graphics/cars/red.png'),
      loadImg('/graphics/cars/yellow.png'),
      loadImg('/graphics/objects/taxi.png'),
    ];
    const logImg = loadImg('/graphics/objects/box1.png');
    const treeImg = loadImg('/graphics/objects/tree1.png');
    const playerImg = loadImg('/graphics/player/player_tileset.png');

    const particles = Array.from({ length: 70 }, () => ({
      x: 640 + (Math.random() - 0.5) * 1200,
      y: Math.random() * 360,
      vx: (Math.random() - 0.5) * 28,
      vy: -8 - Math.random() * 24,
      s: 1 + Math.random() * 2,
      a: 0.2 + Math.random() * 0.3,
    }));

    const shimmers = Array.from({ length: 14 }, () => ({
      x: Math.random() * 1280,
      y: 358 + Math.random() * 104,
      w: 40 + Math.random() * 90,
      v: 50 + Math.random() * 60,
      a: 0.15 + Math.random() * 0.25,
    }));

    const logs = Array.from({ length: 5 }, (_, i) => ({
      x: i * 280 - 100,
      y: 375 + (i % 3) * 32,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 55 + Math.random() * 45,
    }));

    const laneDirs = [1, -1, -1, 1];
    const cars = Array.from({ length: 8 }, (_, i) => ({
      x: Math.random() * 1300,
      y: 485 + (i % 4) * 30,
      dir: laneDirs[i % 4],
      speed: 140 + Math.random() * 130,
      imgIdx: i % carImgs.length,
    }));

    const clouds = Array.from({ length: 4 }, () => ({
      x: 840 + Math.random() * 440,
      y: 24 + Math.random() * 105,
      w: 70 + Math.random() * 60,
      dir: Math.random() > 0.5 ? 1 : -1,
      speed: 22 + Math.random() * 20,
      a: 0.08 + Math.random() * 0.08,
    }));

    const birds = Array.from({ length: 3 }, () => ({
      x: 60 + Math.random() * 1160,
      y: 180 + Math.random() * 110,
      dir: Math.random() > 0.5 ? 1 : -1,
      speed: 75 + Math.random() * 45,
      phase: Math.random() * Math.PI * 2,
    }));

    const trees = Array.from({ length: 8 }, (_, i) => ({
      x: i < 4 ? 45 + i * 52 : 760 + (i - 4) * 58,
      y: 665 + (i % 2) * 20,
      side: i < 4 ? -1 : 1,
    }));

    let frogT = 0;
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const reduceMotion = saveManager.getData().reduce_motion;
      const timeSec = now / 1000;

      ctx.fillStyle = '#050a1f';
      ctx.fillRect(0, 0, 1280, 720);

      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < -10) p.y = 350;
          if (p.x < 0) p.x = 1280;
          if (p.x > 1280) p.x = 0;
        }
        ctx.fillStyle = `rgba(77, 230, 230, ${p.a})`;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }

      for (const c of clouds) {
        if (!reduceMotion) {
          c.x += c.dir * c.speed * dt;
          if (c.x > 1420) c.x = -200;
          if (c.x < -220) c.x = 1400;
        }
        ctx.fillStyle = `rgba(255,255,255,${c.a})`;
        ctx.fillRect(c.x, c.y, c.w, 30);
        ctx.fillRect(c.x + c.w * 0.3, c.y - 10, c.w * 0.5, 30);
      }

      for (const b of birds) {
        if (!reduceMotion) {
          b.x += b.dir * b.speed * dt;
          if (b.x > 1360) b.x = -80;
          if (b.x < -80) b.x = 1360;
        }
        const flap = Math.sin(timeSec * 8 + b.phase) * 0.4;
        const by = b.y + Math.sin(timeSec * 1.5 + b.phase) * 18;
        ctx.save();
        ctx.translate(b.x, by);
        ctx.fillStyle = 'rgba(20, 26, 41, 0.85)';
        ctx.save();
        ctx.rotate(-flap);
        ctx.fillRect(-22, 0, 22, 4);
        ctx.restore();
        ctx.save();
        ctx.rotate(flap);
        ctx.fillRect(0, 0, 22, 4);
        ctx.restore();
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(13, 64, 140, 0.9)';
      ctx.fillRect(0, 352, 1280, 118);

      for (const s of shimmers) {
        if (!reduceMotion) {
          s.x += s.v * dt;
          if (s.x > 1320) s.x = -s.w - 40;
        }
        ctx.fillStyle = `rgba(179, 242, 255, ${s.a})`;
        ctx.fillRect(s.x, s.y, s.w, 2);
      }

      for (const l of logs) {
        if (!reduceMotion) {
          l.x += l.dir * l.speed * dt;
          if (l.x > 1400) l.x = -150;
          if (l.x < -150) l.x = 1400;
        }
        if (logImg.complete && logImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.scale(3.2, 1.4);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(logImg, -logImg.width / 2, -logImg.height / 2);
          ctx.restore();
        }
      }

      ctx.fillStyle = 'rgb(31, 36, 46)';
      ctx.fillRect(0, 470, 1280, 140);

      ctx.fillStyle = 'rgba(255, 230, 102, 0.35)';
      for (const ly of [510, 570]) {
        for (let x = -60; x < 1360; x += 90) {
          ctx.fillRect(x, ly, 46, 4);
        }
      }

      for (const car of cars) {
        if (!reduceMotion) {
          car.x += car.dir * car.speed * dt;
          if (car.x > 1420) car.x = -140;
          if (car.x < -140) car.x = 1420;
        }
        const img = carImgs[car.imgIdx];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.translate(car.x, car.y);
          if (car.imgIdx === 3) {
            // 4th lane taxi sprite faces downward in source asset; rotate -90° so its front faces right
            ctx.rotate(car.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
            ctx.scale(2.0, 2.0);
          } else {
            ctx.scale(car.dir > 0 ? -2.0 : 2.0, 2.0);
          }
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
          ctx.restore();
        }
      }

      ctx.fillStyle = 'rgb(23, 82, 36)';
      ctx.fillRect(0, 660, 1280, 60);

      for (const t of trees) {
        if (treeImg.complete && treeImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(t.x, t.y);
          ctx.rotate(reduceMotion ? 0 : Math.sin(timeSec * 2) * 0.05 * t.side);
          ctx.scale(2.4, 2.4);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(treeImg, -treeImg.width / 2, -treeImg.height);
          ctx.restore();
        }
      }

      if (!reduceMotion) {
        frogT = (frogT + dt / 5.8) % 1;
      }
      // Move player across the path from the 1st tree group all the way to the 2nd trees (x = 760)
      const frogX = 40 + frogT * 705;
      const hopPhase = (frogT * 8) % 1;
      const frogY = 636 - Math.abs(Math.sin(hopPhase * Math.PI)) * 18;
      if (playerImg.complete && playerImg.naturalWidth > 0) {
        const frameRow = Math.floor(timeSec * 8) % 2;
        ctx.save();
        ctx.translate(frogX, frogY);
        ctx.scale(3.6, 3.6);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(playerImg, 48, frameRow * 16, 16, 16, -8, -8, 16, 16);
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClick = (cb: () => void) => {
    audioManager.playNamedSfx('click');
    cb();
  };

  const claimableDailyAch = (save.daily_achievements?.items ?? []).filter(
    (a) => a.progress >= a.target && !a.claimed
  ).length;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050a1f] flex flex-col landscape:flex-row items-center justify-between landscape:justify-evenly px-3 py-3 sm:px-6 sm:py-5 gap-3 safe-area-root">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Header: Logo & Badges */}
      <div className="relative z-10 pointer-events-none flex flex-col items-center text-center shrink-0 max-w-[95vw] landscape:max-w-[42vw] my-auto">
        <h1 className="font-title text-4xl sm:text-5xl lg:text-6xl tracking-wider animate-title-pulse leading-none">
          FROGGER
        </h1>
        <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:gap-2 font-ui text-[10px] sm:text-xs">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#0d1426]/90 border border-[#ffd94d]/50 px-2.5 py-0.5 text-[#ffd94d] tabular-nums">
            <CoinIcon className="w-3.5 h-3.5" />
            <span>{save.coins} COINS</span>
          </span>
          <span className="rounded-md bg-[#0d1426]/90 border border-[#66ffbf]/50 px-2.5 py-0.5 text-[#66ffbf] tabular-nums">
            LV {save.unlocked_level}/{TOTAL_LEVELS}
          </span>
          <span className="rounded-md bg-[#0d1426]/90 border border-[#4dd9ff]/50 px-2.5 py-0.5 text-[#4dd9ff] tabular-nums">
            BEST {save.best_score}
          </span>
        </div>
      </div>

      {/* Main Menu Panel: Compact Vertical Panel */}
      <div className="relative z-10 w-full max-w-[340px] landscape:max-w-[360px] max-h-[86dvh] landscape:max-h-[94dvh] overflow-y-auto rounded-[20px] border-2 border-[#4d99ff]/50 bg-[#0f172e]/88 backdrop-blur-md p-3 sm:p-4 shadow-[0_12px_36px_rgba(0,0,0,0.65)] my-auto">
        <div className="flex flex-col items-center gap-1.5">
          {/* Primary Main Actions */}
          <MenuButton
            label="CLASSIC MODE"
            icon={<GamepadIcon className="w-4 h-4" />}
            color="bg-[#4dff99] hover:bg-[#70ffad] border-[#8cffbf]"
            onClick={() => handleClick(onPlayNext)}
            heightClass="h-8.5 sm:h-9.5"
            textClass="text-xs sm:text-sm font-black"
          />
          <MenuButton
            label="STORY MODE: LOST KINGDOM"
            icon={<ChronicleBookIcon className="w-4 h-4" />}
            color="bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 border-emerald-200 text-slate-950 font-black"
            onClick={() => handleClick(() => onNavigate('adventure_map'))}
            heightClass="h-9 sm:h-10"
            textClass="text-xs sm:text-sm font-black"
          />
          <MenuButton
            label={`CLASSIC LEVEL SELECT (${TOTAL_LEVELS})`}
            color="bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]"
            onClick={() => handleClick(() => onNavigate('level_select'))}
            heightClass="h-8.5 sm:h-9.5"
            textClass="text-[10px] sm:text-xs"
          />

          {/* 2-Column Secondary Grid for Compact Fitting */}
          <div className="grid grid-cols-2 gap-1.5 w-full my-0.5">
            <MenuButton
              label={
                claimableMissions > 0
                  ? `MISSIONS (${claimableMissions}!)`
                  : 'MISSIONS'
              }
              color={
                claimableMissions > 0
                  ? 'bg-[#ffd94d] hover:bg-[#ffe37a] border-[#fff0b3]'
                  : 'bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]'
              }
              onClick={() => handleClick(() => onNavigate('missions'))}
              heightClass="h-7.5 sm:h-8.5"
              textClass="text-[10px] sm:text-xs"
            />
            <MenuButton
              label="SHOP & SKINS"
              color="bg-[#ffd94d] hover:bg-[#ffe37a] border-[#ffeb99]"
              onClick={() => handleClick(() => onNavigate('shop'))}
              heightClass="h-7.5 sm:h-8.5"
              textClass="text-[10px] sm:text-xs"
            />
            <MenuButton
              label={
                claimableDailyAch > 0
                  ? `ACHIEVE (${claimableDailyAch}!)`
                  : 'ACHIEVEMENTS'
              }
              color={
                claimableDailyAch > 0
                  ? 'bg-[#ffd94d] hover:bg-[#ffe37a] border-[#fff0b3]'
                  : 'bg-[#bf80ff] hover:bg-[#cfa3ff] border-[#dfbfff]'
              }
              onClick={() => handleClick(() => onNavigate('achievements'))}
              heightClass="h-7.5 sm:h-8.5"
              textClass="text-[10px] sm:text-xs"
            />
            <MenuButton
              label="SETTINGS"
              color="bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]"
              onClick={() => handleClick(() => onNavigate('settings'))}
              heightClass="h-7.5 sm:h-8.5"
              textClass="text-[10px] sm:text-xs"
            />
            <MenuButton
              label="HOW TO PLAY"
              color="bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]"
              onClick={() => handleClick(() => onNavigate('how_to_play'))}
              heightClass="h-7.5 sm:h-8.5"
              textClass="text-[10px] sm:text-xs"
            />
            <MenuButton
              label="FREE COINS"
              color="bg-[#4dff99] hover:bg-[#70ffad] border-[#a7f3d0]"
              onClick={() => {
                audioManager.playNamedSfx('click');
                setTitleAdOpen(true);
              }}
              heightClass="h-7.5 sm:h-8.5"
              textClass="text-[10px] sm:text-xs"
            />
          </div>

          {/* Footer About Button */}
          <MenuButton
            label="ABOUT & CREDITS"
            color="bg-[#ffd94d] hover:bg-[#ffe37a] border-[#ffeb99]"
            onClick={() => handleClick(() => onNavigate('about'))}
            heightClass="h-7.5 sm:h-8"
            textClass="text-[10px] sm:text-xs"
          />
        </div>
      </div>

      <RewardedAdModal
        open={titleAdOpen}
        rewardKind="bonus_coins"
        onRewardEarned={() => {
          saveManager.recordAdWatched(15);
          setTitleAdOpen(false);
        }}
        onClose={() => setTitleAdOpen(false)}
      />
    </div>
  );
};

interface MenuButtonProps {
  label: string;
  icon?: React.ReactNode;
  color: string;
  onClick: () => void;
  heightClass?: string;
  textClass?: string;
}

const MenuButton: React.FC<MenuButtonProps> = ({
  label,
  icon,
  color,
  onClick,
  heightClass = 'h-8 sm:h-9',
  textClass = 'text-xs sm:text-sm',
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full ${heightClass} rounded-[12px] sm:rounded-[14px] border-2 font-ui ${textClass} font-bold text-[#0d141f] shadow-[0_3px_10px_rgba(0,0,0,0.3)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer ${color}`}
  >
    {icon}
    <span>{label}</span>
  </button>
);
