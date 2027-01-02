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

// End-by-end scorecard rows: one cell per end for each team, parsed from
// the "R2" / "B1" / "0" end scores, so the overlay can draw the classic
// curling scoreboard table instead of a bare string of results.
export function scorecardRows(state) {
  const red = [], blue = [];
  for (let i = 0; i < MATCH.ends; i++) {
    const s = state.endScores[i];
    if (!s) { red.push("·"); blue.push("·"); continue; }
    if (s === "0") { red.push("0"); blue.push("0"); continue; }
    const n = s.slice(1);
    red.push(s[0] === "R" ? n : "0");
    blue.push(s[0] === "B" ? n : "0");
  }
  return { red, blue };
}

// How far the shot stone leads the opponent's best stone, in metres
// (the 12-foot ring is 1.83 m in radius, which sets the scale). Null
// when only one team has a stone in the house.
export function shotMargin(state) {
  const inHouse = state.stones.filter((s) => !s.out &&
    Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY) <= SHEET.houseR + SHEET.stoneR);
  const counting = countingStones(state.stones);
  if (!counting.team) return null;
  const dist = (s) => Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
  const mine = Math.min(...inHouse.filter((s) => s.team === counting.team).map(dist));
  const theirs = inHouse.filter((s) => s.team !== counting.team).map(dist);
  if (!theirs.length) return null;
  return (Math.min(...theirs) - mine) / SHEET.houseR * 1.83;
}
