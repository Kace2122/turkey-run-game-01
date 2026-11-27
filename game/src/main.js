// Gobble Run — A Thanksgiving Getaway.
// Tammy the turkey escapes the farm: outrun Gus the farmer, jump the ovens
// and fences, duck the carving knives, gobble the corn, and reach the forest
// 1500 metres away before dinner. States: title -> playing -> caught/escaped.

import { VIEW_W, VIEW_H, GROUND_Y, drawSun, drawCloud, drawHills, drawGround, drawFence, drawHayBale, drawPumpkin } from './art.js';
import { createTurkey, updateTurkey, drawTurkey, turkeyJump, turkeyDuck, turkeyHitbox } from './turkey.js';
import { createFarmer, updateFarmer, drawFarmer, farmerWantsThrow, farmerClosesIn } from './farmer.js';
import { createHazardField, updateHazards, throwKnife, hazardHitbox, overlaps, drawHazard } from './hazards.js';
import { stageAt, stageIndexAt, speedAt, escapeProgress, ESCAPE_DISTANCE } from './stages.js';
import { makeRng } from './rng.js';
import { createAudio, playGobble, playJump, playCorn, playThud, playKnife, playCaught, playEscaped, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // title | run | kitchen | caught | escaped (screenshot hook)
const SEED = Number(params.get('seed') ?? '20261127');

const audio = createAudio();
const rng = makeRng(SEED);

const game = {
  state: 'title', // title | playing | paused | caught | escaped
  time: 0,
  distance: 0,
  score: 0,
  lives: 3,
  best: 0,
  turkey: createTurkey(),
  farmer: createFarmer(),
  field: createHazardField(rng),
  clouds: [
    { x: 120, y: 90, s: 1.0, v: 8 },
    { x: 520, y: 60, s: 0.7, v: 12 },
    { x: 900, y: 130, s: 1.2, v: 6 },
    { x: 1150, y: 70, s: 0.8, v: 10 },
  ],
  scenery: [],
  message: '',
  messageTimer: 0,
  shake: 0,
  flash: 0,
};

function resetRun() {
  game.distance = 0;
  game.score = 0;
  game.lives = 3;
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.field = createHazardField(makeRng(SEED + Math.floor(Math.random() * 100000)));
  game.message = '';
  game.messageTimer = 0;
  game.shake = 0;
  game.flash = 0;
}

function startRun() {
  resetRun();
  game.state = 'playing';
  playGobble(audio);
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  game.best = Math.max(game.best, game.score);
  if (escaped) playEscaped(audio);
  else playCaught(audio);
}

function showMessage(text, seconds) {
  game.message = text;
  game.messageTimer = seconds;
}

// --- scenery: fences, hay bales and pumpkins drifting past ---

function spawnScenery() {
  const r = Math.random();
  if (r < 0.4) game.scenery.push({ kind: 'fence', x: VIEW_W + 40, w: 90 });
  else if (r < 0.7) game.scenery.push({ kind: 'hay', x: VIEW_W + 40, w: 60 });
  else game.scenery.push({ kind: 'pumpkin', x: VIEW_W + 40, w: 50 });
}

// --- update ---

function update(dt) {
  game.time += dt;
  if (game.messageTimer > 0) game.messageTimer -= dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);
  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2);

  for (const c of game.clouds) {
    c.x -= c.v * dt;
    if (c.x < -120) {
      c.x = VIEW_W + 120;
      c.y = 40 + Math.random() * 140;
    }
  }

  if (game.state !== 'playing') return;

  const speed = speedAt(game.distance);
  game.distance += (speed * dt) / 28; // ~28 px per metre
  game.score += speed * dt * 0.02;

  updateTurkey(game.turkey, dt, true);

  // Is the turkey hiding behind a hay bale?
  const tb = turkeyHitbox(game.turkey);
  let hidden = false;
  for (const it of game.field.items) {
    if (it.kind === 'hay' && game.turkey.ducking && overlaps(tb, hazardHitbox(it))) hidden = true;
  }
  updateFarmer(game.farmer, dt, speed, game.turkey.ducking, hidden);
  if (hidden && game.messageTimer <= 0) showMessage('Hidden! Gus is searching...', 1.2);

  updateHazards(game.field, dt, speed, stageIndexAt(game.distance));

  if (farmerWantsThrow(game.farmer)) {
    const high = Math.random() < 0.5;
    throwKnife(game.field, game.farmer.x, GROUND_Y, high);
    playKnife(audio);
    showMessage(high ? 'Knife overhead — DUCK!' : 'Knife low — JUMP!', 0.9);
  }

  // Scenery drift.
  if (Math.random() < dt * 0.5) spawnScenery();
  for (const s of game.scenery) s.x -= speed * dt * 0.9;
  game.scenery = game.scenery.filter((s) => s.x > -140);

  // Collisions.
  for (const it of game.field.items) {
    if (it.passed) continue;
    const hb = hazardHitbox(it);
    if (it.kind === 'corn') {
      if (overlaps(tb, { x: it.x, y: it.y - 20, w: 30, h: 40 })) {
        it.passed = true;
        game.score += it.golden ? 50 : 10;
        playCorn(audio);
      }
      continue;
    }
    if (it.kind === 'hay') continue;
    if (overlaps(tb, hb)) {
      it.passed = true;
      game.lives -= 1;
      game.turkey.invulnerable = 1.4;
      farmerClosesIn(game.farmer, 95);
      game.shake = 10;
      game.flash = 0.7;
      playThud(audio);
      if (game.lives <= 0) {
        endRun(false);
        return;
      }
      showMessage(game.lives === 2 ? 'Ouch! Gus is gaining!' : 'One hit left — RUN!', 1.4);
    }
  }

  // The farmer catches the turkey when the gap closes.
  if (game.farmer.gap <= 0) {
    endRun(false);
    return;
  }

  // Freedom!
  if (game.distance >= ESCAPE_DISTANCE) {
    endRun(true);
  }
}

