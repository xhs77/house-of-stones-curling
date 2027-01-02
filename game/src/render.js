// All drawing: the sheet from above, stones, brush trail, scoreboard, panel.
import { SHEET, TEAMS, MATCH, WEIGHTS } from "./config.js";
import { countingStones } from "./physics.js";
import { adviseShot, endStrip, scorecardRows, shotMargin } from "./strategy.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSheet(ctx, t) {
  const g = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  g.addColorStop(0, "#eef7fc"); g.addColorStop(0.5, "#d9ecf7"); g.addColorStop(1, "#c9e2f2");
  ctx.fillStyle = g;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();
  ctx.strokeStyle = "#8fb8d4"; ctx.lineWidth = 3; ctx.stroke();
  // Pebble sparkle on the ice.
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 130; i++) {
    const x = SHEET.left + ((i * 173) % (SHEET.right - SHEET.left - 12)) + 6;
    const y = SHEET.top + ((i * 97) % (SHEET.bottom - SHEET.top - 12)) + 6;
    ctx.fillRect(x, y, 2, 2);
  }
  // Lines: centre, hog, tee, back.
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(21,101,192,.45)";
  line(ctx, SHEET.left + 8, SHEET.centreY, SHEET.right - 8, SHEET.centreY);
  ctx.strokeStyle = "#c62828"; ctx.lineWidth = 5;
  line(ctx, SHEET.hogX, SHEET.top + 6, SHEET.hogX, SHEET.bottom - 6);
  ctx.fillStyle = "#c62828"; ctx.font = "bold 13px Georgia";
  ctx.fillText("HOG LINE", SHEET.hogX - 34, SHEET.top + 24);
  ctx.strokeStyle = "rgba(21,101,192,.6)"; ctx.lineWidth = 2;
  line(ctx, SHEET.teeX, SHEET.top + 6, SHEET.teeX, SHEET.bottom - 6);
  line(ctx, SHEET.backX, SHEET.top + 6, SHEET.backX, SHEET.bottom - 6);
  // The house: 12-foot, 8-foot, 4-foot rings and the button.
  ring(ctx, SHEET.houseR, "#1565c0");
  ring(ctx, SHEET.eightR, "#ffffff");
  ring(ctx, SHEET.fourR, "#c62828");
  ring(ctx, SHEET.buttonR, "#ffffff");
  ctx.fillStyle = "#0b1d2e";
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 4, 0, 7); ctx.fill();
  // Hack.
  ctx.fillStyle = "#37474f";
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 8, 34, 16, 4); ctx.fill();
  ctx.fillStyle = "#eceff1"; ctx.font = "bold 12px Georgia";
  ctx.fillText("HACK", SHEET.hackX - 22, SHEET.centreY + 34);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function ring(ctx, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(11,29,46,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
}

export function drawStone(ctx, s, counting) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = "rgba(11,29,46,.28)";
  ctx.beginPath(); ctx.ellipse(3, 5, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(-5, -6, 3, 0, 0, SHEET.stoneR);
  g.addColorStop(0, "#fafafa"); g.addColorStop(0.75, "#b0bec5"); g.addColorStop(1, "#78909c");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR, 0, 7); ctx.fill();
  ctx.strokeStyle = "#455a64"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.rotate(s.spin || 0);
  ctx.fillStyle = team.colour;
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, 7); ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = "#eceff1"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  line(ctx, -6, 0, 6, 0);
  ctx.restore();
  if (counting) {
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR + 5, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    // Distance to the button, in metres, so the count reads at a glance:
    // the 12-foot ring is 1.83 m in radius, which sets the scale.
    const metres = Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY) / SHEET.houseR * 1.83;
    ctx.fillStyle = "#0b1d2e"; ctx.font = "bold 13px Georgia"; ctx.textAlign = "center";
    const label = `${metres.toFixed(2)} m`;
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, s.x - w / 2, s.y - SHEET.stoneR - 26, w, 19, 6);
    ctx.fillStyle = "rgba(255,224,130,.94)"; ctx.fill();
    ctx.fillStyle = "#0b1d2e"; ctx.fillText(label, s.x, s.y - SHEET.stoneR - 12);
    ctx.textAlign = "left";
  }
}

