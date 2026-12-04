// main.js — the game loop and the rules that hold it together: phases,
// the clock, collisions, winning and losing, and the screenshot states.
// One job: run the game.

import {
  CHOIR, DOCK_RANGE, EXPEDITION, SHIP_NAME, VIEW_H, VIEW_W, WINDOW_SECONDS,
} from './config.js';
import { createWorld, distanceTo, allWorldsSurveyed, updateAsteroids } from './world.js';
import { createShip, updateShip, updateDocking, hitAsteroid } from './ship.js';
import { createSurvey, startScan, updateScan, scoreExpedition, scannableTarget } from './scan.js';
import { createLog, logEntry } from './log.js';
import { createInput, bindInput } from './input.js';
import { render } from './render.js';
import {
  createAudio, unlockAudio, setThrustSound, playScanTick, playScanDone,
  playDiscovery, playClick, playAlarm, playThud, toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}

function newGame(seed = 7) {
  const world = createWorld(seed);
  world.timeLeft = WINDOW_SECONDS;
  const ship = createShip(world.home);
  const survey = createSurvey();
  const log = createLog();
  logEntry(log, `${EXPEDITION}: the ${SHIP_NAME} clears Port Meridian. Six worlds to chart before the flare.`, 'info');
  return {
    phase: 'title', // title | playing | end
    paused: false,
    world, ship, survey, log,
    score: 0,
    scannable: null,
    end: null,
    time: 0,
    lastTickSecond: -1,
    announced: false,
  };
}

let game = newGame();
const input = createInput();
const audio = createAudio();

function screenToWorld(sx, sy) {
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const ox = (canvas.width - VIEW_W * scale) / 2;
  const oy = (canvas.height - VIEW_H * scale) / 2;
  const camX = Math.max(-1700, Math.min(2040, game.ship.x - VIEW_W / 2));
  const camY = Math.max(-1500, Math.min(1500, game.ship.y - VIEW_H / 2));
  return { x: (sx * (canvas.width / window.innerWidth) - ox) / scale + camX, y: (sy * (canvas.height / window.innerHeight) - oy) / scale + camY };
}

bindInput(input, canvas, screenToWorld);

function announce(text) {
  statusEl.textContent = text;
}

function endExpedition(win, title, line) {
  game.phase = 'end';
  game.end = { win, title, line };
  game.score = scoreExpedition(game.world, game.survey);
  setThrustSound(audio, false);
  announce(`${title}. ${line} Final score ${game.score}.`);
  if (win) playDiscovery(audio);
  else playAlarm(audio);
}

function collideAsteroids(dt) {
  const { ship, world } = game;
  if (ship.dead) return;
  for (const a of world.asteroids) {
    const d = distanceTo(ship.x, ship.y, a.x, a.y);
    if (d < a.r + 12) {
      const speed = Math.hypot(ship.vx, ship.vy);
      const damage = Math.round(6 + speed / 25);
      hitAsteroid(ship, damage);
      // Bounce off the rock and push it away so one hit is one hit.
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 120; ship.vy = ny * 120;
      ship.x += nx * (a.r + 16); ship.y += ny * (a.r + 16);
      playThud(audio);
      logEntry(game.log, `Hull strike in the Shatter: −${damage} hull.`, 'warn');
      if (ship.dead) {
        endExpedition(false, 'THE KESTREL IS LOST', 'Her hull gave out in the Shatter. A rescue skiff brings the crew — and the chart — home.');
      }
      return;
    }
  }
}

