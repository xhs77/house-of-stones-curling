// Mouse and keyboard: aim with the mouse, weight with the wheel, sweep by holding.
import { SHEET, WEIGHTS } from "./config.js";

const BUTTONS = [
  ["draw", 988, 246], ["guard", 988, 292], ["takeout", 988, 338],
  ["turn", 988, 384], ["deliver", 988, 440], ["new", 988, 500],
];

export function attachInput(canvas, state, actions) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width),
             y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener("mousemove", (e) => {
    const p = pos(e);
    if (state.phase === "aim" && state.turn === "red" && p.x < 950) {
      state.aim.angle = Math.atan2(p.y - SHEET.centreY, Math.max(p.x, SHEET.hackX + 40) - SHEET.hackX);
    }
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (state.phase === "aim") {
      state.aim.power = clamp(state.aim.power - Math.sign(e.deltaY) * 3, 205, 435);
    }
  }, { passive: false });
  canvas.addEventListener("mousedown", (e) => {
    const p = pos(e);
    for (const [id, bx, by] of BUTTONS) {
      if (p.x >= bx && p.x <= bx + 234 && p.y >= by && p.y <= by + 38) { actions.button(id); return; }
    }
    if (state.phase === "sliding") state.sweeping = true;
    if (state.overlay) actions.advance();
  });
  window.addEventListener("mouseup", () => { state.sweeping = false; });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      if (state.overlay) actions.advance();
      else if (state.phase === "aim" && state.turn === "red") actions.deliver();
      else if (state.phase === "sliding") state.sweeping = true;
    }
    if (e.key === "a" || e.key === "A") state.aim.turn = -1;
    if (e.key === "d" || e.key === "D") state.aim.turn = 1;
    if (e.key === "ArrowUp") state.aim.power = clamp(state.aim.power + 3, 205, 435);
    if (e.key === "ArrowDown") state.aim.power = clamp(state.aim.power - 3, 205, 435);
    if (e.key === "ArrowLeft") state.aim.angle -= 0.004;
    if (e.key === "ArrowRight") state.aim.angle += 0.004;
    if (e.key === "n" || e.key === "N") actions.button("new");
    if (e.key === "1") state.aim.power = WEIGHTS.draw;
    if (e.key === "2") state.aim.power = WEIGHTS.guard;
    if (e.key === "3") state.aim.power = WEIGHTS.takeout;
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") state.sweeping = false;
  });
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