export function drawTrailAndBroom(ctx, state) {
  for (const p of state.trail) {
    ctx.fillStyle = `rgba(255,255,255,${0.5 * p.life})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(120,170,205,${0.55 * p.life})`; ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) line(ctx, p.x - 22, p.y + k * 4, p.x + 22, p.y + k * 4);
  }
  const s = state.stones.find((x) => x.moving && !x.out);
  if (s && state.sweeping) {
    const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp;
    const bx = s.x + ux * 40, by = s.y + uy * 40;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = "#ffb300";
    roundRect(ctx, -7, -24, 14, 48, 5); ctx.fill();
    ctx.strokeStyle = "#8d6e00"; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = "#ffe082"; ctx.lineWidth = 2;
    for (let k = -20; k <= 20; k += 5) line(ctx, -7, k, -15, k + 3);
    ctx.strokeStyle = "#6d4c41"; ctx.lineWidth = 5; ctx.lineCap = "round";
    line(ctx, 4, 0, 46, -34);
    ctx.restore();
    ctx.fillStyle = "#0b3d75"; ctx.font = "bold 17px Georgia";
    ctx.fillText("SWEEP! HARD!", bx - 52, by - 44);
  }
}

export function drawAim(ctx, state) {
  if (state.phase !== "aim" || state.turn !== "red") return;
  const { angle, power, turn } = state.aim;
  ctx.save();
  ctx.strokeStyle = "rgba(198,40,40,.75)"; ctx.lineWidth = 3; ctx.setLineDash([3, 9]);
  ctx.lineCap = "round"; ctx.beginPath();
  let x = SHEET.hackX, y = SHEET.centreY;
  let vx = Math.cos(angle) * power, vy = Math.sin(angle) * power;
  ctx.moveTo(x, y);
  for (let i = 0; i < 130; i++) {
    const sp = Math.hypot(vx, vy); if (sp < 8) break;
    const curl = 7.5 * turn * Math.min(2.2, 190 / Math.max(sp, 60));
    vx += (-vy / sp) * curl * 0.055; vy += (vx / sp) * curl * 0.055;
    const nsp = Math.max(0, sp - 47 * 0.055);
    vx = (vx / sp) * nsp; vy = (vy / sp) * nsp;
    x += vx * 0.055; y += vy * 0.055; ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = "#c62828"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, SHEET.stoneR, 0, 7); ctx.stroke();
  // Where the preview says the stone rests, and how far that is from the
  // button, so weight choices read as a call rather than a guess.
  const rest = Math.round(Math.hypot(x - SHEET.houseX, y - SHEET.houseY));
  const zone = rest <= SHEET.buttonR ? "on the button"
    : rest <= SHEET.fourR ? "in the 4-foot"
    : rest <= SHEET.eightR ? "in the 8-foot"
    : rest <= SHEET.houseR ? "in the 12-foot" : "outside the house";
  ctx.fillStyle = "#7f1d1d"; ctx.font = "bold 15px Georgia"; ctx.textAlign = "center";
  ctx.fillText(`rests ${zone}`, x, y - SHEET.stoneR - 10);
  ctx.textAlign = "left";
  ctx.restore();
}

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = "#0b1d2e";
  roundRect(ctx, 36, 22, 910, 78, 12); ctx.fill();
  ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#ffe082"; ctx.font = "bold 30px Georgia"; ctx.textAlign = "left";
  ctx.fillText("HOUSE OF STONES", 58, 58);
  ctx.font = "15px Georgia"; ctx.fillStyle = "#b3e5fc";
  ctx.fillText(`END ${Math.min(state.end, MATCH.ends)} OF ${MATCH.ends}   ${endStrip(state)}`, 58, 84);
  const counting = countingStones(state.stones);
  ctx.textAlign = "center";
  ctx.font = "bold 40px Georgia";
  ctx.fillStyle = "#ef5350"; ctx.fillText(String(state.score.red), 470, 66);
  ctx.fillStyle = "#eceff1"; ctx.font = "bold 24px Georgia"; ctx.fillText("—", 512, 62);
  ctx.fillStyle = "#42a5f5"; ctx.font = "bold 40px Georgia";
  ctx.fillText(String(state.score.blue), 554, 66);
  ctx.font = "bold 15px Georgia";
  ctx.fillStyle = "#ef9a9a"; ctx.fillText("RED (YOU)", 470, 88);
  ctx.fillStyle = "#90caf9"; ctx.fillText("BLUE (SKIP AI)", 566, 88);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffe082"; ctx.font = "bold 19px Georgia";
  ctx.fillText(`HAMMER: ${TEAMS[state.hammer].name}`, 922, 52);
  ctx.font = "16px Georgia"; ctx.fillStyle = "#eceff1";
  const countText = counting.team
    ? `${TEAMS[counting.team].name} counting ${counting.count}`
    : "no stones counting yet";
  ctx.fillText(countText, 922, 78);
  ctx.textAlign = "left";
  // Stones remaining, as pips under the sheet.
  for (const [team, y] of [["red", 636], ["blue", 668]]) {
    ctx.fillStyle = TEAMS[team].colour; ctx.font = "bold 16px Georgia";
    ctx.fillText(TEAMS[team].name, 40, y + 5);
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      const x = 112 + i * 34;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, 7);
      if (i < MATCH.stonesPerEnd - state.thrown[team]) {
        ctx.fillStyle = TEAMS[team].colour; ctx.fill();
        ctx.strokeStyle = "#eceff1"; ctx.lineWidth = 2; ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(236,239,241,.4)"; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  }
  ctx.fillStyle = "#eceff1"; ctx.font = "italic 17px Georgia";
  ctx.fillText(state.message, 420, 652);
  ctx.font = "14px Georgia"; ctx.fillStyle = "#90caf9";
  ctx.fillText("Mouse aims · wheel / ↑↓ weight · A/D turn · SPACE deliver, hold to sweep", 420, 680);
}

