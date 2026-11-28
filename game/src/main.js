// Gobble Run — the game loop and state machine. One job: own the
// states (title / playing / paused / caught / escaped), the score and
// distance, collisions, and the ?shot= scenes used for screenshots.
import { VIEW, START_LIVES, DIFFICULTY } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createTurkey } from './turkey.js';
import { createFarmer, FARMER_MOODS } from './farmer.js';
import { createHazards } from './hazards.js';
import { createObstacles, createPickups, zoneAt, zoneIndexAt, gateOpen } from './world.js';
import { drawScene } from './render.js';

const BEST_KEY = 'gobble-run-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode: the best score just lives for this session.
  }
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();

  const game = {
    state: 'title', // title | playing | paused | caught | escaped
    score: 0,
    distance: 0,
    lives: START_LIVES,
    best: loadBest(),
    zoneName: 'Farmyard',
    warning: null,
    obstacles: createObstacles(),
    pickups: createPickups(),
    hazards: createHazards(),
    turkey: createTurkey(),
    farmer: createFarmer(),
    zoneIndex: 0,
    time: 0,
    shotReady: false,
  };

  function resetRun() {
    game.score = 0;
    game.distance = 0;
    game.lives = START_LIVES;
    game.warning = null;
    game.zoneIndex = 0;
    game.pickups = createPickups();
    game.hazards = createHazards();
    game.turkey.reset();
    game.farmer.reset();
  }

  function startRun() {
    resetRun();
    game.state = 'playing';
    audio.sfx.unlock();
    audio.sfx.gobble();
    audio.startMusic();
  }

  function endRun(escaped) {
    game.state = escaped ? 'escaped' : 'caught';
    if (game.score > game.best) {
      game.best = game.score;
      saveBest(game.best);
    }
    audio.stopMusic();
    if (escaped) audio.sfx.escaped();
    else audio.sfx.caught();
  }

  function hurtTurkey(reason) {
    if (game.turkey.isInvulnerable(game.time)) return;
    game.lives -= 1;
    game.turkey.hurt(game.time);
    audio.sfx.hurt();
    game.warning = reason;
    window.setTimeout(() => { if (game.warning === reason) game.warning = null; }, 1200);
    if (game.lives <= 0) endRun(false);
  }

  function updatePlaying(dt) {
    const speed = game.turkey.update(dt, input, game.obstacles, game.time);
    game.distance += (speed / 300) * dt * 4.2; // metres run
    game.score += Math.floor((speed / 300) * dt * 2);
    game.zoneName = zoneAt(game.distance).name;
    const zi = zoneIndexAt(game.distance);
    if (zi > game.zoneIndex) {
      game.zoneIndex = zi;
      audio.sfx.zone();
      game.warning = `Into the ${zoneAt(game.distance).name} — it gets hotter here!`;
      window.setTimeout(() => { game.warning = null; }, 1600);
    }

    const event = game.farmer.update(
      dt, game.turkey, game.obstacles,
      DIFFICULTY.farmerSpeedBoost(game.distance), game.time,
    );
    if (event === 'spotted') audio.sfx.spotted();

    game.pickups.update(dt);
    const got = game.pickups.takeAt(game.turkey.x, game.turkey.y, game.turkey.radius);
    if (got) {
      game.score += got.score;
      if (got.kind === 'corn') audio.sfx.pickup();
      else audio.sfx.seed();
    }

    game.hazards.update(dt, game.distance);
    if (game.hazards.hits(game.turkey.x, game.turkey.y, game.turkey.radius - 6)) {
      hurtTurkey('A carving knife got you!');
    } else if (game.hazards.ovenBurns(game.turkey.x, game.turkey.y, game.turkey.radius - 8, game.distance)) {
      hurtTurkey('The oven is scorching hot!');
    }
    if (game.farmer.caughtTurkey(game.turkey)) {
      hurtTurkey('The farmer grabbed you!');
    }
    if (game.hazards.incomingNear(game.turkey.x, game.turkey.y)) {
      game.warning = 'KNIFE INCOMING — MOVE!';
    }

    if (gateOpen(game.distance)) {
      // The gate is open: touch the right edge to escape.
      if (game.turkey.x > VIEW.width - 70) endRun(true);
    }
  }

  function handleClick(point) {
    if (game.state === 'title') { audio.sfx.click(); startRun(); return; }
    if (game.state === 'paused') { game.state = 'playing'; return; }
    if (game.state === 'caught' || game.state === 'escaped') { audio.sfx.click(); startRun(); }
  }

  function step(dt) {
    game.time += dt;
    if (input.pausedPressed) {
      if (game.state === 'playing') { game.state = 'paused'; audio.stopMusic(); }
      else if (game.state === 'paused') { game.state = 'playing'; audio.startMusic(); }
    }
    if (input.restartPressed && game.state !== 'title') startRun();
    if (input.startPressed && (game.state === 'title' || game.state === 'caught' || game.state === 'escaped')) {
      startRun();
    }
    if (input.mutePressed) audio.toggleMute();
    if (input.clicked) handleClick(input.clicked);

    if (game.state === 'playing') updatePlaying(dt);
    drawScene(ctx, game, game.time);
    input.consumeActions();
    if (!game.shotReady) {
      game.shotReady = true;
      window.__shotReady = true;
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    requestAnimationFrame(frame);
  }

  // ---- Staged scenes for screenshots (?shot=title|play|danger|caught|escaped)
  function applyShotScene(scene) {
    if (scene === 'title') {
      game.state = 'title';
    } else if (scene === 'play') {
      startRun();
      game.distance = 180;
      game.score = 340;
      game.turkey.x = 480;
      game.turkey.y = 380;
      game.farmer.x = 900;
      game.farmer.y = 300;
      game.farmer.mood = FARMER_MOODS.CHASE;
      game.pickups.list.push(
        { x: 620, y: 300, kind: 'corn', radius: 16, score: 25, bob: 0 },
        { x: 700, y: 470, kind: 'seed', radius: 10, score: 10, bob: 1 },
      );
      game.state = 'playing';
      // Freeze the action for a readable frame: run one update, then hold.
      updatePlaying(0.016);
      game.state = 'playing';
    } else if (scene === 'danger') {
      startRun();
      game.distance = 720; // Kitchen: the oven is live
      game.score = 1280;
      game.lives = 1;
      game.turkey.x = 760;
      game.turkey.y = 430;
      game.farmer.x = 830;
      game.farmer.y = 470;
      game.farmer.mood = FARMER_MOODS.CORNER;
      game.farmer.spottedFlash = game.time + 30;
      game.hazards.list.push(
        { kind: 'fall', x: 760, y: 180, vx: 0, vy: 340, angle: 0.2, spin: 0 },
        { kind: 'fall', x: 900, y: 90, vx: 0, vy: 340, angle: -0.3, spin: 0 },
      );
      game.warning = 'KNIFE INCOMING — MOVE!';
      updatePlaying(0.016);
    } else if (scene === 'caught') {
      startRun();
      game.distance = 640;
      game.score = 960;
      game.lives = 0;
      game.farmer.x = 640;
      game.farmer.y = 360;
      game.turkey.x = 660;
      game.turkey.y = 380;
      endRun(false);
    } else if (scene === 'escaped') {
      startRun();
      game.distance = 1000;
      game.score = 2450;
      game.turkey.x = 1180;
      game.turkey.y = 360;
      endRun(true);
    }
  }

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) applyShotScene(shot);
  requestAnimationFrame(frame);

  return game;
}

const canvas = document.getElementById('game');
createGame(canvas);
