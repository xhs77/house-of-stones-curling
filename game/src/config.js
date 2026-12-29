// Sheet geometry and tuning for House of Stones.
// The sheet runs left (hack) to right (house), seen from above.
export const SHEET = {
  left: 36, right: 946, top: 118, bottom: 612,
  hackX: 118, centreY: 365,
  houseX: 818, houseY: 365,
  houseR: 112, eightR: 82, fourR: 52, buttonR: 20,
  hogX: 612, teeX: 818, backX: 930,
  stoneR: 16,
};
export const TEAMS = {
  red:  { name: "RED",  colour: "#c62828", dark: "#7f1414", light: "#ef9a9a" },
  blue: { name: "BLUE", colour: "#1565c0", dark: "#0b3d75", light: "#90caf9" },
};
export const MATCH = { ends: 8, stonesPerEnd: 8 };
export const PHYSICS = {
  friction: 47,          // px/s^2 of ice drag on a sliding stone
  sweepFriction: 0.52,   // sweeping cuts drag to about half
  curl: 7.5,             // lateral px/s^2 from the turn, grows as stone slows
  restitution: 0.92,     // stone-on-stone bounce
  stopSpeed: 4,
};
export const WEIGHTS = {
  guard: 232, draw: 256, raise: 282, takeout: 352, peel: 405,
};
