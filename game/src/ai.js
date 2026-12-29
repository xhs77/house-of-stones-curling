// The blue skip: reads the house, then calls a draw, guard or take-out.
import { SHEET, WEIGHTS } from "./config.js";
import { distToButton, countingStones } from "./physics.js";

function gauss(rng) {
  let u = 0, v = 0;
  while (!u) u = rng();
  while (!v) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Returns { angle, power, turn, call } for blue's next stone.
export function planAiShot(state, rng) {
  const stones = state.stones.filter((s) => !s.out);
  const counting = countingStones(stones);
  const redBest = stones.filter((s) => s.team === "red" && distToButton(s) <= SHEET.houseR + 16)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const blueBest = stones.filter((s) => s.team === "blue" && distToButton(s) <= SHEET.houseR + 16)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lastStone = state.thrown.blue === 7;
  let target, power, call;
  if (redBest && counting.team === "red" && (counting.count >= 2 || lastStone || rng() < 0.72)) {
    target = { x: redBest.x, y: redBest.y };
    power = WEIGHTS.takeout + rng() * 26;
    call = "take-out on the red counter";
  } else if (blueBest && !lastStone && rng() < 0.55) {
    target = { x: SHEET.houseX - 150, y: blueBest.y + (blueBest.y < SHEET.houseY ? -34 : 34) };
    power = WEIGHTS.guard + rng() * 8;
    call = "guard in front of the counter";
  } else {
    const side = rng() < 0.5 ? -1 : 1;
    target = { x: SHEET.houseX + gauss(rng) * 16, y: SHEET.houseY + side * (14 + rng() * 30) };
    power = WEIGHTS.draw + gauss(rng) * 5;
    call = lastStone ? "draw for the point" : "draw into the house";
  }
  const turn = target.y >= SHEET.centreY ? 1 : -1;
  // Aim off for the curl: start the line wide of the target.
  const aimY = target.y - turn * 26;
  const angle = Math.atan2(aimY - SHEET.centreY, target.x - SHEET.hackX) + gauss(rng) * 0.006;
  return { angle, power: power + gauss(rng) * 4, turn, call };
}
