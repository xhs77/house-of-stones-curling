// Shot advisor: reads the house and calls draw, guard, raise or take-out.
import { SHEET, MATCH } from "./config.js";
import { countingStones } from "./physics.js";

export function adviseShot(state) {
  const live = state.stones.filter((s) => !s.out);
  const counting = countingStones(state.stones);
  const guards = live.filter((s) => s.x < SHEET.houseX - SHEET.houseR && s.x > SHEET.hogX);
  const myGuards = guards.filter((s) => s.team === "red").length;
  const stonesLeft = MATCH.stonesPerEnd - state.thrown.red;
  if (!live.length) return { call: "DRAW", why: "empty house — bite the button", weight: "draw" };
  if (counting.team === "blue" && counting.count >= 2)
    return { call: "TAKE-OUT", why: `blue counting ${counting.count} — clear the shot stone`, weight: "takeout" };
  if (counting.team === "red" && myGuards === 0 && stonesLeft > 1)
    return { call: "GUARD", why: "you count — hide it behind a centre guard", weight: "guard" };
  if (counting.team === "blue")
    return { call: "DRAW", why: "curl around the guard and out-count blue", weight: "draw" };
  if (stonesLeft === 1 && state.hammer === "red")
    return { call: "DRAW", why: "hammer stone — draw for the win, no hero take-out", weight: "draw" };
  return { call: "RAISE", why: "tap your guard in and sit two", weight: "draw" };
}

export function endStrip(state) {
  const cells = [];
  for (let i = 0; i < MATCH.ends; i++) cells.push(state.endScores[i] || "·");
  return cells.join("  ");
}