// --- drawing ---

function drawBackground(stage, offset) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 1);
  drawSun(ctx, 1080, 96, 42);
  for (const c of game.clouds) drawCloud(ctx, c.x, c.y, c.s);
  drawHills(ctx, stage.hillFar, offset * 0.3, GROUND_Y - 40, 26);
  drawHills(ctx, stage.hillNear, offset * 0.6, GROUND_Y - 8, 18);
}

function drawScenery(offset) {
  for (const s of game.scenery) {
    if (s.kind === 'fence') drawFence(ctx, s.x, GROUND_Y + 2, s.w, 52);
    else if (s.kind === 'hay') drawHayBale(ctx, s.x, GROUND_Y - 26, 26);
    else drawPumpkin(ctx, s.x, GROUND_Y - 16, 18);
  }
}

function drawHud() {
  const stage = stageAt(game.distance);
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(43, 26, 18, 0.82)';
  ctx.beginPath();
  ctx.roundRect(16, 14, 560, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${Math.floor(game.score)}`, 32, 42);
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(`${Math.floor(game.distance)} m`, 220, 42);
  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < game.lives ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
    const x = 360 + i * 34;
    const y = 42;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 4);
    ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
    ctx.fill();
  }
  // Stage badge.
  ctx.fillStyle = 'rgba(43, 26, 18, 0.82)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 236, 14, 220, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(stage.name, VIEW_W - 126, 42);
  // Escape progress bar.
  const prog = escapeProgress(game.distance);
  ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
  ctx.beginPath();
  ctx.roundRect(16, 78, 420, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7fbf3f';
  ctx.beginPath();
  ctx.roundRect(16, 78, Math.max(14, 420 * prog), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ESCAPE — reach the forest!', 446, 86);
  // Farmer proximity warning.
  if (game.farmer.gap < 130) {
    const pulse = 0.6 + Math.sin(game.time * 10) * 0.4;
    ctx.fillStyle = `rgba(210, 59, 46, ${pulse})`;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GUS IS RIGHT BEHIND YOU!', VIEW_W / 2, 132);
  }
  // Toast message.
  if (game.messageTimer > 0) {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.85)';
    const w = ctx.measureText(game.message).width + 36;
    ctx.beginPath();
    ctx.roundRect((VIEW_W - w) / 2, 150, w, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, VIEW_W / 2, 171);
  }
  ctx.restore();
}

function drawTitle() {
  ctx.save();
  // Big title card.
  ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.fillText('GOBBLE RUN', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('A Thanksgiving Getaway', VIEW_W / 2, 244);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Tammy the turkey is on the menu tonight — unless she outruns Gus,', VIEW_W / 2, 300);
  ctx.fillText('dodges the oven and the carving knives, and reaches the forest 1500 m away.', VIEW_W / 2, 332);
  // Start button.
  const pulse = 1 + Math.sin(game.time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 430);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.roundRect(-190, -34, 380, 68, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('▶  START THE ESCAPE', 0, 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('SPACE / ↑ jump   ·   ↓ duck behind hay bales   ·   gobble corn for points', VIEW_W / 2, 530);
  ctx.fillText('Ovens and fences: jump them. Knives overhead: duck. Knives low: jump.', VIEW_W / 2, 560);
  if (game.best > 0) {
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`Best score: ${Math.floor(game.best)}`, VIEW_W / 2, 606);
  }
  ctx.restore();
}

function drawEnd(escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(20, 60, 25, 0.62)' : 'rgba(60, 16, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16;
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(
    escaped
      ? 'Tammy reached the forest — no turkey dinner tonight!'
      : 'Gus got his turkey... better luck next Thanksgiving.',
    VIEW_W / 2,
    268,
  );
  ctx.fillStyle = '#fff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`Distance: ${Math.floor(game.distance)} m    ·    Score: ${Math.floor(game.score)}`, VIEW_W / 2, 330);
  ctx.fillText(`Best score: ${Math.floor(game.best)}`, VIEW_W / 2, 366);
  const pulse = 1 + Math.sin(game.time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 460);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.roundRect(-160, -32, 320, 64, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('↻  RUN AGAIN', 0, 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click to run again', VIEW_W / 2, 560);
  ctx.restore();
}

function draw() {
  const stage = stageAt(game.distance);
  const offset = game.distance * 28;
  ctx.save();
  if (game.shake > 0) ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  drawBackground(stage, offset);
  drawScenery(offset);
  drawGround(ctx, stage.ground, stage.groundDark, offset);
  for (const it of game.field.items) drawHazard(ctx, it, game.time);
  if (game.state !== 'title') {
    drawFarmer(ctx, game.farmer, game.time);
    drawTurkey(ctx, game.turkey, game.time);
  } else {
    // Title screen: the turkey poses at centre stage, Gus lurking left.
    const pose = { ...game.turkey, x: 560, y: GROUND_Y, runPhase: 0 };
    drawTurkey(ctx, pose, game.time);
    const lurking = { ...game.farmer, x: 150, gap: 260, mood: 'chasing', throwTimer: 99, runPhase: 0 };
    drawFarmer(ctx, lurking, game.time);
  }
  if (game.state === 'playing' || game.state === 'paused') drawHud();
  if (game.state === 'paused') {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Press P to keep running', VIEW_W / 2, VIEW_H / 2 + 48);
  }
  if (game.state === 'title') drawTitle();
  if (game.state === 'caught') drawEnd(false);
  if (game.state === 'escaped') drawEnd(true);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(210, 59, 46, ${game.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}

// --- screenshot hook: compose a fixed scene for ?shot= ---
// Real renders of the game's own code, posed for the screenshots.

function applyShot(name) {
  if (name === 'title') {
    game.state = 'title';
    return;
  }
  if (name === 'run') {
    game.state = 'playing';
    game.distance = 120;
    game.score = 340;
    game.field.items = [
      { kind: 'corn', x: 620, y: GROUND_Y - 96, w: 30, h: 30, passed: false, golden: false },
      { kind: 'corn', x: 672, y: GROUND_Y - 54, w: 30, h: 30, passed: false, golden: false },
      { kind: 'corn', x: 724, y: GROUND_Y - 96, w: 30, h: 30, passed: false, golden: true },
      { kind: 'fence', x: 880, y: GROUND_Y, w: 56, h: 58, passed: false },
      { kind: 'oven', x: 1060, y: GROUND_Y, w: 74, h: 96, passed: false },
    ];
    game.farmer.gap = 170;
    game.scenery = [
      { kind: 'fence', x: 420, w: 90 },
      { kind: 'hay', x: 1180, w: 60 },
    ];
    return;
  }
  if (name === 'kitchen') {
    game.state = 'playing';
    game.distance = 980;
    game.score = 2150;
    game.lives = 2;
    game.field.items = [
      { kind: 'oven', x: 700, y: GROUND_Y, w: 74, h: 96, passed: false },
      { kind: 'oven', x: 980, y: GROUND_Y, w: 74, h: 96, passed: false },
      { kind: 'knife', x: 950, y: GROUND_Y - 150, w: 46, h: 12, vx: -620, vy: -160, high: true, spin: 1.2, passed: false },
      { kind: 'corn', x: 830, y: GROUND_Y - 96, w: 30, h: 30, passed: false, golden: true },
    ];
    game.farmer.gap = 120;
    showMessage('Knife overhead — DUCK!', 99);
    return;
  }
  if (name === 'caught') {
    game.state = 'caught';
    game.distance = 640;
    game.score = 1280;
    game.best = 1280;
    game.lives = 0;
    game.farmer.gap = 45; // Gus right on the turkey's tail, visible beside it
    game.farmer.x = 230 - 45;
    return;
  }
  if (name === 'escaped') {
    game.state = 'escaped';
    game.distance = ESCAPE_DISTANCE;
    game.score = 4860;
    game.best = 4860;
    return;
  }
}

// --- input ---

function pressJump() {
  if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') {
    startRun();
    return;
  }
  if (game.state === 'playing') {
    if (turkeyJump(game.turkey)) playJump(audio);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    pressJump();
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    turkeyDuck(game.turkey, true);
  } else if (e.code === 'KeyM') {
    const muted = toggleMute(audio);
    showMessage(muted ? 'Sound off' : 'Sound on', 1);
  } else if (e.code === 'KeyP') {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') turkeyDuck(game.turkey, false);
});
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  pressJump();
});

// --- main loop ---

let last = performance.now();
let shotFrames = SHOT ? 30 : 0; // posed screenshots: simulate half a second, then freeze the scene
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (SHOT) {
    if (shotFrames > 0) {
      update(1 / 60);
      shotFrames--;
    }
  } else {
    update(dt);
  }
  draw();
  requestAnimationFrame(frame);
}

if (SHOT) {
  applyShot(SHOT);
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none'; // keep screenshots clean
}
// Play-test hook, only with ?debug=1: expose the live game state for driving.
if (params.get('debug')) window.__gobble = game;
requestAnimationFrame(frame);
