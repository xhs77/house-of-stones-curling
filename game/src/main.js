// House of Stones: an 8-end curling match against the blue skip.
// Draw, guard and take-out shots; sweep to straighten and carry the stone.
import { SHEET, TEAMS, MATCH, WEIGHTS } from "./config.js";
import { makeStone, stepStones, anyMoving, countingStones } from "./physics.js";
import { planAiShot } from "./ai.js";
import { drawSheet, drawStone, drawTrailAndBroom, drawAim, drawScoreboard, drawPanel, drawOverlay } from "./render.js";
import { attachInput } from "./input.js";

const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed") || 7);
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const state = {
  end: 1, score: { red: 0, blue: 0 }, hammer: "red", turn: "blue",
  thrown: { red: 0, blue: 0 }, stones: [], trail: [],
  phase: "aim", sweeping: false, overlay: null, aiTimer: 0,
  aim: { angle: 0, power: WEIGHTS.draw, turn: 1 },
  message: "Blue opens the end. You hold the hammer.",
  endScores: [],
};

function firstThrower() { return state.hammer === "red" ? "blue" : "red"; }

function startEnd() {
  state.stones = []; state.trail = [];
  state.thrown = { red: 0, blue: 0 };
  state.turn = firstThrower();
  state.phase = "aim"; state.aiTimer = 0.9;
  state.message = `End ${state.end}: ${TEAMS[state.turn].name} to throw first, ${TEAMS[state.hammer].name} has hammer.`;
}

function deliver(team, angle, power, turn) {
  const s = makeStone(team, SHEET.hackX, SHEET.centreY);
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  s.turn = turn; s.moving = true;
  state.stones.push(s);
  state.thrown[team]++;
  state.phase = "sliding";
  state.message = team === "red" ? "Stone away — hold SPACE to sweep!" : "Blue stone sliding…";
}

function afterStone() {
  state.sweeping = false;
  // A stone that never crossed the hog line and touched nothing is removed.
  for (const s of state.stones) {
    if (!s.out && s.x < SHEET.hogX - 10 && state.stones.length > 1 && s === state.stones[state.stones.length - 1]) {
      const touched = state.stones.some((o) => o !== s && !o.out &&
        Math.hypot(o.x - s.x, o.y - s.y) < SHEET.stoneR * 2 + 2);
      if (!touched) s.out = true;
    }
  }
  if (state.thrown.red >= MATCH.stonesPerEnd && state.thrown.blue >= MATCH.stonesPerEnd) {
    finishEnd(); return;
  }
  state.turn = state.turn === "red" ? "blue" : "red";
  state.phase = "aim"; state.aiTimer = 1.0;
  const counting = countingStones(state.stones);
  state.message = counting.team
    ? `${TEAMS[counting.team].name} counting ${counting.count}. ${TEAMS[state.turn].name} to play.`
    : `House is empty. ${TEAMS[state.turn].name} to play.`;
}

function finishEnd() {
  const counting = countingStones(state.stones);
  let title, lines;
  if (counting.team) {
    state.score[counting.team] += counting.count;
    state.endScores.push(`${counting.team === "red" ? "R" : "B"}${counting.count}`);
    title = `END ${state.end}: ${TEAMS[counting.team].name} SCORES ${counting.count}`;
    lines = [`Score: RED ${state.score.red} — ${state.score.blue} BLUE`,
      counting.team === state.hammer ? "Hammer converted." : "A steal against the hammer!",
      `Ends: ${state.endScores.join("  ")}`];
    state.hammer = counting.team === "red" ? "blue" : "red";
  } else {
    state.endScores.push("0");
    title = `END ${state.end}: BLANK END`;
    lines = [`Score: RED ${state.score.red} — ${state.score.blue} BLUE`,
      `${TEAMS[state.hammer].name} keeps the hammer.`, `Ends: ${state.endScores.join("  ")}`];
  }
  state.phase = "overlay";
  if (state.end >= MATCH.ends) {
    const winner = state.score.red === state.score.blue ? null
      : state.score.red > state.score.blue ? "red" : "blue";
    state.overlay = {
      title: winner ? `${TEAMS[winner].name} WINS THE MATCH` : "MATCH DRAWN",
      lines: [`Final: RED ${state.score.red} — ${state.score.blue} BLUE`,
        `Ends: ${state.endScores.join("  ")}`,
        winner === "red" ? "The house is yours. Beautifully curled." : "The blue skip takes the house this time."],
      hint: "Press SPACE or click for a new match",
    };
    state.matchOver = true;
  } else {
    state.overlay = { title, lines, hint: "Press SPACE or click for the next end" };
  }
}

