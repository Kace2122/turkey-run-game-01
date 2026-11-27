// Hazards and pickups: ovens to jump, carving knives to dodge, fences to
// clear, hay bales to hide behind, and corn to gobble for points.
// Spawning uses the seeded rng so a run can be replayed exactly.

import { GROUND_Y } from './art.js';
import { range } from './rng.js';

export function createHazardField(rng) {
  return { rng, items: [], spawnTimer: 1.1, distance: 0 };
}

function spawnPattern(field, stage, speed) {
  const r = field.rng;
  const roll = r();
  const x = 1280 + 80;
  if (roll < 0.30) {
    // An oven: tall, jump it.
    field.items.push({ kind: 'oven', x, y: GROUND_Y, w: 74, h: 96, passed: false });
  } else if (roll < 0.52) {
    // A fence: low, jump it.
    field.items.push({ kind: 'fence', x, y: GROUND_Y, w: 56, h: 58, passed: false });
  } else if (roll < 0.66) {
    // A hay bale: duck behind it and the farmer loses you.
    field.items.push({ kind: 'hay', x, y: GROUND_Y, w: 64, h: 64, passed: false });
  } else if (roll < 0.82) {
    // A line of corn to gobble.
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      field.items.push({ kind: 'corn', x: x + i * 52, y: GROUND_Y - (i % 2 === 0 ? 96 : 54), w: 30, h: 30, passed: false, golden: r() < 0.12 });
    }
  } else {
    // Oven plus fence: a double jump.
    field.items.push({ kind: 'oven', x, y: GROUND_Y, w: 74, h: 96, passed: false });
    field.items.push({ kind: 'fence', x: x + 130, y: GROUND_Y, w: 56, h: 58, passed: false });
  }
  const base = Math.max(0.62, 1.15 - stage * 0.09 - speed * 0.0004);
  field.spawnTimer = range(r, base, base + 0.55);
}

// A carving knife thrown by the farmer: flies at head height (duck!) or
// skims the ground (jump!). Its height is telegraphed by its arc.
export function throwKnife(field, fromX, fromY, high) {
  field.items.push({
    kind: 'knife',
    x: fromX + 40,
    y: fromY - 66,
    w: 46,
    h: 12,
    vx: -620,
    vy: high ? -160 : 60,
    high,
    spin: 0,
    passed: false,
  });
}

export function updateHazards(field, dt, speed, stage) {
  field.spawnTimer -= dt;
  if (field.spawnTimer <= 0) spawnPattern(field, stage, speed);
  for (const it of field.items) {
    it.x -= speed * dt;
    if (it.kind === 'knife') {
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.vy += 900 * dt;
      it.spin += dt * 14;
      if (it.y > GROUND_Y - 8) {
        it.y = GROUND_Y - 8;
        it.vy = -Math.abs(it.vy) * 0.45;
      }
    }
  }
  field.items = field.items.filter((it) => it.x > -160);
}

// AABB overlap test.
export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function hazardHitbox(it) {
  if (it.kind === 'oven') return { x: it.x + 6, y: it.y - it.h, w: it.w - 12, h: it.h };
  if (it.kind === 'fence') return { x: it.x + 4, y: it.y - it.h, w: it.w - 8, h: it.h };
  if (it.kind === 'hay') return { x: it.x + 4, y: it.y - it.h, w: it.w - 8, h: it.h };
  if (it.kind === 'knife') return { x: it.x - 6, y: it.y - 6, w: it.w + 12, h: it.h + 12 };
  return { x: it.x, y: it.y - it.h, w: it.w, h: it.h };
}

// --- drawing ---

function drawOven(ctx, it, time) {
  ctx.save();
  ctx.translate(it.x, it.y);
  // Body.
  ctx.fillStyle = '#3d3d46';
  ctx.beginPath();
  ctx.roundRect(0, -it.h, it.w, it.h, 6);
  ctx.fill();
  ctx.fillStyle = '#565664';
  ctx.fillRect(4, -it.h + 4, it.w - 8, 18);
  // Door window with fire inside.
  const flicker = 0.75 + Math.sin(time * 9 + it.x) * 0.25;
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 30, 0.95)`;
  ctx.beginPath();
  ctx.roundRect(12, -it.h + 34, it.w - 24, 34, 4);
  ctx.fill();
  ctx.fillStyle = '#ff5a1f';
  ctx.beginPath();
  ctx.moveTo(18, -it.h + 62);
  ctx.quadraticCurveTo(26, -it.h + 44, 34, -it.h + 62);
  ctx.quadraticCurveTo(44, -it.h + 46, 54, -it.h + 62);
  ctx.closePath();
  ctx.fill();
  // Chimney and heat shimmer.
  ctx.fillStyle = '#2c2c33';
  ctx.fillRect(it.w - 24, -it.h - 22, 16, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(it.w - 16, -it.h - 34, 8, 5 + Math.sin(time * 6) * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // "HOT!" sign.
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', it.w / 2, -it.h + 16);
  ctx.restore();
}

function drawKnife(ctx, it) {
  ctx.save();
  ctx.translate(it.x + it.w / 2, it.y);
  ctx.rotate(it.spin);
  ctx.fillStyle = '#dfe3ea';
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.lineTo(14, -6);
  ctx.lineTo(24, 0);
  ctx.lineTo(14, 6);
  ctx.lineTo(-22, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa0ad';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-34, -4, 12, 8);
  ctx.restore();
}

export function drawHazard(ctx, it, time) {
  if (it.kind === 'oven') return drawOven(ctx, it, time);
  if (it.kind === 'knife') return drawKnife(ctx, it);
  if (it.kind === 'fence') {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, -it.h, 10, it.h);
    ctx.fillRect(it.w - 10, -it.h, 10, it.h);
    ctx.fillStyle = '#a9743c';
    ctx.fillRect(0, -it.h + 10, it.w, 9);
    ctx.fillRect(0, -it.h + 30, it.w, 9);
    ctx.restore();
    return;
  }
  if (it.kind === 'hay') {
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y - it.h / 2);
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98f2d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (it.kind === 'corn') {
    ctx.save();
    ctx.translate(it.x + 15, it.y + Math.sin(time * 5 + it.x) * 3);
    if (it.golden) {
      ctx.fillStyle = 'rgba(255, 215, 80, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = it.golden ? '#ffe066' : '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 17, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = it.golden ? '#e8a90c' : '#f2b705';
    for (let row = -11; row <= 11; row += 6) {
      ctx.fillRect(-7, row, 14, 2);
    }
    ctx.fillStyle = '#7fae3f';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.quadraticCurveTo(-14, 24, -6, 30);
    ctx.quadraticCurveTo(-2, 22, -6, 12);
    ctx.fill();
    ctx.restore();
  }
}
