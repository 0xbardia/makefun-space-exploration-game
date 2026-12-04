// config.js — the Veridia Reach: every number and name that defines the game.
// One job: hold the constants, the worlds and the tuning in one place so the
// rest of the code reads like the fiction it serves.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The expedition: one solar window before the star flares and the survey ends.
export const WINDOW_SECONDS = 360;
export const FUEL_MAX = 100;
export const HULL_MAX = 100;
export const DATA_PER_WORLD = 40;
export const SAMPLE_VALUE = 15;

// Ship handling: thrust is a decision because fuel is finite.
export const THRUST_ACCEL = 170; // world units per second squared
export const MAX_SPEED = 300;
export const DRAG = 0.12; // gentle: the ship drifts, it never stops dead
export const THRUST_FUEL_PER_SEC = 3.2;
export const AUTOPILOT_FUEL_PER_SEC = 2.4;
export const SCAN_RANGE = 190; // world units from a world's centre
export const SCAN_SECONDS = 2.5;
export const DOCK_RANGE = 120; // docking with Port Meridian
export const REFUEL_RATE = 40; // fuel per second while docked

// The star at the heart of the Reach.
export const STAR = { x: 0, y: 0, r: 130, name: 'Veridia' };

// Worlds worth reaching. Each one is a place with its own colour, size and
// story; surveying one changes what you know, and what you do next.
export const WORLDS = [
  {
    id: 'thalassa', name: 'Thalassa', kind: 'ocean',
    x: -720, y: -540, r: 58,
    colours: ['#1d6f9e', '#2fa3c9', '#0d3d5c'],
    blurb: 'A world of black seas under thin ice.',
    discovery: 'Cryovolcanoes venting warm brine — a fuel cache marked on Cinder.',
    effect: 'revealCache',
    log: 'Surveyed Thalassa: cryovolcanoes under the ice. Brine readings point to a fuel cache buried on Cinder.',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'volcanic',
    x: 640, y: -700, r: 52,
    colours: ['#8a2f16', '#e0662a', '#3d1408'],
    blurb: 'Basalt plains, rivers of slow fire.',
    discovery: 'A buried fuel cache, +30 fuel when claimed.',
    effect: 'fuelCache',
    log: 'Surveyed Cinder: lava tubes hide a fuel cache. Claimed +30 fuel.',
  },
  {
    id: 'vesper', name: 'Vesper', kind: 'ringed',
    x: 1080, y: 320, r: 84,
    colours: ['#c9a35c', '#e8cf9a', '#7a5a26'],
    blurb: 'A ringed giant, patient as geology.',
    discovery: 'Ring ice rich in volatiles — samples worth double data.',
    effect: 'richSamples',
    log: 'Surveyed Vesper: ring ice thick with volatiles. Samples here are worth double.',
  },
  {
    id: 'hollow', name: 'Hollow', kind: 'ruin',
    x: -1050, y: 620, r: 46,
    colours: ['#6b6f7a', '#9aa0ad', '#33363e'],
    blurb: 'A dead rock with a door in it.',
    discovery: 'A ruined survey station, older than ours. Its charts halve the next scan time.',
    effect: 'fastScan',
    log: 'Surveyed Hollow: a ruined station, older than ours. Its charts make the next scan twice as fast.',
  },
  {
    id: 'pale', name: 'Pale', kind: 'ice',
    x: 220, y: 980, r: 50,
    colours: ['#cfe6ef', '#8fb8cc', '#5d8296'],
    blurb: 'White to the horizon, quiet as snowfall.',
    discovery: 'Subglacial lakes — the farthest water in the Reach.',
    effect: 'none',
    log: 'Surveyed Pale: subglacial lakes, the farthest water in the Reach. The chart feels complete.',
  },
  {
    id: 'halcyon', name: 'Wreck of the Halcyon', kind: 'wreck',
    x: -260, y: 1080, r: 40,
    colours: ['#7a5a3a', '#b08a56', '#4a3420'],
    blurb: 'A lost survey ship, dark for forty years.',
    discovery: 'The Halcyon’s black box: +60 data and her last log.',
    effect: 'blackBox',
    log: 'Surveyed the Wreck of the Halcyon: her black box, forty years dark. +60 data. “Tell Meridian we found the Choir.”',
  },
];

// Port Meridian, home: where the expedition starts and where a finished
// chart must be brought back to.
export const HOME = {
  id: 'meridian', name: 'Port Meridian', x: -140, y: 60, r: 46,
  colours: ['#4d7ea8', '#8fb6d4', '#2c4a63'],
};

// The Shatter: a belt of drifting rock between the inner worlds and Vesper.
// Hitting one hurts; threading it is the fast road.
export const ASTEROID_COUNT = 46;
export const ASTEROID_BELT = { cx: 560, cy: -160, rx: 620, ry: 300 };

// The Choir: a signal with no sender, out past Pale. Surveying it ends the
// expedition in glory — but only after the other worlds are charted.
export const CHOIR = { x: 1500, y: -1050, r: 30, name: 'The Choir' };

export const SHIP_NAME = 'Kestrel';
export const EXPEDITION = 'Starlight Survey — Expedition 7';
