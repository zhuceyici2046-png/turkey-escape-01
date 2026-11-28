// Gobble Run — everything drawn on the canvas. One job: the farmyard,
// barn and kitchen backdrops, the HUD, and the title / pause / end screens.
import { VIEW, PALETTE, ZONES, ESCAPE_DISTANCE, START_LIVES } from './config.js';
import { zoneAt, ovenRect, ovenActive, gateOpen } from './world.js';
import { drawOven, drawKnife } from './hazards.js';

function drawGround(ctx, zone) {
  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, 96, VIEW.width, VIEW.height - 96);
  // Mown stripes so the ground reads at a glance.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < VIEW.width; x += 120) ctx.fillRect(x, 96, 60, VIEW.height - 96);
  if (zone.name === 'Kitchen') {
    ctx.strokeStyle = 'rgba(120,90,40,0.35)';
    ctx.lineWidth = 2;
    for (let y = 140; y < VIEW.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
  }
}

function drawSkyAndFence(ctx, zone) {
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, VIEW.width, 96);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(1120, 48, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.arc(1120, 48, 30, Math.PI * 0.15, Math.PI * 0.85);
  ctx.fill();
  // Distant barn roofline and fence posts along the top of the yard.
  ctx.fillStyle = PALETTE.barnWood;
  ctx.beginPath();
  ctx.moveTo(60, 96);
  ctx.lineTo(140, 40);
  ctx.lineTo(220, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fence;
  for (let x = 20; x < VIEW.width; x += 64) ctx.fillRect(x, 78, 8, 18);
  ctx.fillRect(0, 84, VIEW.width, 6);
  // (The zone name is shown by the HUD pill; no label here, so nothing
  // ghosts through the pill.)
}

function drawHayBale(ctx, obstacle) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.roundRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#a8842a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(obstacle.x + 10, obstacle.y + 14);
  ctx.lineTo(obstacle.x + obstacle.w - 10, obstacle.y + 14);
  ctx.moveTo(obstacle.x + 10, obstacle.y + obstacle.h - 14);
  ctx.lineTo(obstacle.x + obstacle.w - 10, obstacle.y + obstacle.h - 14);
  ctx.stroke();
}

