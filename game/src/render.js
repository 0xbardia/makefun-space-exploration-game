// render.js — everything the eye sees: the Reach, the Kestrel, the interface.
// One job: draw one frame of the game from its state, nothing more.

import { CHOIR, EXPEDITION, SHIP_NAME, STAR, VIEW_H, VIEW_W } from './config.js';
import { distanceTo, surveyedCount } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawStarfield(ctx, world, cam, t) {
  for (const s of world.stars) {
    const px = (s.x - cam.x * 0.15) % 5200;
    const py = (s.y - cam.y * 0.15) % 4400;
    const sx = ((px + 2600) % 5200) - 2600;
    const sy = ((py + 2200) % 4400) - 2200;
    const alpha = 0.45 + 0.4 * Math.sin(t * 1.3 + s.tw);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, cam) {
  const blobs = [
    { x: -900, y: -700, r: 900, c: 'rgba(64, 48, 120, 0.20)' },
    { x: 1100, y: 700, r: 1000, c: 'rgba(18, 90, 110, 0.18)' },
    { x: 300, y: -1200, r: 700, c: 'rgba(120, 50, 70, 0.14)' },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x - cam.x * 0.05, b.y - cam.y * 0.05, 0, b.x - cam.x * 0.05, b.y - cam.y * 0.05, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - cam.x * 0.05 - b.r, b.y - cam.y * 0.05 - b.r, b.r * 2, b.r * 2);
  }
}

function drawStar(ctx) {
  const g = ctx.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, STAR.r * 3.2);
  g.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  g.addColorStop(0.25, 'rgba(255, 170, 60, 0.35)');
  g.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, STAR.r);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.6, '#ffb347');
  core.addColorStop(1, '#e07b1f');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.r, 0, Math.PI * 2);
  ctx.fill();
}

