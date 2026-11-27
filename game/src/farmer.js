// The farmer: Gus. He chases from behind, throws carving knives when he
// gets close, and searches the haystacks when the turkey hides. His gap to
// the turkey is the run's real health bar.

import { GROUND_Y } from './art.js';

export function createFarmer() {
  return {
    x: -40,
    gap: 300, // pixels behind the turkey; 0 means caught
    runPhase: 0,
    throwTimer: 2.2,
    searching: 0,
    mood: 'chasing', // chasing | searching | celebrating
  };
}

// The farmer closes in after every hit and drifts back while the turkey runs clean.
export function updateFarmer(f, dt, speed, turkeyDucking, turkeyHidden) {
  f.runPhase += dt * 12;
  if (turkeyHidden) {
    // The turkey is ducking behind a hay bale: Gus stops and searches.
    f.searching = Math.max(f.searching, 1.4);
    f.mood = 'searching';
  } else if (f.searching > 0) {
    f.searching -= dt;
    if (f.searching <= 0) f.mood = 'chasing';
  }
  if (f.mood === 'chasing') {
    f.gap = Math.min(320, f.gap + 7 * dt);
  }
  f.throwTimer -= dt;
  f.x = 230 - f.gap;
  return f;
}

// Gus throws a knife when he is close enough and his arm is ready.
export function farmerWantsThrow(f) {
  if (f.mood !== 'chasing') return false;
  if (f.gap > 230) return false;
  if (f.throwTimer > 0) return false;
  f.throwTimer = 2.4 + Math.random() * 0.9;
  return true;
}

export function farmerClosesIn(f, amount) {
  f.gap = Math.max(0, f.gap - amount);
}

// Draw Gus at his feet position, facing right, mid-stride.
export function drawFarmer(ctx, f, time) {
  const x = f.x;
  const y = GROUND_Y;
  const swing = Math.sin(f.runPhase) * 9;
  ctx.save();
  ctx.translate(x, y);

  if (f.mood === 'searching') {
    // Bent over, peering into a hay bale, hat tipped.
    ctx.rotate(-0.12);
  }

  // Legs: blue overalls, running.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();

  // Body: red plaid shirt.
  ctx.fillStyle = '#b8302a';
  ctx.beginPath();
  ctx.roundRect(-20, -96, 44, 48, 8);
  ctx.fill();
  ctx.strokeStyle = '#7d1f1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -78);
  ctx.lineTo(24, -78);
  ctx.moveTo(-20, -62);
  ctx.lineTo(24, -62);
  ctx.moveTo(2, -96);
  ctx.lineTo(2, -48);
  ctx.stroke();

  // Overalls straps.
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-12, -96, 7, 26);
  ctx.fillRect(8, -96, 7, 26);

  // Arm pumping, one hand holding a carving knife.
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(18, -88);
  ctx.lineTo(30 + swing * 0.4, -66);
  ctx.stroke();
  // Knife in hand.
  ctx.save();
  ctx.translate(30 + swing * 0.4, -66);
  ctx.rotate(0.7);
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(22, -4);
  ctx.lineTo(26, 0);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-10, -3, 10, 6);
  ctx.restore();

  // Head with beard and straw hat.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(4, -112, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(6, -100, 13, 8, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#1d1210';
  ctx.beginPath();
  ctx.arc(10, -115, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(4, -124, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -128, 13, 8, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(4, -124, 24, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Angry eyebrows when close.
  if (f.gap < 150) {
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, -120);
    ctx.lineTo(14, -117);
    ctx.stroke();
  }

  ctx.restore();

  // "!" alert bubble when he is about to throw.
  if (f.throwTimer < 0.45 && f.mood === 'chasing') {
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 4, y - 168, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d23b2e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x + 4, y - 167);
    ctx.restore();
  }
}
