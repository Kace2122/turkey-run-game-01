// Shared canvas drawing: skies, ground and scenery for every stage.
// All art is drawn with paths — the game ships no image files.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;

// Draw a soft sun with rays.
export function drawSun(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 214, 120, 0.35)';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One puffy cloud, drifting slowly.
export function drawCloud(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
  ctx.beginPath();
  ctx.arc(x, y, 26 * s, 0, Math.PI * 2);
  ctx.arc(x + 30 * s, y + 6 * s, 20 * s, 0, Math.PI * 2);
  ctx.arc(x - 30 * s, y + 8 * s, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 8 * s, y - 14 * s, 18 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Rolling hills on the horizon.
export function drawHills(ctx, color, offset, baseY, amp) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = baseY - Math.sin((x + offset) * 0.004) * amp - Math.sin((x + offset) * 0.011) * amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// The dirt track the turkey runs on, with tufts and pebbles.
export function drawGround(ctx, color, dark, offset) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = dark;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let x = -((offset % 90) + 90); x < VIEW_W + 90; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 34);
    ctx.lineTo(x + 18, GROUND_Y + 30);
    ctx.lineTo(x + 36, GROUND_Y + 36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 60, GROUND_Y + 66, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fill();
  }
  ctx.restore();
}

// A wooden fence post pair with two rails.
export function drawFence(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y - h, 12, h);
  ctx.fillRect(x + w - 12, y - h, 12, h);
  ctx.fillStyle = '#a9743c';
  ctx.fillRect(x, y - h + 12, w, 10);
  ctx.fillRect(x, y - h + 34, w, 10);
  ctx.fillStyle = '#6e451f';
  ctx.fillRect(x, y - h, 12, 5);
  ctx.fillRect(x + w - 12, y - h, 12, 5);
  ctx.restore();
}

// A round hay bale with swirl lines.
export function drawHayBale(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98f2d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.33, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// A pumpkin: ribbed orange squash with a stem.
export function drawPumpkin(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e07b28';
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85e14';
  ctx.lineWidth = 2;
  for (const dx of [-r * 0.45, 0, r * 0.45]) {
    ctx.beginPath();
    ctx.ellipse(dx, 0, r * 0.28, r * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5d7a2a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.8);
  ctx.quadraticCurveTo(4, -r * 1.15, 12, -r * 1.2);
  ctx.stroke();
  ctx.restore();
}

// A corn cob: yellow kernels with a green husk.
export function drawCorn(ctx, x, y, s, bob) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 3);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#7fae3f';
  ctx.beginPath();
  ctx.moveTo(-8 * s, 14 * s);
  ctx.quadraticCurveTo(-20 * s, 26 * s, -10 * s, 34 * s);
  ctx.quadraticCurveTo(-4 * s, 26 * s, -8 * s, 14 * s);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8 * s, 14 * s);
  ctx.quadraticCurveTo(20 * s, 26 * s, 10 * s, 34 * s);
  ctx.quadraticCurveTo(4 * s, 26 * s, 8 * s, 14 * s);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  for (let row = -14; row <= 14; row += 7) {
    ctx.fillRect(-8 * s, row * s, 16 * s, 2.4 * s);
  }
  ctx.restore();
}