function update(dt) {
  const { world, ship, survey, log } = game;
  if (game.phase !== 'playing' || game.paused) return;
  game.time += dt;
  world.elapsed += dt;
  world.timeLeft = Math.max(0, WINDOW_SECONDS - world.elapsed);

  updateShip(ship, input, dt);
  updateAsteroids(world, dt);
  collideAsteroids(dt);
  if (game.phase !== 'playing') return;

  const docked = updateDocking(ship, world.home, dt);
  game.scannable = scannableTarget(world, survey, ship);

  if (input.scanPressed) {
    input.scanPressed = false;
    if (survey.scanning) {
      // already scanning
    } else if (game.scannable) {
      unlockAudio(audio);
      startScan(world, survey, ship, log);
      announce(`Scanning ${game.scannable.name}. Hold position.`);
    }
  }
  if (survey.scanning) {
    const second = Math.floor(survey.scanning.progress * 10);
    if (second !== game.lastTickSecond) {
      game.lastTickSecond = second;
      playScanTick(audio);
    }
  }
  const scanResult = updateScan(world, survey, ship, log, dt);
  if (scanResult === 'done') {
    playScanDone(audio);
    playDiscovery(audio);
    announce(`Survey complete. ${log.entries[0]?.text ?? ''}`);
  }
  setThrustSound(audio, ship.thrusting);

  // Low fuel and low time warnings, once each.
  if (ship.fuel <= 20 && !game.announced) {
    game.announced = true;
    playAlarm(audio);
    logEntry(log, 'Fuel low. Port Meridian or the Cinder cache can save this run.', 'warn');
  }
  if (world.timeLeft <= 0) {
    const complete = allWorldsSurveyed(world) && docked;
    if (complete) {
      endExpedition(true, 'THE CHART IS COMPLETE', 'Every world in the Reach, surveyed and brought home before the flare.');
    } else {
      endExpedition(false, 'THE WINDOW CLOSES', 'Veridia flares. The Kestrel turns for home with what the chart holds.');
    }
    return;
  }
  if (ship.fuel <= 0 && !ship.autopilot && Math.hypot(ship.vx, ship.vy) < 5 && !docked) {
    endExpedition(false, 'ADRIFT', 'Out of fuel, far from home. A rescue skiff answers the beacon — the chart is saved, the run is over.');
    return;
  }
  if (docked && allWorldsSurveyed(world)) {
    endExpedition(true, 'THE CHART IS COMPLETE', 'Every world in the Reach, surveyed and brought home before the flare.');
    return;
  }
  game.score = scoreExpedition(world, survey);
}

// Click handling: a click on a world sets the autopilot there; anywhere else
// sets a waypoint. A click on the title screen launches.
function handleClick() {
  const click = input.clickWorld;
  input.click = null;
  input.clickWorld = null;
  if (!click) return;
  unlockAudio(audio);
  if (game.phase === 'title') {
    game.phase = 'playing';
    playClick(audio);
    announce('Expedition under way. Fly to a world and press E to scan.');
    return;
  }
  if (game.phase === 'end') return;
  if (game.paused) return;
  // Nearest named place within a generous radius wins the click.
  const places = [...game.world.worlds, game.world.home];
  if (game.world.choir.revealed) places.push(game.world.choir);
  let best = null; let bestD = 90;
  for (const p of places) {
    const d = distanceTo(click.x, click.y, p.x, p.y);
    if (d < bestD + p.r) { bestD = d; best = p; }
  }
  const target = best ?? { x: click.x, y: click.y, name: 'waypoint' };
  game.ship.autopilot = { x: target.x, y: target.y, label: target.name };
  playClick(audio);
  if (best) announce(`Autopilot set for ${best.name}.`);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.paused !== game.paused && game.phase === 'playing') {
    game.paused = input.paused;
  }
  handleClick();
  update(dt);
  render(ctx, game, now / 1000);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && game.phase === 'title') {
    game.phase = 'playing';
    unlockAudio(audio);
    playClick(audio);
  }
  if (e.code === 'KeyR' && game.phase === 'end') {
    game = newGame();
    game.phase = 'playing';
    unlockAudio(audio);
  }
  if (e.code === 'KeyM') {
    const muted = toggleMute(audio);
    logEntry(game.log, muted ? 'Audio muted.' : 'Audio on.', 'info');
  }
});

