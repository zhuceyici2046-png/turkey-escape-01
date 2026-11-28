// Gobble Run — knives and the oven's heat. One job: spawn, move and
// draw the dangers that are not the farmer, and say when one hits.
import { VIEW, KNIFE, DIFFICULTY } from './config.js';
import { ovenRect, ovenActive, circleHitsRect } from './world.js';

export function createHazards() {
  const knives = [];
  let timer = 0;
  let warned = false;

  function spawnKnife(distance) {
    const fromSky = Math.random() < 0.55;
    if (fromSky) {
      knives.push({
        kind: 'fall',
        x: 60 + Math.random() * (VIEW.width - 120),
        y: -30,
        vx: 0,
        vy: KNIFE.fallSpeed + distance * 0.12,
        angle: 0,
        spin: (Math.random() - 0.5) * 2,
      });
    } else {
      const fromLeft = Math.random() < 0.5;
      knives.push({
        kind: 'fly',
        x: fromLeft ? -30 : VIEW.width + 30,
        y: 140 + Math.random() * (VIEW.height - 260),
        vx: (fromLeft ? 1 : -1) * (KNIFE.flySpeed + distance * 0.1),
        vy: 0,
        angle: fromLeft ? Math.PI / 2 : -Math.PI / 2,
        spin: 0,
      });
    }
  }

  return {
    list: knives,
    update(dt, distance) {
      timer += dt;
      const interval = DIFFICULTY.knifeInterval(distance);
      if (timer >= interval) {
        timer = 0;
        spawnKnife(distance);
      }
      for (let i = knives.length - 1; i >= 0; i--) {
        const k = knives[i];
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        k.angle += k.spin * dt;
        if (k.y > VIEW.height + 50 || k.x < -60 || k.x > VIEW.width + 60) {
          knives.splice(i, 1);
        }
      }
      warned = false;
    },
    // True when any knife touches the circle at (x, y, radius).
    hits(x, y, radius) {
      for (let i = knives.length - 1; i >= 0; i--) {
        const k = knives[i];
        if (Math.hypot(k.x - x, k.y - y) < KNIFE.radius + radius) {
          knives.splice(i, 1);
          return true;
        }
      }
      return false;
    },
    // True while the turkey stands in the oven's heat.
    ovenBurns(x, y, radius, distance) {
      if (!ovenActive(distance)) return false;
      return circleHitsRect(x, y, radius, ovenRect());
    },
    reset() {
      knives.length = 0;
      timer = 0;
    },
    // A falling knife is about to land near (x, y): warn the player.
    incomingNear(x, y) {
      return knives.some((k) => k.kind === 'fall' && Math.abs(k.x - x) < 90 && k.y < y && k.y > y - 320);
    },
  };
}

// Draw one carving knife: bright blade, dark handle, spinning as it falls.
export function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  ctx.fillStyle = '#d7dee8';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(7, -6);
  ctx.lineTo(7, 8);
  ctx.lineTo(-7, 8);
  ctx.lineTo(-7, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa5b5';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(0, 6);
  ctx.stroke();
  ctx.fillStyle = '#5a2d1a';
  ctx.beginPath();
  ctx.roundRect(-6, 8, 12, 16, 4);
  ctx.fill();
  ctx.restore();
}

// Draw the oven with its fire glow and a warning ring of heat.
export function drawOven(ctx, now) {
  const rect = ovenRect();
  const flicker = 0.55 + Math.sin(now * 9) * 0.15 + Math.sin(now * 23) * 0.1;
  ctx.save();
  ctx.globalAlpha = 0.25 + flicker * 0.25;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.roundRect(rect.x - 14, rect.y - 14, rect.w + 28, rect.h + 28, 18);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#4a4a52';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.fillStyle = '#2c2c33';
  ctx.beginPath();
  ctx.roundRect(rect.x + 18, rect.y + 22, rect.w - 36, 70, 8);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.globalAlpha = flicker;
  ctx.beginPath();
  ctx.ellipse(rect.x + rect.w / 2, rect.y + 62, 52, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.ellipse(rect.x + rect.w / 2, rect.y + 66, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT OVEN!', rect.x + rect.w / 2, rect.y + 128);
  ctx.restore();
}
