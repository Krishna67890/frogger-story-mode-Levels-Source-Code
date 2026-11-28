import type { EnemyType, PowerUpType, SkinId } from './types';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function rgba(r: number, g: number, b: number, a = 1): string {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
}

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    c1[0] + (c2[0] - c1[0]) * t,
    c1[1] + (c2[1] - c1[1]) * t,
    c1[2] + (c2[2] - c1[2]) * t,
  ];
}

export function createLogCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  const barkD: [number, number, number] = [0.25, 0.15, 0.07];
  const bark: [number, number, number] = [0.42, 0.27, 0.12];
  const wood: [number, number, number] = [0.72, 0.52, 0.28];
  const woodL: [number, number, number] = [0.85, 0.66, 0.4];
  const grain: [number, number, number] = [0.5, 0.34, 0.16];
  const endR: [number, number, number] = [0.62, 0.44, 0.22];
  const leaf: [number, number, number] = [0.34, 0.62, 0.24];
  const leafD: [number, number, number] = [0.23, 0.46, 0.17];

  const cx = 7.5;
  const cy = 7.5;
  const r = 5.5;
  const half = 6.5;

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      let inside = false;
      if (dx <= half && dy <= r) {
        inside = true;
      } else {
        const e = Math.max(dx - half, 0);
        if (e * e + dy * dy <= r * r) {
          inside = true;
        }
      }
      if (!inside) continue;

      let col = wood;
      if (dy > r - 1.1) {
        col = dy > r - 0.4 ? barkD : bark;
      } else if (dy < r - 2.2) {
        col = lerpColor(woodL, wood, 0.35);
      }
      if (dx > half - 1.2 && dx <= half + 1.2 && dy < r - 2.0) {
        col = endR;
      }
      if (dy < r - 1.0 && Math.floor(dx) % 3 === 0 && dy > 1.0) {
        col = lerpColor(col, grain, 0.5);
      }
      ctx.fillStyle = rgba(col[0], col[1], col[2]);
      ctx.fillRect(x, y, 1, 1);
    }
  }

  for (let n = 0; n < 5; n++) {
    const gx = 2 + ((n * 3) % 12);
    const gy = Math.floor(cy - r) - 1;
    if (gy < 0 || gy >= 16) continue;
    ctx.fillStyle = rgba(leaf[0], leaf[1], leaf[2]);
    ctx.fillRect(gx, gy, 1, 1);
    const c2 = n % 2 === 0 ? leafD : leaf;
    ctx.fillStyle = rgba(c2[0], c2[1], c2[2]);
    ctx.fillRect(gx + 1, gy, 1, 1);
  }
  return c;
}

export function createRaftCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(24, 16);
  // Plank deck raft with rope ties
  ctx.fillStyle = '#5b391c';
  ctx.fillRect(1, 2, 22, 12);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(2, 3, 20, 3);
  ctx.fillRect(2, 7, 20, 3);
  ctx.fillRect(2, 11, 20, 2);
  ctx.fillStyle = '#b9854a';
  ctx.fillRect(2, 3, 20, 1);
  ctx.fillRect(2, 7, 20, 1);
  // Rope straps
  ctx.fillStyle = '#d9c28a';
  ctx.fillRect(5, 2, 2, 12);
  ctx.fillRect(17, 2, 2, 12);
  return c;
}

export function createTurtleCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  const shell: [number, number, number] = [0.3, 0.58, 0.28];
  const shellD: [number, number, number] = [0.18, 0.4, 0.18];
  const rim: [number, number, number] = [0.55, 0.42, 0.2];
  const spot: [number, number, number] = [0.42, 0.7, 0.36];
  const head: [number, number, number] = [0.42, 0.72, 0.36];

  const cx = 7.5;
  const cy = 8.5;

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const ex = dx / 6.5;
      const ey = dy / 4.5;
      if (ex * ex + ey * ey <= 1.0) {
        let col = shell;
        if (ey > 0.75) {
          col = shellD;
        } else if (ex * ex + ey * ey > 0.82) {
          col = rim;
        }
        if ((Math.round(dx * 3.0) + Math.round(dy * 2.0)) % 4 === 0 && ey < 0.6) {
          col = lerpColor(col, spot, 0.6);
        }
        ctx.fillStyle = rgba(col[0], col[1], col[2]);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  ctx.fillStyle = rgba(head[0], head[1], head[2]);
  ctx.fillRect(Math.floor(cx) + 6, Math.floor(cy) - 1, 2, 1);
  ctx.fillRect(Math.floor(cx) + 7, Math.floor(cy), 1, 1);
  return c;
}

