// The player: Tammy the turkey. Runs, jumps, ducks and gobbles.
// Physics live here; drawing lives here too, so the bird reads at a glance.

import { GROUND_Y } from './art.js';

export const TURKEY_X = 230;

export function createTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y,
    vy: 0,
    ducking: false,
    onGround: true,
    runPhase: 0,
    squash: 0,
    invulnerable: 0,
  };
}

// Hitbox: tall while running, short while ducking.
export function turkeyHitbox(t) {
  if (t.ducking && t.onGround) return { x: t.x - 26, y: t.y - 34, w: 58, h: 34 };
  return { x: t.x - 24, y: t.y - 62, w: 52, h: 62 };
}

export function turkeyJump(t) {
  if (!t.onGround) return false;
  t.vy = -760;
  t.onGround = false;
  t.ducking = false;
  return true;
}

export function turkeyDuck(t, down) {
  t.ducking = down && t.onGround;
}

export function updateTurkey(t, dt, running) {
  if (running) t.runPhase += dt * 14;
  if (!t.onGround) {
    t.vy += 2400 * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
      t.squash = 1;
    }
  }
  if (t.squash > 0) t.squash = Math.max(0, t.squash - dt * 5);
  if (t.invulnerable > 0) t.invulnerable -= dt;
}

// Draw the turkey at its feet position (t.x, t.y), facing right.
export function drawTurkey(ctx, t, time) {
  const bob = Math.sin(t.runPhase) * (t.onGround ? 3 : 0);
  const squashY = 1 - t.squash * 0.18;
  const squashX = 1 + t.squash * 0.18;
  ctx.save();
  ctx.translate(t.x, t.y + bob * 0.4);
  ctx.scale(squashX, squashY);
  if (t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;

  // Tail feathers, fanned.
  ctx.fillStyle = '#8a4b1f';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-26, -46);
    ctx.rotate(i * 0.34 - 0.15);
    ctx.beginPath();
    ctx.ellipse(0, -20, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#c98a2e' : '#8a4b1f';
    ctx.beginPath();
    ctx.ellipse(0, -20, 5, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a4b1f';
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(0, -34, 30, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9c6228';
  ctx.beginPath();
  ctx.ellipse(2, -30, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  const flap = t.onGround ? Math.sin(t.runPhase) * 6 : -14;
  ctx.fillStyle = '#5f3a17';
  ctx.beginPath();
  ctx.ellipse(-4, -34 + flap * 0.4, 18, 11, -0.3 + flap * 0.01, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(24, -62, 9, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a34c';
  ctx.beginPath();
  ctx.arc(28, -78, 13, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.moveTo(38, -80);
  ctx.lineTo(50, -76);
  ctx.lineTo(38, -72);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(38, -68, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1d1210';
  ctx.beginPath();
  ctx.arc(31, -81, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(32, -82, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  ctx.strokeStyle = '#f2a541';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legSwing = t.onGround ? Math.sin(t.runPhase) * 10 : 6;
  ctx.beginPath();
  ctx.moveTo(-8, -12);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -12);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  ctx.restore();
}