const actions = {
  deliver() {
    if (state.phase === "aim" && state.turn === "red" && !state.overlay) {
      deliver("red", state.aim.angle, state.aim.power, state.aim.turn);
    }
  },
  advance() {
    if (!state.overlay) return;
    state.overlay = null;
    if (state.matchOver) { newMatch(); return; }
    state.end++; startEnd();
  },
  button(id) {
    if (id === "draw") state.aim.power = WEIGHTS.draw;
    if (id === "guard") state.aim.power = WEIGHTS.guard;
    if (id === "takeout") state.aim.power = WEIGHTS.takeout;
    if (id === "turn") state.aim.turn *= -1;
    if (id === "deliver") actions.deliver();
    if (id === "new") newMatch();
  },
};

function newMatch() {
  state.end = 1; state.score = { red: 0, blue: 0 }; state.hammer = "red";
  state.endScores = []; state.overlay = null; state.matchOver = false;
  state.aim = { angle: 0, power: WEIGHTS.draw, turn: 1 };
  startEnd();
}

// Screenshot scenes (?shot=play / sweep / end): real game states, seeded.
function shotScene(kind) {
  state.end = 5; state.score = { red: 4, blue: 3 }; state.hammer = "red";
  state.endScores = ["R2", "B1", "R1", "B2"];
  const put = (team, x, y, spin) => {
    const s = makeStone(team, x, y); s.spin = spin || 0; state.stones.push(s); return s;
  };
  put("blue", SHEET.houseX + 26, SHEET.houseY - 34, 1.2);
  put("red", SHEET.houseX - 8, SHEET.houseY + 12, 2.6);
  put("red", SHEET.houseX + 58, SHEET.houseY + 44, 0.4);
  put("blue", SHEET.houseX - 118, SHEET.houseY - 58, 3.4);
  put("red", SHEET.houseX - 176, SHEET.houseY + 26, 1.9);
  put("blue", SHEET.houseX - 34, SHEET.houseY - 86, 5.1);
  state.thrown = { red: 3, blue: 3 };
  state.turn = "red"; state.phase = "aim";
  state.message = "RED counting 1. Your stone — draw around the guard.";
  for (let i = 0; i < 16; i++) {
    state.trail.push({ x: 470 + i * 17, y: SHEET.centreY + 92 - i * 3.4, life: 0.35 + i * 0.04 });
  }
  if (kind === "sweep") {
    const s = put("red", 668, SHEET.centreY + 38, 4.2);
    s.vx = 150; s.vy = -14; s.moving = true; s.turn = -1;
    state.thrown.red = 4; state.phase = "sliding"; state.sweeping = true;
    state.message = "Sweeping hard — the stone carries and straightens.";
  }
  if (kind === "end") {
    state.endScores = ["R2", "B1", "R1", "B2", "R2"];
    state.phase = "overlay";
    state.overlay = {
      title: "END 5: RED SCORES 2",
      lines: ["Score: RED 6 — 3 BLUE", "Hammer converted with the last stone.",
        "Ends: R2  B1  R1  B2  R2"],
      hint: "Press SPACE or click for the next end",
    };
    state.score = { red: 6, blue: 3 };
  }
}

attachInput(canvas, state, actions);
if (params.get("shot")) shotScene(params.get("shot"));
else startEnd();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!params.get("shot")) {
    if (state.phase === "sliding") {
      stepStones(state.stones, dt, state.sweeping, state.trail);
      if (!anyMoving(state.stones)) afterStone();
    } else if (state.phase === "aim" && state.turn === "blue" && !state.overlay) {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) {
        const shot = planAiShot(state, rng);
        state.message = `Blue calls: ${shot.call}.`;
        deliver("blue", shot.angle, shot.power, shot.turn);
      }
    }
  }
  for (const p of state.trail) p.life -= dt * 0.25;
  state.trail = state.trail.filter((p) => p.life > 0);
  ctx.fillStyle = "#0b1d2e"; ctx.fillRect(0, 0, 1280, 720);
  drawScoreboard(ctx, state);
  drawSheet(ctx, now);
  drawTrailAndBroom(ctx, state);
  drawAim(ctx, state);
  const counting = countingStones(state.stones);
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, counting.stones.includes(s));
  drawPanel(ctx, state);
  drawOverlay(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