export function createCoinCanvas(ghost = false): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  const size = 16;
  const center = size * 0.5;
  const r = size * 0.5 - 1.0;
  const gold: [number, number, number] = ghost ? [0.6, 0.68, 0.8] : [1.0, 0.84, 0.2];
  const dgold: [number, number, number] = ghost ? [0.4, 0.48, 0.6] : [0.75, 0.55, 0.1];
  const lgold: [number, number, number] = ghost ? [0.8, 0.88, 0.96] : [1.0, 0.97, 0.6];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - center, y - center);
      if (d > r) continue;
      let col = d >= r - 1.5 ? dgold : gold;
      if (Math.abs(d - r * 0.45) < 1.2) {
        col = dgold;
      }
      if (Math.hypot(x - size * 0.35, y - size * 0.35) < size * 0.16) {
        col = lerpColor(col, lgold, 0.7);
      }
      if (Math.hypot(x - size * 0.66, y - size * 0.66) < size * 0.12) {
        col = lerpColor(col, [dgold[0] * 0.75, dgold[1] * 0.75, dgold[2] * 0.75], 0.5);
      }
      ctx.fillStyle = rgba(col[0], col[1], col[2], ghost ? 0.45 : 1);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

export function createSpecialCoinCanvas(ghost = false): HTMLCanvasElement {
  const [c, ctx] = createCanvas(18, 18);
  const cx = 9;
  const cy = 9;
  ctx.globalAlpha = ghost ? 0.42 : 1;
  // Radiant star-coin outer gold ring
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
  ctx.fill();
  // Ruby star core
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(8, 4, 2, 10);
  ctx.fillRect(4, 8, 10, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(8, 8, 2, 2);
  ctx.globalAlpha = 1;
  return c;
}

export function createPowerUpCanvas(type: PowerUpType): HTMLCanvasElement {
  const [c, ctx] = createCanvas(18, 18);
  const bg =
    type === 'speed'
      ? '#0ea5e9'
      : type === 'shield'
      ? '#06b6d4'
      : type === 'life'
      ? '#ef4444'
      : type === 'rapid'
      ? '#f59e0b'
      : type === 'double'
      ? '#8b5cf6'
      : '#ec4899';
  const rim =
    type === 'speed'
      ? '#bae6fd'
      : type === 'shield'
      ? '#a5f3fc'
      : type === 'life'
      ? '#fecaca'
      : type === 'rapid'
      ? '#fef08a'
      : type === 'double'
      ? '#ddd6fe'
      : '#fbcfe8';
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(9, 9, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(9, 9, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  if (type === 'speed') {
    ctx.fillRect(9, 4, 3, 2);
    ctx.fillRect(7, 6, 4, 2);
    ctx.fillRect(6, 8, 6, 2);
    ctx.fillRect(8, 10, 3, 2);
    ctx.fillRect(6, 12, 3, 2);
  } else if (type === 'shield') {
    ctx.fillRect(5, 5, 8, 5);
    ctx.fillRect(6, 10, 6, 2);
    ctx.fillRect(8, 12, 2, 2);
  } else if (type === 'life') {
    ctx.fillRect(5, 6, 3, 3);
    ctx.fillRect(10, 6, 3, 3);
    ctx.fillRect(5, 8, 8, 3);
    ctx.fillRect(7, 11, 4, 2);
  } else if (type === 'rapid') {
    ctx.fillRect(4, 6, 3, 6);
    ctx.fillRect(8, 5, 3, 8);
    ctx.fillRect(12, 6, 2, 6);
  } else if (type === 'double') {
    ctx.fillRect(5, 5, 2, 8);
    ctx.fillRect(11, 5, 2, 8);
    ctx.fillRect(4, 5, 4, 2);
    ctx.fillRect(10, 5, 4, 2);
  } else {
    // Power blast star
    ctx.fillRect(8, 4, 2, 10);
    ctx.fillRect(4, 8, 10, 2);
    ctx.fillRect(6, 6, 6, 6);
  }
  return c;
}

export function createBusCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(58, 18);
  // City transit bus facing LEFT (flipped when going right)
  ctx.fillStyle = '#1b263b';
  ctx.fillRect(2, 2, 54, 14);
  ctx.fillStyle = '#f4b41a';
  ctx.fillRect(3, 3, 52, 12);
  ctx.fillStyle = '#e08e0b';
  ctx.fillRect(3, 12, 52, 3);
  // Windshield (left front)
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(4, 4, 7, 7);
  // Side windows
  for (let wx = 14; wx < 50; wx += 8) {
    ctx.fillRect(wx, 4, 6, 6);
  }
  // Wheels
  ctx.fillStyle = '#111111';
  ctx.fillRect(10, 14, 7, 3);
  ctx.fillRect(41, 14, 7, 3);
  // Headlights
  ctx.fillStyle = '#fff59d';
  ctx.fillRect(2, 10, 2, 3);
  return c;
}

export function createRacerCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(28, 16);
  // Sleek red-orange sports racer facing LEFT
  ctx.fillStyle = '#240b0b';
  ctx.fillRect(2, 3, 24, 10);
  ctx.fillStyle = '#ff2a4b';
  ctx.fillRect(3, 4, 22, 8);
  // Racing stripe
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 7, 22, 2);
  // Cockpit
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(9, 5, 9, 6);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(10, 5, 5, 6);
  // Spoiler
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(24, 3, 3, 10);
  // Headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(2, 5, 2, 2);
  ctx.fillRect(2, 9, 2, 2);
  return c;
}

