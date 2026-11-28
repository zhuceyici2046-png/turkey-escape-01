// Gobble Run — the farmer. One job: the pursuer's brain and body.
// Three moods: CHASE when he sees the turkey, SEARCH when he loses it,
// CORNER when he is close enough to cut off the escape route.
import { FARMER, VIEW } from './config.js';
import { clampToYard, pushOutOfRect } from './world.js';

export const FARMER_MOODS = { CHASE: 'chase', SEARCH: 'search', CORNER: 'corner' };

export function createFarmer() {
  const farmer = {
    x: 1050,
    y: 360,
    radius: FARMER.radius,
    mood: FARMER_MOODS.SEARCH,
    lastSeen: null, // {x, y} where the turkey was last spotted
    searchTarget: null,
    searchTimer: 0,
    facing: -1,
    walkPhase: 0,
    spottedFlash: 0,
  };

  farmer.reset = function reset() {
    farmer.x = 1050;
    farmer.y = 360;
    farmer.mood = FARMER_MOODS.SEARCH;
    farmer.lastSeen = null;
    farmer.searchTarget = null;
    farmer.searchTimer = 0;
    farmer.spottedFlash = 0;
  };

  function pickSearchTarget() {
    return {
      x: 120 + Math.random() * (VIEW.width - 240),
      y: 140 + Math.random() * (VIEW.height - 260),
    };
  }

  farmer.update = function update(dt, turkey, obstacles, speedBoost, now) {
    const dx = turkey.x - farmer.x;
    const dy = turkey.y - farmer.y;
    const dist = Math.hypot(dx, dy);
    const prevMood = farmer.mood;

    if (dist < FARMER.spotRadius) {
      farmer.mood = dist < 190 ? FARMER_MOODS.CORNER : FARMER_MOODS.CHASE;
      farmer.lastSeen = { x: turkey.x, y: turkey.y };
    } else if (farmer.mood !== FARMER_MOODS.SEARCH && dist > FARMER.loseRadius) {
      farmer.mood = FARMER_MOODS.SEARCH;
      farmer.searchTarget = farmer.lastSeen ? { ...farmer.lastSeen } : pickSearchTarget();
      farmer.searchTimer = 0;
    }

    let speed = FARMER.searchSpeed;
    let tx = farmer.x;
    let ty = farmer.y;
    if (farmer.mood === FARMER_MOODS.CHASE) {
      speed = FARMER.chaseSpeed + speedBoost;
      tx = turkey.x;
      ty = turkey.y;
    } else if (farmer.mood === FARMER_MOODS.CORNER) {
      // Cut off the run: aim ahead of the turkey, toward the forest gate.
      speed = FARMER.cornerSpeed + speedBoost;
      tx = turkey.x + turkey.vx * 0.55 + 90;
      ty = turkey.y + turkey.vy * 0.35;
    } else {
      if (!farmer.searchTarget) farmer.searchTarget = pickSearchTarget();
      farmer.searchTimer += dt;
      tx = farmer.searchTarget.x;
      ty = farmer.searchTarget.y;
      if (Math.hypot(tx - farmer.x, ty - farmer.y) < 24 || farmer.searchTimer > 6) {
        farmer.searchTarget = pickSearchTarget();
        farmer.searchTimer = 0;
      }
    }

    const mx = tx - farmer.x;
    const my = ty - farmer.y;
    const mdist = Math.hypot(mx, my);
    if (mdist > 1) {
      farmer.x += (mx / mdist) * speed * dt;
      farmer.y += (my / mdist) * speed * dt;
      farmer.facing = mx > 0 ? 1 : -1;
      farmer.walkPhase += dt * 9;
    }
    const clamped = clampToYard(farmer.x, farmer.y, farmer.radius);
    farmer.x = clamped.x;
    farmer.y = clamped.y;
    for (const obstacle of obstacles) {
      const pushed = pushOutOfRect(farmer.x, farmer.y, farmer.radius, obstacle);
      farmer.x = pushed.x;
      farmer.y = pushed.y;
    }

    if (prevMood !== farmer.mood && farmer.mood !== FARMER_MOODS.SEARCH) {
      farmer.spottedFlash = now + 0.9; // "!" flash above his hat
      return 'spotted';
    }
    return null;
  };

  farmer.caughtTurkey = function caughtTurkey(turkey) {
    return Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y) < FARMER.catchRadius;
  };

  // Draw the farmer: straw hat, beard, checked shirt, overalls, boots.
  farmer.draw = function draw(ctx, now) {
    const bob = Math.sin(farmer.walkPhase) * 2;
    ctx.save();
    ctx.translate(farmer.x, farmer.y + bob * 0.3);
    // Legs
    const step = Math.sin(farmer.walkPhase) * 7;
    ctx.strokeStyle = '#2f4d6d';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.lineTo(-8 + step, 30);
    ctx.moveTo(8, 8);
    ctx.lineTo(8 - step, 30);
    ctx.stroke();
    // Body: overalls over a checked shirt
    ctx.fillStyle = '#3e6fb0';
    ctx.beginPath();
    ctx.roundRect(-20, -14, 40, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#2f4d6d';
    ctx.beginPath();
    ctx.roundRect(-16, -4, 32, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#d8c49a';
    ctx.fillRect(-16, -12, 5, 12);
    ctx.fillRect(11, -12, 5, 12);
    // Arms reaching forward
    ctx.strokeStyle = '#3e6fb0';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(farmer.facing * 14, -8);
    ctx.lineTo(farmer.facing * 32, 2);
    ctx.stroke();
    // Head and beard
    ctx.fillStyle = '#e8b07a';
    ctx.beginPath();
    ctx.arc(0, -28, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.ellipse(0, -18, 11, 8, 0, 0, Math.PI);
    ctx.fill();
    // Straw hat
    ctx.fillStyle = '#e3b93c';
    ctx.beginPath();
    ctx.ellipse(0, -38, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -42, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-14, -44, 28, 4);
    // Eyes: angry when chasing
    ctx.fillStyle = '#1d1206';
    ctx.beginPath();
    ctx.arc(farmer.facing * 5 - 4, -30, 2, 0, Math.PI * 2);
    ctx.arc(farmer.facing * 5 + 4, -30, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (now < farmer.spottedFlash) {
      ctx.save();
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c9424d';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5;
      const label = farmer.mood === FARMER_MOODS.CORNER ? 'GOTCHA!' : '!';
      ctx.strokeText(label, farmer.x, farmer.y - 62);
      ctx.fillText(label, farmer.x, farmer.y - 62);
      ctx.restore();
    }
  };

  return farmer;
}
