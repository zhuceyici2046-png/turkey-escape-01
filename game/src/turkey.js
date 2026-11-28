// Gobble Run — the turkey. One job: the player bird: movement,
// click-to-run, feathers, and how it draws itself.
import { TURKEY } from './config.js';
import { clampToYard, pushOutOfRect } from './world.js';

export function createTurkey() {
  const turkey = {
    x: 200,
    y: 360,
    vx: 0,
    vy: 0,
    radius: TURKEY.radius,
    facing: 1, // 1 = right, -1 = left
    runPhase: 0,
    invulnerableUntil: 0,
    gobbleTimer: 0,
  };

  turkey.reset = function reset() {
    turkey.x = 200;
    turkey.y = 360;
    turkey.vx = 0;
    turkey.vy = 0;
    turkey.facing = 1;
    turkey.invulnerableUntil = 0;
  };

  turkey.update = function update(dt, input, obstacles, now) {
    input.pollMovement();
    let tx = input.moveX;
    let ty = input.moveY;
    // Mouse: click a spot and the turkey runs toward it.
    if (tx === 0 && ty === 0 && input.clickTarget) {
      const dx = input.clickTarget.x - turkey.x;
      const dy = input.clickTarget.y - turkey.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 12) {
        input.clickTarget = null;
      } else {
        tx = dx / dist;
        ty = dy / dist;
      }
    }
    const speed = TURKEY.speed;
    turkey.vx = tx * speed;
    turkey.vy = ty * speed;
    turkey.x += turkey.vx * dt;
    turkey.y += turkey.vy * dt;
    if (tx !== 0) turkey.facing = tx > 0 ? 1 : -1;
    if (tx !== 0 || ty !== 0) turkey.runPhase += dt * 14;
    turkey.gobbleTimer += dt;

    const clamped = clampToYard(turkey.x, turkey.y, turkey.radius);
    turkey.x = clamped.x;
    turkey.y = clamped.y;
    for (const obstacle of obstacles) {
      const pushed = pushOutOfRect(turkey.x, turkey.y, turkey.radius, obstacle);
      turkey.x = pushed.x;
      turkey.y = pushed.y;
    }
    return Math.hypot(turkey.vx, turkey.vy);
  };

  turkey.isInvulnerable = function isInvulnerable(now) {
    return now < turkey.invulnerableUntil;
  };

  turkey.hurt = function hurt(now) {
    turkey.invulnerableUntil = now + TURKEY.invulnerableSeconds;
  };

  // Draw the turkey: fanned tail, plump body, red wattle, orange beak.
  turkey.draw = function draw(ctx, now) {
    const blink = turkey.isInvulnerable(now) && Math.floor(now * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const bob = Math.sin(turkey.runPhase) * 3;
    const fx = turkey.facing;
    ctx.save();
    ctx.translate(turkey.x, turkey.y + bob * 0.3);
    ctx.scale(fx, 1);

    // Tail fan
    for (let i = -2; i <= 2; i++) {
      const a = (-Math.PI / 2) + i * 0.42;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#b5772e' : '#8a5a2b';
      ctx.beginPath();
      ctx.ellipse(-26, 0, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8c25a';
      ctx.beginPath();
      ctx.ellipse(-44, 0, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b421e';
    ctx.beginPath();
    ctx.ellipse(-4, 8, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = '#a06830';
    ctx.beginPath();
    ctx.ellipse(-6, -2, 16, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head
    ctx.strokeStyle = '#c98a4a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.quadraticCurveTo(30, -22, 28, -34);
    ctx.stroke();
    ctx.fillStyle = '#e8b07a';
    ctx.beginPath();
    ctx.arc(28, -38, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#e07b1f';
    ctx.beginPath();
    ctx.moveTo(38, -40);
    ctx.lineTo(52, -36);
    ctx.lineTo(38, -32);
    ctx.closePath();
    ctx.fill();
    // Wattle
    ctx.fillStyle = '#c9424d';
    ctx.beginPath();
    ctx.ellipse(36, -28, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = '#1d1206';
    ctx.beginPath();
    ctx.arc(31, -41, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Feet, mid-stride
    const step = Math.sin(turkey.runPhase) * 6;
    ctx.strokeStyle = '#e07b1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(-6 + step, 30);
    ctx.moveTo(8, 22);
    ctx.lineTo(8 - step, 30);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  return turkey;
}
