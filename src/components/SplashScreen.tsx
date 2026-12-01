import React, { useEffect, useRef, useState } from 'react';
import { audioManager } from '../game/audioManager';
import { saveManager } from '../game/saveManager';

interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const transitioningRef = useRef(false);

  useEffect(() => {
    const startTransition = () => {
      if (transitioningRef.current) return;
      transitioningRef.current = true;
      setPhase('out');
      setTimeout(() => {
        audioManager.startMusicFadeIn();
        onDone();
      }, 850);
    };

    const timer = setTimeout(startTransition, 3000);

    const onKeyOrClick = () => startTransition();
    window.addEventListener('keydown', onKeyOrClick);
    window.addEventListener('pointerdown', onKeyOrClick);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyOrClick);
      window.removeEventListener('pointerdown', onKeyOrClick);
    };
  }, [onDone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = saveManager.getData().reduce_motion;
    const particles = Array.from({ length: reduceMotion ? 16 : 80 }, () => ({
      x: Math.random() * 1280,
      y: Math.random() * 720,
      vx: (Math.random() - 0.5) * 45,
      vy: -12 - Math.random() * 45,
      size: 1.5 + Math.random() * 2.5,
      alpha: 0.25 + Math.random() * 0.5,
    }));

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, 1280, 720);
      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < -10) p.y = 730;
          if (p.x < -10) p.x = 1290;
          if (p.x > 1290) p.x = -10;
        }
        ctx.fillStyle = `rgba(77, 255, 217, ${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="relative w-full h-full bg-[#050817] flex items-center justify-center overflow-hidden px-4 safe-area-root">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      <div
        className={`relative z-10 w-[600px] max-w-[90vw] rounded-[28px] border-2 border-[#59e6ff]/45 bg-[#121c33]/50 backdrop-blur-md px-10 py-12 shadow-[0_12px_40px_rgba(0,0,0,0.6)] transition-all duration-700 ${
          phase === 'out'
            ? 'opacity-0 scale-110'
            : 'opacity-100 scale-100 -translate-y-2'
        }`}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <h1
            className="font-title text-[72px] sm:text-[86px] leading-none text-[#73ffcc] tracking-wider"
            style={{ textShadow: '5px 5px 0 rgba(26,230,153,0.85)' }}
          >
            FROGGER
          </h1>
          <div className="w-full h-px bg-white/15 my-2" />
          <p className="font-ui text-lg tracking-[0.25em] text-[#8cb3ff]">
            DEVELOPED BY
          </p>
          <p
            className="font-ui text-3xl sm:text-4xl text-[#e6f2ff]"
            style={{ textShadow: '2px 2px 0 rgba(26,128,255,0.55)' }}
          >
            Krishna Patil Rajput
          </p>
          <p className="font-ui text-lg text-[#99add9] mt-2">
            &copy; Krishna Ajaysing Patil
          </p>
        </div>
      </div>

      <p
        className="absolute inset-x-0 text-center font-ui text-xs sm:text-sm text-white/35"
        style={{ bottom: 'calc(1.5rem + var(--sai-bottom))' }}
      >
        Press any key or click to skip
      </p>

      <div
        className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-700 ${
          phase === 'out' ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
