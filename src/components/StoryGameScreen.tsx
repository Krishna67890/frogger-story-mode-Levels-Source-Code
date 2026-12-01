import React, { useEffect, useRef, useState } from 'react';
import { getChapterForLevel } from '../game/adventureData';
import { audioManager } from '../game/audioManager';

interface StoryGameScreenProps {
  missionId: number;
  onExitToMap: () => void;
  onMissionComplete: (missionId: number, stars: number, gems: number) => void;
}

export const StoryGameScreen: React.FC<StoryGameScreenProps> = ({
  missionId,
  onExitToMap,
  onMissionComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<'PLAYING' | 'PAUSED' | 'WIN' | 'DEFEAT'>('PLAYING');
  const [hudStats, setHudStats] = useState({ health: 100, maxHealth: 100, coins: 0, gems: 0, score: 0, weapon: 'Basic Magic Shot' });

  const chapter = getChapterForLevel(missionId);
  const isBossMission = missionId % 5 === 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let running = true;

    // Player Hero
    const player = {
      x: 100,
      y: 420,
      w: 44,
      h: 44,
      vx: 0,
      vy: 0,
      speed: 5.5,
      jumpForce: -12.5,
      gravity: 0.55,
      grounded: false,
      facing: 1, // 1 right, -1 left
      health: 100,
      maxHealth: 100,
      shootCooldown: 0,
      weaponType: 'Basic', // Basic, Triple, Fireball
      invulnerable: 0,
    };

    // Camera & World
    let cameraX = 0;
    const worldWidth = 3600;

    // Projectiles
    const projectiles: Array<{ x: number; y: number; vx: number; vy: number; w: number; h: number; active: boolean; type: string }> = [];

    // Enemies approaching from left/world
    const enemies: Array<{ x: number; y: number; w: number; h: number; vx: number; type: string; health: number; maxHealth: number; alive: boolean; shootTimer: number }> = [
      { x: 600, y: 480, w: 38, h: 34, vx: -1.2, type: 'slime', health: 30, maxHealth: 30, alive: true, shootTimer: 0 },
      { x: 950, y: 460, w: 42, h: 38, vx: -2.2, type: 'beetle', health: 45, maxHealth: 45, alive: true, shootTimer: 0 },
      { x: 1300, y: 320, w: 40, h: 36, vx: -1.8, type: 'bat', health: 25, maxHealth: 25, alive: true, shootTimer: 0 },
      { x: 1700, y: 450, w: 46, h: 42, vx: -1.5, type: 'skeleton', health: 60, maxHealth: 60, alive: true, shootTimer: 0 },
      { x: 2200, y: 440, w: 54, h: 48, vx: -1.0, type: 'crocodile', health: 100, maxHealth: 100, alive: true, shootTimer: 0 },
      { x: 2700, y: 430, w: 48, h: 44, vx: -2.5, type: 'shadow', health: 70, maxHealth: 70, alive: true, shootTimer: 0 },
    ];

    if (isBossMission) {
      enemies.push({
        x: 3200,
        y: 380,
        w: 110,
        h: 110,
        vx: -0.8,
        type: 'boss',
        health: 500,
        maxHealth: 500,
        alive: true,
        shootTimer: 0,
      });
    }

    // Platforms
    const platforms = [
      { x: 0, y: 524, w: 3800, h: 60, type: 'ground' },
      { x: 500, y: 390, w: 200, h: 20, type: 'plat' },
      { x: 900, y: 280, w: 220, h: 20, type: 'plat' },
      { x: 1400, y: 380, w: 240, h: 20, type: 'plat' },
      { x: 1900, y: 300, w: 200, h: 20, type: 'plat' },
      { x: 2400, y: 390, w: 260, h: 20, type: 'plat' },
      { x: 2900, y: 310, w: 220, h: 20, type: 'plat' },
    ];

    // Collectibles
    const collectibles = [
      { x: 550, y: 340, w: 24, h: 24, type: 'coin', collected: false },
      { x: 950, y: 230, w: 24, h: 24, type: 'gem', collected: false },
      { x: 1450, y: 330, w: 26, h: 26, type: 'heart', collected: false },
      { x: 1950, y: 250, w: 24, h: 24, type: 'gem', collected: false },
      { x: 2450, y: 340, w: 24, h: 24, type: 'coin', collected: false },
    ];

    let collectedCoins = 0;
    let collectedGems = 0;

    // Controls
    const keys: Record<string, boolean> = {};

    const handleKeyDown = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') {
        if (player.grounded) {
          player.vy = player.jumpForce;
          player.grounded = false;
          audioManager.playSfx('jump');
        }
      }
      if (e.key === 'f' || e.key === 'x') {
        shootProjectile();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const shootProjectile = () => {
      if (player.shootCooldown > 0) return;
      player.shootCooldown = 18; // cooldown frames
      audioManager.playSfx('click');

      projectiles.push({
        x: player.x + (player.facing > 0 ? player.w : -10),
        y: player.y + 16,
        vx: player.facing * 12,
        vy: 0,
        w: 16,
        h: 10,
        active: true,
        type: player.weaponType,
      });
    };

    // Touch handlers for mobile
    (window as any).storyMoveLeft = (p: boolean) => { keys['arrowleft'] = p; };
    (window as any).storyMoveRight = (p: boolean) => { keys['arrowright'] = p; };
    (window as any).storyJump = () => {
      if (player.grounded) {
        player.vy = player.jumpForce;
        player.grounded = false;
        audioManager.playSfx('jump');
      }
    };
    (window as any).storyShoot = () => { shootProjectile(); };

    // Game loop update
    const update = () => {
      if (!running) return;

      // Movement
      if (keys['arrowleft'] || keys['a']) {
        player.vx = -player.speed;
        player.facing = -1;
      } else if (keys['arrowright'] || keys['d']) {
        player.vx = player.speed;
        player.facing = 1;
      } else {
        player.vx = 0;
      }

      player.x += player.vx;
      if (player.x < 0) player.x = 0;
      if (player.x > worldWidth - player.w) player.x = worldWidth - player.w;

      // Gravity
      player.vy += player.gravity;
      player.y += player.vy;

      // Platforms collision
      player.grounded = false;
      for (const p of platforms) {
        if (
          player.x + player.w > p.x &&
          player.x < p.x + p.w &&
          player.y + player.h >= p.y &&
          player.y + player.h - player.vy <= p.y + 12 &&
          player.vy >= 0
        ) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.grounded = true;
        }
      }

      // Camera horizontal scrolling
      cameraX = player.x - canvas.width / 3;
      if (cameraX < 0) cameraX = 0;
      if (cameraX > worldWidth - canvas.width) cameraX = worldWidth - canvas.width;

      if (player.shootCooldown > 0) player.shootCooldown--;
      if (player.invulnerable > 0) player.invulnerable--;

      // Projectiles update
      for (const pr of projectiles) {
        if (!pr.active) continue;
        pr.x += pr.vx;
        if (pr.x < cameraX || pr.x > cameraX + canvas.width) {
          pr.active = false;
          continue;
        }

        // Collision with enemies
        for (const en of enemies) {
          if (!en.alive) continue;
          if (
            pr.x + pr.w > en.x &&
            pr.x < en.x + en.w &&
            pr.y + pr.h > en.y &&
            pr.y < en.y + en.h
          ) {
            pr.active = false;
            en.health -= 25;
            if (en.health <= 0) {
              en.alive = false;
              collectedCoins += 15;
              audioManager.playSfx('victory');
            }
          }
        }
      }

      // Enemies AI (Approaching from left/world)
      for (const en of enemies) {
        if (!en.alive) continue;
        en.x += en.vx;

        // Boss shooting projectiles at player
        if (en.type === 'boss') {
          en.shootTimer++;
          if (en.shootTimer >= 90) {
            en.shootTimer = 0;
            projectiles.push({
              x: en.x,
              y: en.y + 40,
              vx: -8,
              vy: 0,
              w: 18,
              h: 18,
              active: true,
              type: 'boss_bolt',
            });
          }
        }

        // Enemy collision with player
        if (
          player.invulnerable === 0 &&
          player.x + player.w > en.x &&
          player.x < en.x + en.w &&
          player.y + player.h > en.y &&
          player.y < en.y + en.h
        ) {
          player.health -= en.type === 'boss' ? 30 : 15;
          player.invulnerable = 45;
          audioManager.playSfx('death');
          if (player.health <= 0) {
            setGameState('DEFEAT');
            running = false;
          }
        }
      }

      // Collectibles
      for (const col of collectibles) {
        if (
          !col.collected &&
          player.x + player.w > col.x &&
          player.x < col.x + col.w &&
          player.y + player.h > col.y &&
          player.y < col.y + col.h
        ) {
          col.collected = true;
          audioManager.playSfx('click');
          if (col.type === 'coin') collectedCoins += 20;
          if (col.type === 'gem') collectedGems += 1;
          if (col.type === 'heart') player.health = Math.min(player.maxHealth, player.health + 40);
        }
      }

      // Win level condition
      if (player.x >= worldWidth - 140) {
        setGameState('WIN');
        running = false;
        onMissionComplete(missionId, 3, collectedGems);
      }

      setHudStats({
        health: player.health,
        maxHealth: player.maxHealth,
        coins: collectedCoins,
        gems: collectedGems,
        score: collectedCoins * 10 + collectedGems * 100,
        weapon: player.weaponType + ' Shot',
      });
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Environment background
      ctx.fillStyle = chapter.id === 3 ? '#0f172a' : chapter.id === 4 ? '#2e1065' : chapter.id === 5 ? '#450a0a' : '#064e3b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Parallax backdrop
      ctx.fillStyle = chapter.id === 1 ? '#047857' : chapter.id === 2 ? '#b45309' : chapter.id === 3 ? '#1e3a8a' : '#6b21a8';
      ctx.fillRect(-cameraX * 0.25, canvas.height - 240, worldWidth * 0.5, 240);

      // Platforms
      for (const p of platforms) {
        ctx.fillStyle = '#065f46';
        ctx.fillRect(p.x - cameraX, p.y, p.w, p.h);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x - cameraX, p.y, p.w, p.h);
      }

      // Collectibles
      for (const col of collectibles) {
        if (col.collected) continue;
        ctx.fillStyle = col.type === 'coin' ? '#fbbf24' : col.type === 'gem' ? '#38bdf8' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(col.x + col.w / 2 - cameraX, col.y + col.h / 2, col.w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }

      // Enemies
      for (const en of enemies) {
        if (!en.alive) continue;
        ctx.fillStyle = en.type === 'boss' ? '#ef4444' : en.type === 'bat' ? '#a855f7' : '#10b981';
        ctx.fillRect(en.x - cameraX, en.y, en.w, en.h);

        // Boss Health Bar
        if (en.type === 'boss') {
          ctx.fillStyle = '#000000';
          ctx.fillRect(en.x - cameraX - 25, en.y - 20, 160, 12);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - cameraX - 23, en.y - 18, (en.health / en.maxHealth) * 156, 8);
        }
      }

      // Projectiles
      for (const pr of projectiles) {
        if (!pr.active) continue;
        ctx.fillStyle = pr.type === 'boss_bolt' ? '#f43f5e' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(pr.x - cameraX + pr.w / 2, pr.y + pr.h / 2, pr.w / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player Frog Hero
      ctx.fillStyle = player.invulnerable % 4 < 2 ? '#22c55e' : '#f87171';
      ctx.fillRect(player.x - cameraX, player.y, player.w, player.h);

      // Facing direction eye indicator
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(player.x - cameraX + (player.facing > 0 ? 28 : 8), player.y + 10, 8, 8);

      // Goal Flag
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(worldWidth - 120 - cameraX, 330, 14, 194);
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(worldWidth - 120 - cameraX, 330);
      ctx.lineTo(worldWidth - 60 - cameraX, 360);
      ctx.lineTo(worldWidth - 120 - cameraX, 390);
      ctx.fill();
    };

    const loop = () => {
      update();
      render();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [missionId]);

  return (
    <div className="w-full h-full bg-[#050817] text-white flex flex-col select-none relative overflow-hidden">
      {/* HUD Header */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-4">
          <button
            onClick={onExitToMap}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/25 rounded-xl font-bold text-sm transition-all"
          >
            ← Map
          </button>
          <div>
            <h2 className="font-bold text-base text-emerald-400">Chapter {chapter.id}: {chapter.name}</h2>
            <p className="text-xs text-slate-300">Mission {missionId} • Action Shooter</p>
          </div>
        </div>

        {/* Stats & Health */}
        <div className="flex items-center gap-4 text-sm font-bold">
          <div className="flex items-center gap-1.5 bg-black/50 px-3 py-1.5 rounded-xl border border-white/10">
            <span>❤️</span>
            <div className="w-24 h-3 bg-slate-800 rounded-full overflow-hidden border border-white/20">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${(hudStats.health / hudStats.maxHealth) * 100}%` }}
              />
            </div>
          </div>
          <div className="bg-black/50 px-3 py-1.5 rounded-xl border border-white/10">
            🪙 {hudStats.coins}
          </div>
          <div className="bg-black/50 px-3 py-1.5 rounded-xl border border-white/10">
            💎 {hudStats.gems}
          </div>
        </div>
      </div>

      {/* Game Canvas */}
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="w-full h-full object-cover"
      />

      {/* Touch Controls Overlay */}
      <div className="absolute bottom-4 inset-x-0 z-30 flex justify-between items-end px-6 pointer-events-auto">
        <div className="flex gap-3">
          <button
            onPointerDown={() => (window as any).storyMoveLeft?.(true)}
            onPointerUp={() => (window as any).storyMoveLeft?.(false)}
            className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-2xl active:bg-white/40 shadow-lg"
          >
            ◀
          </button>
          <button
            onPointerDown={() => (window as any).storyMoveRight?.(true)}
            onPointerUp={() => (window as any).storyMoveRight?.(false)}
            className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-2xl active:bg-white/40 shadow-lg"
          >
            ▶
          </button>
        </div>

        <div className="flex gap-3 items-end">
          <button
            onClick={() => (window as any).storyJump?.()}
            className="w-16 h-16 rounded-2xl bg-emerald-500/80 border-2 border-emerald-300 flex items-center justify-center text-2xl active:scale-95 shadow-lg"
          >
            🦘
          </button>
          <button
            onClick={() => (window as any).storyShoot?.()}
            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 border-2 border-cyan-300 flex items-center justify-center text-3xl font-black active:scale-95 shadow-xl shadow-cyan-900/50"
          >
            🔥
          </button>
        </div>
      </div>

      {/* WIN MODAL */}
      {gameState === 'WIN' && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-emerald-500 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl animate-fadeIn">
            <h2 className="text-3xl font-black text-emerald-400 mb-2">MISSION VICTORY!</h2>
            <p className="text-slate-300 text-sm mb-6">Mission {missionId} completed successfully!</p>
            <div className="flex justify-center gap-2 mb-6">
              {Array.from({ length: 3 }, (_, i) => (
                <span key={i} className="text-4xl text-yellow-400">★</span>
              ))}
            </div>
            <div className="flex justify-center gap-6 mb-8 text-sm font-bold bg-black/40 p-4 rounded-2xl border border-white/10">
              <div>🪙 Coins: {hudStats.coins}</div>
              <div>💎 Gems: {hudStats.gems}</div>
              <div>⭐ Score: {hudStats.score}</div>
            </div>
            <button
              onClick={onExitToMap}
              className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-600/30 transition-all"
            >
              Continue Adventure ➔
            </button>
          </div>
        </div>
      )}

      {/* DEFEAT MODAL */}
      {gameState === 'DEFEAT' && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-rose-500 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl animate-fadeIn">
            <h2 className="text-3xl font-black text-rose-500 mb-2">MISSION FAILED</h2>
            <p className="text-slate-300 text-sm mb-6">The enemy forces overwhelmed the frog hero!</p>
            <button
              onClick={onExitToMap}
              className="w-full py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold text-lg transition-all"
            >
              Return to Map
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
