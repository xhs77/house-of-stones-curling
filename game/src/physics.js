// Stone physics: ice friction, curl from the turn, sweeping, collisions.
import { SHEET, PHYSICS } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, turn: 1, moving: false, out: false, spin: 0 };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

export function stepStones(stones, dt, sweeping, trail) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = speedOf(s);
    if (sp < PHYSICS.stopSpeed) { s.moving = false; s.vx = s.vy = 0; continue; }
    const ux = s.vx / sp, uy = s.vy / sp;
    // Curl: lateral acceleration, stronger as the stone slows (real ice behaviour).
    const curlAmt = PHYSICS.curl * s.turn * (sweeping ? 0.35 : 1) * Math.min(2.2, 190 / Math.max(sp, 60));
    s.vx += -uy * curlAmt * dt;
    s.vy += ux * curlAmt * dt;
    // Friction along the direction of travel; sweeping melts a film and cuts drag.
    const drag = PHYSICS.friction * (sweeping ? PHYSICS.sweepFriction : 1);
    const nsp = Math.max(0, speedOf(s) - drag * dt);
    const cur = speedOf(s) || 1;
    s.vx = (s.vx / cur) * nsp; s.vy = (s.vy / cur) * nsp;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.spin += s.turn * dt * 2.4;
    if (sweeping && trail) trail.push({ x: s.x + ux * 34, y: s.y + uy * 34, life: 1 });
    if (s.x > SHEET.backX + 26 || s.y < SHEET.top + 6 || s.y > SHEET.bottom - 6 || s.x < SHEET.left) {
      s.out = true; s.moving = false;
    }
  }
  collide(stones);
}

function collide(stones) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * PHYSICS.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speedOf(a) >= PHYSICS.stopSpeed;
      b.moving = speedOf(b) >= PHYSICS.stopSpeed;
      a.clack = 1; b.clack = 1;
    }
  }
}

export function anyMoving(stones) { return stones.some((s) => s.moving && !s.out); }

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
}

// Stones counting for the team closest to the button.
export function countingStones(stones) {
  const inHouse = stones.filter((s) => !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inHouse.length) return { team: null, count: 0, stones: [] };
  const team = inHouse[0].team;
  const mine = [];
  for (const s of inHouse) { if (s.team !== team) break; mine.push(s); }
  return { team, count: mine.length, stones: mine };
}
