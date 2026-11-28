// Gobble Run — the farm itself. One job: zones, hay-bale obstacles,
// corn and pumpkin-seed pickups, the kitchen oven and the forest gate.
import { VIEW, ZONES, ESCAPE_DISTANCE, PICKUP, DIFFICULTY } from './config.js';

export function zoneAt(distance) {
  for (const zone of ZONES) {
    if (distance >= zone.from && distance < zone.to) return zone;
  }
  return ZONES[ZONES.length - 1];
}

export function zoneIndexAt(distance) {
  return ZONES.findIndex((z) => distance >= z.from && distance < z.to);
}

// Hay bales block movement; the fence lines the yard edges.
export function createObstacles() {
  return [
    { x: 300, y: 170, w: 110, h: 70, kind: 'hay' },
    { x: 700, y: 520, w: 110, h: 70, kind: 'hay' },
    { x: 1020, y: 180, w: 110, h: 70, kind: 'hay' },
    { x: 480, y: 330, w: 90, h: 60, kind: 'hay' },
    { x: 60, y: 430, w: 70, h: 120, kind: 'hay' },
  ];
}

// The oven is a fixed hot rectangle that only exists in the Kitchen zone.
export function ovenRect() {
  return { x: 1010, y: 500, w: 210, h: 150 };
}

export function ovenActive(distance) {
  return distance >= ZONES[2].from;
}

// The forest gate opens on the right edge once the turkey has run far enough.
export function gateOpen(distance) {
  return distance >= ESCAPE_DISTANCE;
}

export function createPickups() {
  const pickups = [];
  let timer = 0;
  function spawnOne() {
    const isCorn = Math.random() < 0.45;
    pickups.push({
      x: 90 + Math.random() * (VIEW.width - 180),
      y: 130 + Math.random() * (VIEW.height - 240),
      kind: isCorn ? 'corn' : 'seed',
      radius: isCorn ? PICKUP.cornRadius : PICKUP.seedRadius,
      score: isCorn ? PICKUP.cornScore : PICKUP.seedScore,
      bob: Math.random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 6; i++) spawnOne();
  return {
    list: pickups,
    update(dt) {
      timer += dt;
      if (timer >= DIFFICULTY.pickupInterval && pickups.length < 9) {
        timer = 0;
        spawnOne();
      }
      for (const p of pickups) p.bob += dt * 3;
    },
    takeAt(x, y, radius) {
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        if (Math.hypot(p.x - x, p.y - y) < p.radius + radius) {
          pickups.splice(i, 1);
          return p;
        }
      }
      return null;
    },
  };
}

export function clampToYard(x, y, radius) {
  return {
    x: Math.max(20 + radius, Math.min(VIEW.width - 20 - radius, x)),
    y: Math.max(96 + radius, Math.min(VIEW.height - 20 - radius, y)),
  };
}

export function circleHitsRect(cx, cy, radius, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return Math.hypot(cx - nx, cy - ny) < radius;
}

export function pushOutOfRect(x, y, radius, rect) {
  const nx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - nx;
  const dy = y - ny;
  const dist = Math.hypot(dx, dy);
  if (dist >= radius || dist === 0) return { x, y };
  const push = (radius - dist) / dist;
  return { x: x + dx * push, y: y + dy * push };
}