export function drawPanel(ctx, state) {
  const x = 966;
  ctx.fillStyle = "#10293f";
  roundRect(ctx, x, 22, 278, 676, 14); ctx.fill();
  ctx.strokeStyle = "#2e5a7d"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffe082"; ctx.font = "bold 21px Georgia";
  ctx.fillText(state.turn === "red" ? "YOUR STONE" : "BLUE TO PLAY", x + 22, 58);
  ctx.fillStyle = "#eceff1"; ctx.font = "15px Georgia";
  const shotNo = state.thrown[state.turn] + 1;
  ctx.fillText(`Stone ${Math.min(shotNo, 8)} of 8 · ${state.hammer === state.turn ? "with hammer" : "without hammer"}`, x + 22, 84);
  // Weight meter with named zones.
  ctx.font = "bold 14px Georgia"; ctx.fillStyle = "#b3e5fc";
  ctx.fillText("WEIGHT  (wheel / ↑↓)", x + 22, 116);
  const zones = [["GUARD", WEIGHTS.guard, "#66bb6a"], ["DRAW", WEIGHTS.draw, "#26a69a"],
    ["RAISE", WEIGHTS.raise, "#ffb300"], ["TAKE-OUT", WEIGHTS.takeout, "#ef5350"], ["PEEL", WEIGHTS.peel, "#ab47bc"]];
  const min = 205, max = 435, bw = 234;
  ctx.fillStyle = "#0b1d2e"; roundRect(ctx, x + 22, 132, bw, 20, 6); ctx.fill();
  for (const [label, w, colour] of zones) {
    const zx = x + 22 + ((w - min) / (max - min)) * bw;
    ctx.fillStyle = colour; ctx.fillRect(zx - 2, 132, 4, 20);
    ctx.font = "bold 10px Georgia";
    ctx.fillText(label, zx - 16, label === "DRAW" || label === "PEEL" ? 182 : 168);
  }
  const px = x + 22 + ((state.aim.power - min) / (max - min)) * bw;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(px, 126); ctx.lineTo(px - 8, 112); ctx.lineTo(px + 8, 112); ctx.closePath(); ctx.fill();
  ctx.font = "15px Georgia"; ctx.fillStyle = "#eceff1";
  ctx.fillText(`Turn: ${state.aim.turn > 0 ? "clockwise ↻ (curls down)" : "counter ↺ (curls up)"}`, x + 22, 198);
  ctx.fillText(`Aim line: ${(state.aim.angle * 180 / Math.PI).toFixed(1)}°`, x + 22, 222);
  // Buttons (hit boxes live in input.js, same coordinates).
  const buttons = [
    ["draw", "DRAW weight", 246], ["guard", "GUARD weight", 292],
    ["takeout", "TAKE-OUT weight", 338], ["turn", "Flip turn (A/D)", 384],
    ["deliver", "▶ DELIVER (Space)", 440], ["new", "New match (N)", 500],
  ];
  for (const [id, label, y] of buttons) {
    const hot = id === "deliver";
    ctx.fillStyle = hot ? "#c62828" : "#1c425f";
    roundRect(ctx, x + 22, y, 234, 38, 9); ctx.fill();
    ctx.strokeStyle = hot ? "#ffb300" : "#2e5a7d"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = `bold ${hot ? 18 : 15}px Georgia`;
    ctx.textAlign = "center"; ctx.fillText(label, x + 139, y + 25); ctx.textAlign = "left";
  }
  const advice = adviseShot(state);
  ctx.fillStyle = "#123a24"; roundRect(ctx, x + 22, 552, 234, 64, 9); ctx.fill();
  ctx.strokeStyle = "#66bb6a"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#a5d6a7"; ctx.font = "bold 15px Georgia";
  ctx.fillText(`SKIP CALLS: ${advice.call}`, x + 34, 578);
  ctx.fillStyle = "#eceff1"; ctx.font = "12px Georgia";
  ctx.fillText(advice.why.slice(0, 38), x + 34, 598);
  ctx.fillStyle = "#90caf9"; ctx.font = "13px Georgia";
  const lines = ["Sweep while sliding: hold SPACE", "— less drag, straighter line.", "",
    "Closest stone scores; every stone", "inside the opponent's best counts."];
  lines.forEach((l, i) => ctx.fillText(l, x + 22, 650 + i * 13));
  // House read: who is shot stone and by how much, updated every frame.
  const house = countingStones(state.stones);
  if (house.team) {
    const best = house.stones[0];
    const metres = Math.hypot(best.x - SHEET.houseX, best.y - SHEET.houseY) / SHEET.houseR * 1.83;
    ctx.fillStyle = "#ffe082"; ctx.font = "bold 14px Georgia";
    const margin = shotMargin(state);
    const lead = margin === null ? "unopposed" : `leads by ${margin.toFixed(2)} m`;
    ctx.fillText(`SHOT: ${TEAMS[house.team].name} ${metres.toFixed(2)} m · ${lead}`, x + 22, 634);
  }
}

