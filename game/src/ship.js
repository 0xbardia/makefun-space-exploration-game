// ship.js — the survey skiff Kestrel: thrust, drift, fuel and hull. One job:
// move the ship and tell the truth about what flying costs.

import {
  AUTOPILOT_FUEL_PER_SEC, DOCK_RANGE, DRAG, FUEL_MAX, HULL_MAX,
  MAX_SPEED, REFUEL_RATE, THRUST_ACCEL, THRUST_FUEL_PER_SEC,
} from './config.js';
import { distanceTo } from './world.js';

export function createShip(home) {
  return {
    x: home.x + home.r + 90,
    y: home.y - 40,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up: the ship leaves home pointing outward
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    thrusting: false,
    autopilot: null, // {x, y, label} or null
    docked: false,
    dead: false,
  };
}

function clampSpeed(ship) {
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > MAX_SPEED) {
    ship.vx = (ship.vx / sp) * MAX_SPEED;
    ship.vy = (ship.vy / sp) * MAX_SPEED;
  }
}

// Fire the main engine along `angle`. Returns true while fuel burns.
export function applyThrust(ship, angle, dt, rate = THRUST_FUEL_PER_SEC) {
  if (ship.fuel <= 0 || ship.dead) { ship.thrusting = false; return false; }
  ship.vx += Math.cos(angle) * THRUST_ACCEL * dt;
  ship.vy += Math.sin(angle) * THRUST_ACCEL * dt;
  ship.fuel = Math.max(0, ship.fuel - rate * dt);
  ship.thrusting = true;
  ship.angle = angle;
  return true;
}

// Steer toward the autopilot waypoint, braking as it arrives.
export function steerAutopilot(ship, dt) {
  const target = ship.autopilot;
  if (!target) return;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < 26) {
    ship.autopilot = null;
    ship.thrusting = false;
    return;
  }
  const want = Math.atan2(dy, dx);
  // Brake when close and fast, otherwise burn toward the waypoint.
  const stopping = (speed * speed) / (2 * THRUST_ACCEL);
  if (dist < stopping + 30 && speed > 40) {
    const brake = Math.atan2(-ship.vy, -ship.vx);
    applyThrust(ship, brake, dt, AUTOPILOT_FUEL_PER_SEC);
  } else {
    applyThrust(ship, want, dt, AUTOPILOT_FUEL_PER_SEC);
  }
}

export function updateShip(ship, input, dt) {
  if (ship.dead) return;
  ship.thrusting = false;
  // Keyboard thrust: WASD or arrows, eight directions.
  let tx = 0; let ty = 0;
  if (input.left) tx -= 1;
  if (input.right) tx += 1;
  if (input.up) ty -= 1;
  if (input.down) ty += 1;
  if (tx !== 0 || ty !== 0) {
    ship.autopilot = null;
    applyThrust(ship, Math.atan2(ty, tx), dt);
  } else if (ship.autopilot) {
    steerAutopilot(ship, dt);
  }
  // Drift: velocity decays slowly, never to a dead stop.
  const decay = Math.exp(-DRAG * dt);
  ship.vx *= decay;
  ship.vy *= decay;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Keep the ship inside the Reach.
  const r = Math.hypot(ship.x, ship.y);
  if (r > 2400) {
    ship.x *= 2400 / r; ship.y *= 2400 / r;
    ship.vx *= -0.4; ship.vy *= -0.4;
  }
}

// Docked at Port Meridian: refuel, and the expedition can end here.
export function updateDocking(ship, home, dt) {
  const near = distanceTo(ship.x, ship.y, home.x, home.y) < DOCK_RANGE;
  const slow = Math.hypot(ship.vx, ship.vy) < 60;
  ship.docked = near && slow;
  if (ship.docked) {
    ship.fuel = Math.min(FUEL_MAX, ship.fuel + REFUEL_RATE * dt);
    ship.vx *= 0.9; ship.vy *= 0.9;
  }
  return ship.docked;
}

// A rock hits the hull. Returns the damage dealt.
export function hitAsteroid(ship, amount) {
  if (ship.dead) return 0;
  ship.hull = Math.max(0, ship.hull - amount);
  if (ship.hull <= 0) ship.dead = true;
  return amount;
}
