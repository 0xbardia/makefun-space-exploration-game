// world.js — the Reach itself: the starfield, the asteroids, the worlds and
// what it means to have surveyed one. One job: own the state of the map.

import { ASTEROID_BELT, ASTEROID_COUNT, CHOIR, HOME, STAR, WORLDS } from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(seed = 7) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: range(rand, -2600, 2600),
      y: range(rand, -2200, 2200),
      r: range(rand, 0.5, 2.1),
      tw: range(rand, 0, Math.PI * 2),
      warm: rand() < 0.22,
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const a = range(rand, 0, Math.PI * 2);
    const rr = range(rand, 0.25, 1);
    asteroids.push({
      x: ASTEROID_BELT.cx + Math.cos(a) * ASTEROID_BELT.rx * rr,
      y: ASTEROID_BELT.cy + Math.sin(a) * ASTEROID_BELT.ry * rr,
      r: range(rand, 9, 26),
      vx: range(rand, -7, 7),
      vy: range(rand, -5, 5),
      rot: range(rand, 0, Math.PI * 2),
      vr: range(rand, -0.25, 0.25),
      shade: range(rand, 0.35, 0.7),
    });
  }
  return {
    seed,
    stars,
    asteroids,
    worlds: WORLDS.map((w) => ({ ...w, surveyed: false })),
    home: { ...HOME },
    choir: { ...CHOIR, revealed: false, surveyed: false },
    cacheClaimed: false,
    cacheRevealed: false,
    timeLeft: 360,
    elapsed: 0,
  };
}

// How far a world is from the ship, in world units.
export function distanceTo(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

// The nearest unsurveyed thing worth flying to, for the autopilot hint.
export function nearestTarget(world, x, y) {
  let best = null;
  let bestD = Infinity;
  const consider = (t) => {
    const d = distanceTo(x, y, t.x, t.y);
    if (d < bestD) { bestD = d; best = t; }
  };
  for (const w of world.worlds) if (!w.surveyed) consider(w);
  if (world.choir.revealed && !world.choir.surveyed) consider(world.choir);
  consider(world.home);
  return best;
}

export function surveyedCount(world) {
  return world.worlds.filter((w) => w.surveyed).length;
}

export function allWorldsSurveyed(world) {
  return world.worlds.every((w) => w.surveyed);
}

// Drift the asteroids a little each tick; they wrap inside the belt.
export function updateAsteroids(world, dt) {
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    const dx = (a.x - ASTEROID_BELT.cx) / ASTEROID_BELT.rx;
    const dy = (a.y - ASTEROID_BELT.cy) / ASTEROID_BELT.ry;
    if (dx * dx + dy * dy > 1.2) {
      a.vx = -a.vx; a.vy = -a.vy;
      a.x += a.vx * dt * 2; a.y += a.vy * dt * 2;
    }
  }
}

export { STAR };