function drawPickup(ctx, pickup) {
  const bob = Math.sin(pickup.bob) * 3;
  if (pickup.kind === 'corn') {
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);
    ctx.fillStyle = '#e8c25a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a13a';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(i * 6 - 1.5, -10, 3, 20);
    }
    ctx.fillStyle = '#5a8a3a';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-8, -26);
    ctx.lineTo(8, -26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);
    ctx.fillStyle = '#e07b1f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7e3b0';
    ctx.beginPath();
    ctx.ellipse(-2, -2, 3, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawGate(ctx, distance, now) {
  const open = gateOpen(distance);
  const pulse = open ? 0.6 + Math.sin(now * 5) * 0.4 : 0;
  ctx.save();
  ctx.translate(VIEW.width - 26, VIEW.height / 2);
  ctx.fillStyle = '#2f6b2f';
  ctx.beginPath();
  ctx.roundRect(-16, -120, 32, 240, 8);
  ctx.fill();
  ctx.fillStyle = open ? `rgba(190,255,170,${0.5 + pulse * 0.3})` : 'rgba(60,60,60,0.55)';
  ctx.beginPath();
  ctx.roundRect(-10, -112, 20, 224, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(open ? 'FOREST — RUN!' : 'FOREST GATE', -VIEW.height / 2 + 330, 6);
  ctx.restore();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(43,26,8,0.85)';
  ctx.beginPath();
  ctx.roundRect(12, 8, 560, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${state.score}`, 28, 38);
  ctx.fillText(`${Math.floor(state.distance)} m`, 210, 38);
  ctx.fillText(state.zoneName, 330, 38);
  // Lives as hearts
  for (let i = 0; i < START_LIVES; i++) {
    const hx = 520 + i * 30;
    ctx.fillStyle = i < state.lives ? '#c9424d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(hx, 30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 8, 32);
    ctx.lineTo(hx, 44);
    ctx.lineTo(hx + 8, 32);
    ctx.closePath();
    ctx.fill();
  }
  // Best score, top right
  ctx.fillStyle = 'rgba(43,26,8,0.85)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width - 260, 8, 248, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'right';
  ctx.fillText(`BEST ${state.best}`, VIEW.width - 28, 38);
  ctx.textAlign = 'left';
}

function drawWarning(ctx, text) {
  ctx.fillStyle = '#c9424d';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.strokeText(text, VIEW.width / 2, 150);
  ctx.fillText(text, VIEW.width / 2, 150);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43,26,8,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8c25a';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(43,26,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 110, 700, 500);
  ctx.fillStyle = '#f7e3b0';
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('GOBBLE RUN', 640, 210);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = '#e8c25a';
  ctx.fillText('A turkey escape on Thanksgiving Eve', 640, 255);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('The farmer is coming. Dodge his carving knives,', 640, 320);
  ctx.fillText('keep out of the hot oven, grab corn and seeds,', 640, 350);
  ctx.fillText('and reach the forest gate 1000 m away.', 640, 380);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('WASD / Arrows to run  ·  Click to run there', 640, 435);
  ctx.fillText('P pause  ·  M mute  ·  R restart', 640, 465);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('▶  CLICK OR PRESS ENTER TO PLAY', 640, 540);
  if (best > 0) {
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`Best escape so far: ${best} points`, 640, 585);
  }
  ctx.textAlign = 'left';
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(43,26,8,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 260, 400, 200);
  ctx.fillStyle = '#f7e3b0';
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Press P or click to keep running', 640, 380);
  ctx.fillText('R restarts the escape', 640, 412);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  ctx.fillStyle = state.escaped ? 'rgba(20,60,20,0.5)' : 'rgba(60,10,10,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 130, 600, 460);
  ctx.textAlign = 'center';
  if (state.escaped) {
    ctx.fillStyle = '#b8ffb0';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('ESCAPED!', 640, 230);
    ctx.font = '24px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('The turkey made it to the forest.', 640, 285);
    ctx.fillText('Thanksgiving dinner is cancelled!', 640, 320);
  } else {
    ctx.fillStyle = '#ff9a8a';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('CAUGHT!', 640, 230);
    ctx.font = '24px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('The farmer got his Thanksgiving turkey…', 640, 285);
    ctx.fillText('…but the turkey will try again.', 640, 320);
  }
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`Score ${state.score}   ·   ${Math.floor(state.distance)} m`, 640, 395);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`Best: ${state.best} points`, 640, 435);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('★ NEW BEST ESCAPE! ★', 640, 470);
  }
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('▶  CLICK OR PRESS R TO RUN AGAIN', 640, 540);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, game, now) {
  const zone = zoneAt(game.distance);
  drawGround(ctx, zone);
  drawSkyAndFence(ctx, zone);
  for (const obstacle of game.obstacles) drawHayBale(ctx, obstacle);
  if (ovenActive(game.distance)) drawOven(ctx, now);
  for (const pickup of game.pickups.list) drawPickup(ctx, pickup);
  drawGate(ctx, game.distance, now);
  for (const knife of game.hazards.list) drawKnife(ctx, knife);
  game.farmer.draw(ctx, now);
  game.turkey.draw(ctx, now);
  if (game.warning) drawWarning(ctx, game.warning);
  drawHud(ctx, {
    score: game.score,
    distance: game.distance,
    lives: game.lives,
    zoneName: zone.name,
    best: game.best,
  });
  if (game.state === 'title') drawTitle(ctx, game.best);
  if (game.state === 'paused') drawPause(ctx);
  if (game.state === 'caught' || game.state === 'escaped') drawEnd(ctx, game);
}

export { drawGround, drawHud };
