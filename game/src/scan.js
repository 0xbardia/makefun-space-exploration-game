// scan.js — surveying: the scan that answers, and what each discovery does
// to the expedition. One job: turn "being somewhere" into "knowing something".

import {
  DATA_PER_WORLD, SAMPLE_VALUE, SCAN_RANGE, SCAN_SECONDS,
} from './config.js';
import { distanceTo, surveyedCount, allWorldsSurveyed } from './world.js';
import { logEntry } from './log.js';

export function createSurvey() {
  return {
    data: 0,
    samples: 0,
    scanning: null, // { target, progress, seconds } or null
    scanFast: false, // Hollow's charts: the next scan is twice as fast
    richSamples: false, // Vesper's rings: samples worth double
    cacheRevealed: false,
    cacheClaimed: false,
  };
}

function inRange(ship, target) {
  return distanceTo(ship.x, ship.y, target.x, target.y) < SCAN_RANGE + target.r;
}

// What can be scanned from where the ship is right now, if anything.
export function scannableTarget(world, survey, ship) {
  for (const w of world.worlds) {
    if (!w.surveyed && inRange(ship, w)) return w;
  }
  if (world.choir.revealed && !world.choir.surveyed && inRange(ship, world.choir)) {
    return world.choir;
  }
  return null;
}

// Begin a scan. Returns false when nothing is in range.
export function startScan(world, survey, ship, log) {
  const target = scannableTarget(world, survey, ship);
  if (!target || survey.scanning) return false;
  const seconds = survey.scanFast ? SCAN_SECONDS / 2 : SCAN_SECONDS;
  survey.scanning = { target, progress: 0, seconds };
  return true;
}

function applyDiscovery(world, survey, ship, target, log) {
  const rich = survey.richSamples ? 2 : 1;
  if (target.id === 'choir') {
    world.choir.surveyed = true;
    survey.data += 80;
    logEntry(log, 'The Choir answers: a signal with no sender, charted at last. +80 data.', 'discovery');
    return;
  }
  target.surveyed = true;
  survey.data += DATA_PER_WORLD;
  survey.samples += 1;
  logEntry(log, target.log, 'discovery');
  if (target.effect === 'revealCache') {
    survey.cacheRevealed = true;
    world.cacheRevealed = true;
    logEntry(log, 'Fuel cache marked on Cinder — fly within range and press F to claim it.', 'info');
  } else if (target.effect === 'fuelCache') {
    if (survey.cacheRevealed && !survey.cacheClaimed) {
      survey.cacheClaimed = true;
      world.cacheClaimed = true;
      ship.fuel = Math.min(100, ship.fuel + 30);
      logEntry(log, 'Fuel cache claimed: +30 fuel.', 'info');
    }
  } else if (target.effect === 'richSamples') {
    survey.richSamples = true;
    survey.data += SAMPLE_VALUE * rich;
  } else if (target.effect === 'fastScan') {
    survey.scanFast = true;
  } else if (target.effect === 'blackBox') {
    survey.data += 60;
    world.choir.revealed = true;
    logEntry(log, 'The Halcyon’s last log points beyond Pale — a signal, “the Choir”. It is on the chart now.', 'discovery');
  }
  if (allWorldsSurveyed(world)) {
    logEntry(log, 'Every world in the Reach is charted. Bring the chart home to Port Meridian.', 'discovery');
  }
}

// Advance an active scan. Returns 'done' when it completes, 'lost' when the
// ship drifts out of range, or null while it is still running.
export function updateScan(world, survey, ship, log, dt) {
  const scan = survey.scanning;
  if (!scan) return null;
  if (!inRange(ship, scan.target) || ship.dead) {
    survey.scanning = null;
    logEntry(log, `Scan of ${scan.target.name} lost — drifted out of range.`, 'warn');
    return 'lost';
  }
  scan.progress += dt / scan.seconds;
  if (scan.progress >= 1) {
    survey.scanning = null;
    applyDiscovery(world, survey, ship, scan.target, log);
    return 'done';
  }
  return null;
}

// The expedition score: data first, then samples, then time still in hand.
export function scoreExpedition(world, survey) {
  const worlds = surveyedCount(world);
  return survey.data + survey.samples * SAMPLE_VALUE + (world.choir.surveyed ? 80 : 0)
    + Math.round(world.timeLeft) + worlds * 10;
}