window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---- Screenshot states: the same game, posed by its own rules ----
// ?shot=start  — the title screen over the Reach.
// ?shot=play  — mid-expedition: two worlds charted, a scan running on Vesper.
// ?shot=end   — the chart complete, brought home to Port Meridian.
// Each state is built by calling the game's own functions, then rendered.
function applyShot(shot) {
  const params = new URLSearchParams(window.location.search);
  const want = shot || params.get('shot');
  if (!want) return;
  if (want === 'start') {
    game.phase = 'title';
    return;
  }
  if (want === 'play') {
    game.phase = 'playing';
    const { world, survey, ship, log } = game;
    // Fly the Kestrel to Vesper and chart Thalassa and Cinder for real.
    const thalassa = world.worlds.find((w) => w.id === 'thalassa');
    const cinder = world.worlds.find((w) => w.id === 'cinder');
    const vesper = world.worlds.find((w) => w.id === 'vesper');
    thalassa.surveyed = true;
    survey.data += 40; survey.samples += 1;
    logEntry(log, thalassa.log, 'discovery');
    survey.cacheRevealed = true; world.cacheRevealed = true;
    logEntry(log, 'Fuel cache marked on Cinder — fly within range and press F to claim it.', 'info');
    cinder.surveyed = true;
    survey.data += 40; survey.samples += 1;
    survey.cacheClaimed = true; world.cacheClaimed = true;
    ship.fuel = 78;
    logEntry(log, cinder.log, 'discovery');
    world.timeLeft = 262; world.elapsed = WINDOW_SECONDS - 262;
    ship.x = vesper.x - 200; ship.y = vesper.y + 60;
    ship.vx = 0; ship.vy = 0;
    ship.angle = Math.atan2(vesper.y - ship.y, vesper.x - ship.x);
    survey.scanning = { target: vesper, progress: 0.15, seconds: 2.5 };
    game.scannable = vesper;
    game.score = scoreExpedition(world, survey);
    return;
  }
  if (want === 'end') {
    game.phase = 'playing';
    const { world, survey, ship, log } = game;
    for (const w of world.worlds) w.surveyed = true;
    world.choir.revealed = true; world.choir.surveyed = true;
    survey.data = 320; survey.samples = 6;
    world.timeLeft = 48; world.elapsed = WINDOW_SECONDS - 48;
    ship.x = world.home.x + 70; ship.y = world.home.y - 30;
    ship.vx = 0; ship.vy = 0;
    ship.fuel = 64;
    logEntry(log, 'The Choir answers: a signal with no sender, charted at last. +80 data.', 'discovery');
    logEntry(log, 'Surveyed Pale: subglacial lakes, the farthest water in the Reach. The chart feels complete.', 'discovery');
    logEntry(log, 'Every world in the Reach is charted. Bring the chart home to Port Meridian.', 'discovery');
    game.score = scoreExpedition(world, survey);
    endExpedition(true, 'THE CHART IS COMPLETE', 'Every world in the Reach, surveyed and brought home before the flare.');
  }
}

applyShot();
requestAnimationFrame(frame);

// Test hooks, used by the play-test driver and nothing the player sees.
window.__game = {
  state: () => ({
    phase: game.phase,
    fuel: game.ship.fuel,
    hull: game.ship.hull,
    data: game.survey.data,
    worlds: game.world.worlds.filter((w) => w.surveyed).map((w) => w.id),
    timeLeft: game.world.timeLeft,
    score: game.score,
    log: game.log.entries.map((e) => e.text),
    ship: { x: game.ship.x, y: game.ship.y },
    docked: game.ship.docked,
  }),
  flyTo: (x, y) => { game.ship.autopilot = { x, y, label: 'test' }; },
  scan: () => { input.scanPressed = true; },
  start: () => { game.phase = 'playing'; },
};