export function createTruckCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(48, 16);
  // Semi-truck facing LEFT (flipped when moving right)
  ctx.fillStyle = '#111827';
  ctx.fillRect(2, 2, 44, 12);
  // Cab (left front)
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(3, 3, 10, 10);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(4, 4, 4, 8);
  // Trailer (right cargo)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(14, 2, 31, 12);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(14, 11, 31, 3);
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(16, 5, 27, 2);
  // Wheels
  ctx.fillStyle = '#09090b';
  ctx.fillRect(6, 13, 5, 2);
  ctx.fillRect(22, 13, 5, 2);
  ctx.fillRect(36, 13, 5, 2);
  // Headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(2, 4, 2, 2);
  ctx.fillRect(2, 10, 2, 2);
  return c;
}

export function createRockCanvas(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(18, 16);
  ctx.fillStyle = '#3f4756';
  ctx.fillRect(3, 4, 12, 9);
  ctx.fillRect(2, 6, 14, 6);
  ctx.fillStyle = '#687387';
  ctx.fillRect(4, 4, 9, 5);
  ctx.fillStyle = '#8b96ab';
  ctx.fillRect(5, 5, 4, 2);
  return c;
}

export function createFrogSkinCanvas(skin: Exclude<SkinId, 'explorer'>): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  const palette =
    skin === 'emerald'
      ? { dark: '#14532d', body: '#22c55e', light: '#86efac', eye: '#fef08a' }
      : skin === 'golden'
      ? { dark: '#78350f', body: '#facc15', light: '#fef08a', eye: '#ffffff' }
      : { dark: '#164e63', body: '#06b6d4', light: '#67e8f9', eye: '#f472b6' };

  // Cute top-down pixel frog facing UP
  ctx.fillStyle = palette.dark;
  ctx.fillRect(3, 4, 10, 9);
  ctx.fillRect(1, 5, 3, 4);
  ctx.fillRect(12, 5, 3, 4);
  ctx.fillRect(2, 11, 3, 4);
  ctx.fillRect(11, 11, 3, 4);

  ctx.fillStyle = palette.body;
  ctx.fillRect(4, 4, 8, 8);
  ctx.fillRect(2, 6, 2, 2);
  ctx.fillRect(12, 6, 2, 2);
  ctx.fillRect(3, 11, 2, 3);
  ctx.fillRect(11, 11, 2, 3);

  ctx.fillStyle = palette.light;
  ctx.fillRect(5, 6, 6, 4);

  // Eyes
  ctx.fillStyle = palette.eye;
  ctx.fillRect(4, 2, 3, 3);
  ctx.fillRect(9, 2, 3, 3);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(5, 2, 1, 2);
  ctx.fillRect(10, 2, 1, 2);
  return c;
}