export function drawOverlay(ctx, state) {
  if (!state.overlay) return;
  ctx.fillStyle = "rgba(6,20,34,.72)";
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#0b1d2e";
  roundRect(ctx, 330, 190, 620, 330, 18); ctx.fill();
  ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe082"; ctx.font = "bold 42px Georgia";
  ctx.fillText(state.overlay.title, 640, 272);
  ctx.fillStyle = "#eceff1"; ctx.font = "21px Georgia";
  state.overlay.lines.forEach((l, i) => ctx.fillText(l, 640, 318 + i * 32));
  // Classic end-by-end scorecard: a column per end, a row per team.
  const rows = scorecardRows(state);
  const cellW = 52, tableX = 640 - (cellW * (MATCH.ends + 2)) / 2, tableY = 408;
  ctx.font = "bold 15px Georgia";
  const header = ["", ...Array.from({ length: MATCH.ends }, (_, i) => String(i + 1)), "TOTAL"];
  header.forEach((h, i) => {
    ctx.fillStyle = "#90caf9";
    ctx.fillText(h, tableX + cellW * i + cellW / 2, tableY);
  });
  for (const [label, cells, total, colour, dy] of [
    ["RED", rows.red, state.score.red, "#ef5350", 26],
    ["BLUE", rows.blue, state.score.blue, "#42a5f5", 52],
  ]) {
    ctx.fillStyle = colour;
    ctx.fillText(label, tableX + cellW / 2, tableY + dy);
    cells.forEach((c, i) => {
      ctx.fillStyle = c === "·" ? "rgba(236,239,241,.35)" : "#eceff1";
      ctx.fillText(c, tableX + cellW * (i + 1) + cellW / 2, tableY + dy);
    });
    ctx.fillStyle = "#ffe082"; ctx.font = "bold 19px Georgia";
    ctx.fillText(String(total), tableX + cellW * (MATCH.ends + 1) + cellW / 2, tableY + dy);
    ctx.font = "bold 15px Georgia";
  }
  ctx.fillStyle = "#90caf9"; ctx.font = "bold 18px Georgia";
  ctx.fillText(state.overlay.hint, 640, 496);
  ctx.textAlign = "left";
}