function drawWorld(ctx, w, t, highlighted) {
  // Glow for a world worth reaching.
  if (!w.surveyed) {
    const g = ctx.createRadialGradient(w.x, w.y, w.r, w.x, w.y, w.r * 2.1);
    g.addColorStop(0, 'rgba(140, 200, 255, 0.10)');
    g.addColorStop(1, 'rgba(140, 200, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const body = ctx.createRadialGradient(w.x - w.r * 0.35, w.y - w.r * 0.4, w.r * 0.1, w.x, w.y, w.r);
  body.addColorStop(0, w.colours[1]);
  body.addColorStop(0.55, w.colours[0]);
  body.addColorStop(1, w.colours[2]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks: seas, craters, ice caps — a place, not a ball.
  ctx.save();
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
  ctx.clip();
  if (w.kind === 'ocean' || w.kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y - w.r * 0.82, w.r * 0.9, w.r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + w.r * 0.82, w.r * 0.9, w.r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (w.kind === 'volcanic') {
    ctx.fillStyle = 'rgba(255, 120, 40, 0.75)';
    for (let i = 0; i < 4; i++) {
      const a = t * 0.2 + i * 1.7;
      ctx.beginPath();
      ctx.ellipse(w.x + Math.cos(a) * w.r * 0.5, w.y + Math.sin(a * 1.3) * w.r * 0.45, 7, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (w.kind === 'ruin' || w.kind === 'wreck') {
    ctx.fillStyle = 'rgba(20, 20, 24, 0.5)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(w.x - w.r * 0.5 + i * w.r * 0.25, w.y + ((i % 2) ? -8 : 10), 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (w.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(232, 207, 154, 0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * 1.7, w.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 207, 154, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * 1.95, w.r * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Name and state.
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = w.surveyed ? 'rgba(160, 220, 170, 0.9)' : '#e8f0ff';
  ctx.fillText(w.surveyed ? `✓ ${w.name}` : w.name, w.x, w.y + w.r + 20);
  if (highlighted) {
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r + 12 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawHome(ctx, home, ship, t) {
  const g = ctx.createRadialGradient(home.x, home.y, 0, home.x, home.y, home.r * 2.4);
  g.addColorStop(0, 'rgba(120, 190, 240, 0.22)');
  g.addColorStop(1, 'rgba(120, 190, 240, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(home.x, home.y, home.r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // A ring station: a hub with a spinning docking ring.
  ctx.save();
  ctx.translate(home.x, home.y);
  ctx.rotate(t * 0.25);
  ctx.strokeStyle = '#9fc6e8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, home.r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#cfe4f5';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * home.r * 0.72, Math.sin(a) * home.r * 0.72, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const core = ctx.createRadialGradient(home.x - 8, home.y - 8, 2, home.x, home.y, home.r * 0.45);
  core.addColorStop(0, '#dceefb');
  core.addColorStop(1, '#4d7ea8');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(home.x, home.y, home.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText(home.name, home.x, home.y + home.r + 20);
  if (ship.docked) {
    ctx.fillStyle = '#9fe8b0';
    ctx.fillText('DOCKED — refuelling', home.x, home.y + home.r + 38);
  }
}

function drawAsteroids(ctx, world) {
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = `rgba(${Math.round(120 * a.shade + 60)}, ${Math.round(110 * a.shade + 55)}, ${Math.round(100 * a.shade + 50)}, 1)`;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.r * (0.75 + ((i * 37) % 10) / 28);
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawChoir(ctx, choir, t) {
  if (!choir.revealed) return;
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
  const g = ctx.createRadialGradient(choir.x, choir.y, 0, choir.x, choir.y, 90);
  g.addColorStop(0, `rgba(190, 140, 255, ${0.5 * pulse})`);
  g.addColorStop(1, 'rgba(190, 140, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(choir.x, choir.y, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(210, 170, 255, ${0.9 * pulse})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(choir.x, choir.y, 14 + i * 12 + Math.sin(t * 2 + i) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dcc6ff';
  ctx.fillText(choir.surveyed ? `✓ ${choir.name}` : choir.name, choir.x, choir.y + 52);
}

// The Kestrel: a survey skiff with swept wings, a glass nose and a solar
// sail spine — a silhouette you know at a glance.
function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame while thrusting: visible thrust and drift.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const fg = ctx.createLinearGradient(0, 14, 0, 14 + flick + 14);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 50, 0.7)');
    fg.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-5, 14);
    ctx.lineTo(0, 14 + flick + 12);
    ctx.lineTo(5, 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#d7dee8';
  ctx.beginPath();
  ctx.moveTo(0, -20); // nose
  ctx.lineTo(6, -2);
  ctx.lineTo(16, 10); // swept wing
  ctx.lineTo(7, 12);
  ctx.lineTo(4, 6);
  ctx.lineTo(4, 14);
  ctx.lineTo(-4, 14);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-7, 12);
  ctx.lineTo(-16, 10);
  ctx.lineTo(-6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a6b80';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Glass nose and sail spine.
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.ellipse(0, -12, 3.2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a63';
  ctx.fillRect(-1.5, -4, 3, 16);
  ctx.restore();
  // Autopilot line: the route you chose, drawn on the map.
  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.autopilot.x, ship.autopilot.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd878';
    ctx.beginPath();
    ctx.arc(ship.autopilot.x, ship.autopilot.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScanRing(ctx, survey, t) {
  const scan = survey.scanning;
  if (!scan) return;
  const target = scan.target;
  const p = scan.progress;
  ctx.strokeStyle = 'rgba(140, 230, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.r + 18, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140, 230, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.r + 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfeaff';
  ctx.fillText(`SCANNING ${target.name.toUpperCase()} — ${Math.round(p * 100)}%`, target.x, target.y - target.r - 28);
}

function drawHud(ctx, game) {
  const { world, survey, ship } = game;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Top bar.
  ctx.fillStyle = 'rgba(8, 14, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('✦ STARLIGHT SURVEY', 16, 24);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6d4';
  ctx.fillText(`${EXPEDITION} · ${SHIP_NAME}`, 16, 42);

  const bar = (x, label, value, max, colour, warnAt) => {
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#9fb6d4';
    ctx.fillText(label, x, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, 26, 150, 10, 5);
    ctx.fill();
    ctx.fillStyle = value <= warnAt ? '#ff6b5e' : colour;
    if (value > 0) {
      roundRect(ctx, x, 26, 150 * Math.max(0, value / max), 10, 5);
      ctx.fill();
    }
    ctx.fillStyle = '#e8f0ff';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`${Math.ceil(value)}`, x + 156, 35);
  };
  bar(330, 'FUEL', ship.fuel, 100, '#ffb347', 25);
  bar(540, 'HULL', ship.hull, 100, '#7fd4a8', 30);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6d4';
  ctx.fillText('DATA', 750, 20);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`${survey.data}`, 750, 40);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6d4';
  ctx.fillText('WORLDS', 830, 20);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`${surveyedCount(world)} / ${world.worlds.length}`, 830, 40);
  const timeColour = world.timeLeft < 60 ? '#ff6b5e' : '#e8f0ff';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6d4';
  ctx.fillText('WINDOW', 950, 20);
  ctx.fillStyle = timeColour;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(fmtTime(world.timeLeft), 950, 41);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6d4';
  ctx.fillText('SCORE', 1080, 20);
  ctx.fillStyle = '#ffd878';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`${game.score}`, 1080, 40);

  // Ship's log, bottom left: what was found.
  ctx.fillStyle = 'rgba(8, 14, 26, 0.72)';
  roundRect(ctx, 12, VIEW_H - 178, 430, 166, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 190, 230, 0.25)';
  ctx.stroke();
  ctx.fillStyle = '#ffd878';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('SHIP’S LOG', 26, VIEW_H - 156);
  ctx.font = '12px system-ui, sans-serif';
  const lines = game.log.entries;
  if (lines.length === 0) {
    ctx.fillStyle = '#9fb6d4';
    ctx.fillText('No discoveries yet. Fly to a world and press E to scan.', 26, VIEW_H - 132);
  }
  lines.slice(0, 5).forEach((e, i) => {
    ctx.fillStyle = e.kind === 'discovery' ? '#bfe8c8' : e.kind === 'warn' ? '#ffb3a8' : '#c9d8ec';
    ctx.fillText(`› ${e.text}`, 26, VIEW_H - 132 + i * 20, 400);
  });

  // Controls, bottom right.
  ctx.fillStyle = 'rgba(8, 14, 26, 0.6)';
  roundRect(ctx, VIEW_W - 372, VIEW_H - 66, 360, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#c9d8ec';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust · Click a world — autopilot', VIEW_W - 360, VIEW_H - 44);
  ctx.fillText('E — scan when in range · P — pause · M — mute', VIEW_W - 360, VIEW_H - 24);

  // Scan hint when a world is in range.
  const target = game.scannable;
  if (target && !survey.scanning) {
    ctx.fillStyle = 'rgba(8, 14, 26, 0.8)';
    const msg = `Press E to scan ${target.name}`;
    ctx.font = '700 14px system-ui, sans-serif';
    const w = ctx.measureText(msg).width + 28;
    roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 220, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#bfeaff';
    ctx.textAlign = 'center';
    ctx.fillText(msg, VIEW_W / 2, VIEW_H - 198);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawMinimap(ctx, game) {
  const { world, ship } = game;
  const mw = 190; const mh = 150;
  const x0 = VIEW_W - mw - 12; const y0 = 66;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(8, 14, 26, 0.66)';
  roundRect(ctx, x0, y0, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 190, 230, 0.3)';
  ctx.stroke();
  const sx = (x) => x0 + ((x + 1700) / 3400) * mw;
  const sy = (y) => y0 + ((y + 1500) / 3000) * mh;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx(STAR.x), sy(STAR.y), 5, 0, Math.PI * 2);
  ctx.fill();
  for (const w of world.worlds) {
    ctx.fillStyle = w.surveyed ? '#7fd4a8' : '#e8f0ff';
    ctx.beginPath();
    ctx.arc(sx(w.x), sy(w.y), w.surveyed ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9fc6e8';
  ctx.beginPath();
  ctx.arc(sx(world.home.x), sy(world.home.y), 4, 0, Math.PI * 2);
  ctx.fill();
  if (world.choir.revealed) {
    ctx.fillStyle = '#c9a2ff';
    ctx.beginPath();
    ctx.arc(sx(world.choir.x), sy(world.choir.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd878';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 216, 120, 0.7)';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fb6d4';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText('THE REACH', x0 + 8, y0 + 14);
  ctx.restore();
}

function drawTitle(ctx, t) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(4, 8, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd878';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('E X P E D I T I O N   7', VIEW_W / 2, 218);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SURVEY', VIEW_W / 2, 292);
  ctx.fillStyle = '#bfeaff';
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('Chart the Veridia Reach before the star flares.', VIEW_W / 2, 332);
  ctx.fillStyle = '#c9d8ec';
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText('Six worlds. One derelict. A signal with no sender. Fuel is finite —', VIEW_W / 2, 372);
  ctx.fillText('choose your route, scan what you find, and bring the chart home.', VIEW_W / 2, 394);
  const pulse = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.fillStyle = `rgba(255, 216, 120, ${pulse})`;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 452);
  ctx.fillStyle = '#9fb6d4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to thrust · click a world for autopilot · E to scan · P to pause', VIEW_W / 2, 500);
  ctx.restore();
}

function drawEnd(ctx, game) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(4, 8, 16, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = game.end.win ? '#9fe8b0' : '#ffb3a8';
  ctx.font = '700 46px system-ui, sans-serif';
  ctx.fillText(game.end.title, VIEW_W / 2, 250);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText(game.end.line, VIEW_W / 2, 292);
  ctx.fillStyle = '#ffd878';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${game.score}`, VIEW_W / 2, 352);
  ctx.fillStyle = '#c9d8ec';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(
    `Worlds charted ${surveyedCount(game.world)} / ${game.world.worlds.length}   ·   Data ${game.survey.data}   ·   Samples ${game.survey.samples}${game.world.choir.surveyed ? '   ·   The Choir heard' : ''}`,
    VIEW_W / 2, 396,
  );
  ctx.fillStyle = '#9fb6d4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', VIEW_W / 2, 448);
  ctx.restore();
}

// One frame. `game` carries world, ship, survey, log, score and phase.
export function render(ctx, game, t) {
  const { world, ship } = game;
  const scale = Math.min(ctx.canvas.width / VIEW_W, ctx.canvas.height / VIEW_H);
  const ox = (ctx.canvas.width - VIEW_W * scale) / 2;
  const oy = (ctx.canvas.height - VIEW_H * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(-ox / scale, -oy / scale, ctx.canvas.width / scale, ctx.canvas.height / scale);

  const cam = { x: ship.x - VIEW_W / 2, y: ship.y - VIEW_H / 2 };
  // The camera never shows past the edge of the Reach.
  cam.x = Math.max(-1700, Math.min(1700 - VIEW_W + 3400 - 1700, cam.x));
  cam.y = Math.max(-1500, Math.min(1500, cam.y));

  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawNebula(ctx, cam);
  drawStarfield(ctx, world, cam, t);
  drawStar(ctx);
  drawAsteroids(ctx, world);
  drawHome(ctx, world.home, ship, t);
  for (const w of world.worlds) {
    const highlighted = game.scannable === w;
    drawWorld(ctx, w, t, highlighted);
  }
  if (world.cacheRevealed && !world.cacheClaimed) {
    const c = world.worlds.find((w) => w.id === 'cinder');
    ctx.fillStyle = '#ffd878';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⬢ FUEL CACHE', c.x, c.y - c.r - 26);
  }
  drawChoir(ctx, world.choir, t);
  drawShip(ctx, ship, t);
  drawScanRing(ctx, game.survey, t);
  ctx.restore();

  drawMinimap(ctx, game);
  drawHud(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, t);
  if (game.phase === 'end') drawEnd(ctx, game);
  if (game.paused && game.phase === 'playing') {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(4, 8, 16, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#f2f7ff';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.restore();
  }
}