export function createEnemyCanvas(type: EnemyType): HTMLCanvasElement {
  const size = type === 'final_boss' ? 36 : type === 'miniboss' ? 26 : 20;
  const [c, ctx] = createCanvas(size, size);

  if (type === 'final_boss') {
    // Croakzilla Overlord (36x36) - Tyrant spiked crown, armored shoulders, glowing core & fangs
    // Spikes & Crown
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 2, 4, 5);
    ctx.fillRect(13, 1, 4, 6);
    ctx.fillRect(19, 1, 4, 6);
    ctx.fillRect(26, 2, 4, 5);
    // Dark outline
    ctx.fillStyle = '#2e054e';
    ctx.fillRect(3, 6, 30, 24);
    ctx.fillRect(1, 10, 34, 15);
    // Armored body
    ctx.fillStyle = '#6b21a8';
    ctx.fillRect(4, 7, 28, 22);
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(6, 8, 24, 16);
    // Shoulder pauldrons
    ctx.fillStyle = '#475569';
    ctx.fillRect(2, 11, 5, 8);
    ctx.fillRect(29, 11, 5, 8);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(3, 12, 3, 2);
    ctx.fillRect(30, 12, 3, 2);
    // Blazing plasma eyes
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(9, 12, 6, 4);
    ctx.fillRect(21, 12, 6, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(11, 13, 2, 2);
    ctx.fillRect(23, 13, 2, 2);
    // Glowing chest reactor
    ctx.fillStyle = '#38f2ff';
    ctx.fillRect(15, 17, 6, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(17, 18, 2, 2);
    // Maw + fangs
    ctx.fillStyle = '#0f0720';
    ctx.fillRect(9, 22, 18, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 22, 2, 3);
    ctx.fillRect(15, 22, 2, 4);
    ctx.fillRect(19, 22, 2, 4);
    ctx.fillRect(24, 22, 2, 3);
    return c;
  }

  if (type === 'miniboss') {
    // Arena Warlord (26x26)
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(4, 1, 4, 4);
    ctx.fillRect(18, 1, 4, 4);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(2, 4, 22, 18);
    ctx.fillRect(1, 7, 24, 12);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(3, 5, 20, 15);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(5, 6, 16, 10);
    // Pauldrons
    ctx.fillStyle = '#64748b';
    ctx.fillRect(1, 8, 4, 7);
    ctx.fillRect(21, 8, 4, 7);
    // Eyes
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(7, 9, 4, 3);
    ctx.fillRect(15, 9, 4, 3);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(9, 10, 1, 2);
    ctx.fillRect(16, 10, 1, 2);
    // Jaw
    ctx.fillStyle = '#111827';
    ctx.fillRect(7, 15, 12, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(8, 15, 2, 2);
    ctx.fillRect(12, 15, 2, 2);
    ctx.fillRect(16, 15, 2, 2);
    return c;
  }

  switch (type) {
    case 'slime': {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(3, 5, 14, 12);
      ctx.fillRect(2, 9, 16, 8);
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(4, 6, 12, 10);
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(5, 6, 8, 5);
      ctx.fillStyle = '#ecfccb';
      ctx.fillRect(6, 7, 3, 2);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(6, 11, 2, 3);
      ctx.fillRect(12, 11, 2, 3);
      break;
    }
    case 'beetle': {
      // Horned stag beetle
      ctx.fillStyle = '#eab308';
      ctx.fillRect(5, 2, 2, 3);
      ctx.fillRect(13, 2, 2, 3);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(3, 4, 14, 13);
      ctx.fillStyle = '#4f46e5';
      ctx.fillRect(4, 5, 12, 11);
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(5, 6, 4, 8);
      ctx.fillRect(11, 6, 4, 8);
      // Legs
      ctx.fillStyle = '#312e81';
      ctx.fillRect(1, 7, 2, 2);
      ctx.fillRect(1, 12, 2, 2);
      ctx.fillRect(17, 7, 2, 2);
      ctx.fillRect(17, 12, 2, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(6, 6, 2, 2);
      ctx.fillRect(12, 6, 2, 2);
      break;
    }
    case 'spitter': {
      // Toxic venom toad
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(3, 4, 14, 13);
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(4, 5, 12, 10);
      // Puffed poison sac
      ctx.fillStyle = '#facc15';
      ctx.fillRect(6, 12, 8, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(7, 13, 6, 2);
      // Venom spots & eyes
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(5, 6, 2, 2);
      ctx.fillRect(13, 6, 2, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(5, 8, 3, 2);
      ctx.fillRect(12, 8, 3, 2);
      break;
    }
    case 'hunter': {
      // Crimson spider stalker
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(1, 5, 3, 3);
      ctx.fillRect(1, 11, 3, 3);
      ctx.fillRect(16, 5, 3, 3);
      ctx.fillRect(16, 11, 3, 3);
      ctx.fillRect(4, 4, 12, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(5, 5, 10, 10);
      // Glowing cyber visor
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(6, 8, 8, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 9, 2, 1);
      ctx.fillRect(11, 9, 2, 1);
      break;
    }
    case 'sniper': {
      // Hooded Pond Sniper with laser scope
      ctx.fillStyle = '#0f3f3c';
      ctx.fillRect(4, 2, 12, 15);
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(5, 3, 10, 13);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(6, 6, 8, 5);
      // Glowing sniper scope lens
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(10, 7, 4, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(11, 8, 2, 1);
      // Barrel
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(15, 11, 4, 3);
      break;
    }
    case 'guard': {
      // Armored Iron Guard
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 3, 16, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(3, 4, 14, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(4, 5, 12, 4);
      // Shield emitter core + visor
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(6, 7, 8, 2);
      ctx.fillRect(8, 12, 4, 3);
      break;
    }
    case 'dasher': {
      // Shadow Ninja Hopper
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(4, 3, 12, 13);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(5, 4, 10, 11);
      // Scarf tail
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(1, 9, 4, 3);
      ctx.fillRect(5, 10, 10, 2);
      // Sharp eyes
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(6, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      break;
    }
    case 'berserker': {
      // Spiked Rage Oni
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, 1, 3, 4);
      ctx.fillRect(13, 1, 3, 4);
      ctx.fillStyle = '#4c0519';
      ctx.fillRect(3, 4, 14, 13);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(4, 5, 12, 11);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(6, 8, 3, 3);
      ctx.fillRect(11, 8, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 13, 2, 2);
      ctx.fillRect(12, 13, 2, 2);
      break;
    }
    case 'tank': {
      // Heavy Mech Juggernaut
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 3, 16, 15);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(3, 4, 14, 12);
      // Shoulder cannons
      ctx.fillStyle = '#a1a1aa';
      ctx.fillRect(1, 5, 3, 5);
      ctx.fillRect(16, 5, 3, 5);
      // Reactor core + orange visor
      ctx.fillStyle = '#f97316';
      ctx.fillRect(6, 7, 8, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(8, 12, 4, 3);
      break;
    }
    case 'summoner': {
      // Mystic Cultist with Rune Halo
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(6, 1, 8, 2);
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(4, 4, 12, 14);
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(5, 5, 10, 12);
      // Hood shadow + glowing eyes
      ctx.fillStyle = '#09090b';
      ctx.fillRect(6, 6, 8, 5);
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(7, 8, 2, 2);
      ctx.fillRect(11, 8, 2, 2);
      // Staff orb
      ctx.fillStyle = '#facc15';
      ctx.fillRect(16, 6, 3, 3);
      ctx.fillStyle = '#a16207';
      ctx.fillRect(17, 9, 1, 8);
      break;
    }
    case 'phantom':
    default: {
      // Spectral Neon Wraith
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(4, 3, 12, 12);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(5, 4, 10, 10);
      // Wispy cloak tails
      ctx.fillRect(4, 14, 3, 4);
      ctx.fillRect(9, 14, 2, 5);
      ctx.fillRect(13, 14, 3, 4);
      // Spectral core & eyes
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(6, 7, 3, 3);
      ctx.fillRect(11, 7, 3, 3);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(9, 11, 2, 2);
      break;
    }
  }

  return c;
}
