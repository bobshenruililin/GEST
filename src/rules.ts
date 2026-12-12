import { coveredByRoof } from "./World";
import type { Neighbour, Roof } from "./World";
export const WAVE_SECONDS = 15;
export const GAME_SECONDS = WAVE_SECONDS * 3;
export const AFTERNOON = 4;
export type Level = {
  en: string;
  zh: string;
  noteEn: string;
  noteZh: string;
  offset: number;
  people: Neighbour[];
  crossing?: number;
};
const crowd = (xs: number[], ids = [0, 1, 2, 3, 4, 5]) =>
  xs.map((x, i) => ({ x, id: ids[i] }));
export const LEVELS: Level[] = [
  {
    en: "First, the queue.",
    zh: "先照顧等車嘅人。",
    noteEn: "Drag the roofs. Watch who steps into shade.",
    noteZh: "移動帳篷，睇吓街坊點行入陰涼位。",
    offset: 0,
    people: crowd([400, 920, 1450], [0, 1, 2]),
  },
  {
    en: "Somewhere to sit.",
    zh: "有陰涼，仲要有位坐。",
    noteEn: "Granny Chan is joining the queue. Bring shade to her seat.",
    noteZh: "陳婆婆嚟等車。幫佢嘅座位遮陰。",
    offset: 0,
    people: crowd([300, 600, 1280, 1600], [0, 1, 2, 5]),
  },
  {
    en: "The sun has other plans.",
    zh: "太陽轉咗位。",
    noteEn: "The roof stayed put. Its shadow didn’t.",
    noteZh: "帳篷冇郁，但影子移咗位。",
    offset: 110,
    people: crowd([280, 500, 800, 1000, 1360, 1570]),
  },
  {
    en: "Mind the crossing.",
    zh: "留條路俾人過。",
    noteEn: "Shade the queue. Leave a gap above the stripes.",
    noteZh: "幫街坊遮陰，斑馬線上面要留空。",
    crossing: 1328,
    offset: -100,
    people: crowd([260, 570, 860, 1100, 1490, 1680]),
  },
  {
    en: "Later in the afternoon.",
    zh: "下晝再嚟睇。",
    noteEn: "The crossing has moved. Can you keep it clear as the sun shifts?",
    noteZh: "斑馬線搬咗，太陽又轉位，仲遮唔遮到大家？",
    crossing: 595,
    offset: 140,
    people: crowd([310, 455, 850, 1130, 1430, 1680]),
  },
  {
    en: "Will it last?",
    zh: "過一陣，仲有冇陰涼？",
    noteEn: "Place the roofs, then watch a whole afternoon in 4 seconds.",
    noteZh: "放好帳篷，再用 4 秒睇一個下午嘅影子。",
    offset: 0,
    people: crowd([330, 450, 830, 940, 1370, 1490]),
  },
];
export const ARCADE_PEOPLE = crowd([300, 520, 810, 1030, 1400, 1620]);
export function freshRoofs(): Roof[] {
  return [
    { x: 280, width: 400, art: "awning-mint" },
    { x: 700, width: 350, art: "awning-lilac" },
    { x: 1150, width: 500, art: "awning-coral" },
  ];
}
export const roofClamp = (x: number, width: number) =>
  Math.max(width / 2 + 20, Math.min(1900 - width / 2, x));
export const ROOF_GAP = 8;
export const CROSSING_HALF = 56;
export function crossingClear(roofs: Roof[], crossing?: number) {
  return (
    crossing === undefined ||
    roofs.every((r) => Math.abs(r.x - crossing) >= r.width / 2 + CROSSING_HALF)
  );
}
/** Solid roofs keep their order. A dragged roof can push its neighbours, but never leave the street. */
export function roofLimits(roofs: Roof[], id: number) {
  const left =
    20 +
    roofs.slice(0, id).reduce((sum, r) => sum + r.width + ROOF_GAP, 0) +
    roofs[id].width / 2;
  const right =
    1900 -
    roofs.slice(id + 1).reduce((sum, r) => sum + r.width + ROOF_GAP, 0) -
    roofs[id].width / 2;
  return { left, right };
}
export function shiftRoofs(roofs: Roof[], id: number, target: number): Roof[] {
  const next = roofs.map((r) => ({ ...r }));
  const { left, right } = roofLimits(roofs, id);
  next[id].x = Math.max(left, Math.min(right, target));
  if (next[id].x > roofs[id].x) {
    for (let i = id + 1; i < next.length; i++)
      next[i].x = Math.max(
        next[i].x,
        next[i - 1].x + (next[i - 1].width + next[i].width) / 2 + ROOF_GAP,
      );
  } else {
    for (let i = id - 1; i >= 0; i--)
      next[i].x = Math.min(
        next[i].x,
        next[i + 1].x - (next[i + 1].width + next[i].width) / 2 - ROOF_GAP,
      );
  }
  return next;
}
export const getCoverage = (
  people: Neighbour[],
  roofs: Roof[],
  offset: number,
) => people.map((p) => coveredByRoof(p.x, roofs, offset));
const SEQUENCE = [0, 1, 2, 0, 2, 1, 0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2];
// Every shower has a shared destination, but each sun crosses the roof independently.
// The next pair is signalled before the final row lands. No two pairs need one roof at once.
const SHOWERS = [
  [2, 3, 2, 4, 3, 5, 9, 3, 4, 3, 5, 2, 4, 5, 9],
  [3, 4, 5, 3, 6, 9, 4, 5, 3, 6, 4, 9, 5, 3, 4, 6, 5, 9],
  [4, 5, 6, 9, 3, 6, 5, 9, 4, 6, 5, 9, 6, 4, 6, 9, 5, 6, 5, 9, 6, 4, 6, 9],
];
export type SunDrop = { id: number; dx: number; start: number; impact: number };
function formation(size: number, first: number, beat: number) {
  // Stagger the rows in a fan. These same x offsets drive the illustration and collision.
  const drops: SunDrop[] = [];
  const rows = Math.ceil(size / 3);
  for (let row = 0; row < rows; row++) {
    const columns = Math.ceil((size - drops.length) / (rows - row));
    for (let c = 0; c < columns; c++) {
      const side = c - (columns - 1) / 2;
      const dx = side * 114 + (rows > 1 ? (row % 2 === 0 ? -19 : 19) : 0);
      const impact =
        0.88 - (rows - 1 - row) * 0.145 + side * (beat % 2 ? 0.026 : -0.026);
      drops.push({ id: first + drops.length, dx, start: row * 0.145, impact });
    }
  }
  return drops;
}
const scheduled = SHOWERS.flatMap((sizes, wave) =>
  sizes.map((size, index) => ({ size, wave, index })),
);
export const TOTAL_SHOTS = scheduled.reduce((n, v) => n + v.size, 0);
export const VOLLEYS = scheduled.map(({ size, index, wave }, beat) => {
  const first = scheduled.slice(0, beat).reduce((n, v) => n + v.size, 0);
  const period = WAVE_SECONDS / SHOWERS[wave].length;
  const group = SEQUENCE[beat % SEQUENCE.length];
  return {
    wave,
    beat,
    group,
    period,
    start: wave * WAVE_SECONDS + index * period,
    drops: formation(size, first, beat),
  };
});
export function aimFor(people: Neighbour[], group: number, offset: number) {
  return (people[group * 2].x + people[group * 2 + 1].x) / 2 - offset;
}
export function sunLands(
  people: Neighbour[],
  group: number,
  roof: Roof,
  offset: number,
  dx = 0,
) {
  const x = aimFor(people, group, offset) + dx;
  const hit = Math.abs(x - roof.x) <= roof.width / 2 - 24;
  const perfect =
    hit &&
    people
      .slice(group * 2, group * 2 + 2)
      .every((p) => coveredByRoof(p.x, [roof], offset));
  return { x, hit, perfect };
}
export function waveAt(t: number) {
  t = Math.max(0, Math.min(t, GAME_SECONDS));
  const wave = Math.min(2, Math.floor(t / WAVE_SECONDS));
  const sizes = SHOWERS[wave];
  const index = Math.min(
    sizes.length - 1,
    Math.floor(
      ((t - wave * WAVE_SECONDS) * sizes.length) / WAVE_SECONDS + 1e-9,
    ),
  );
  const beat =
    index +
    (wave === 0
      ? 0
      : wave === 1
        ? SHOWERS[0].length
        : SHOWERS[0].length + SHOWERS[1].length);
  const volley = VOLLEYS[beat];
  const next = VOLLEYS[beat + 1];
  const progress = Math.min(1, Math.max(0, (t - volley.start) / volley.period));
  return {
    ...volley,
    progress,
    next: next?.group ?? volley.group,
    warning: !!next && progress >= 0.48,
    offset:
      wave === 0
        ? 0
        : Math.sin(t / (wave === 1 ? 2.4 : 1.8)) * (wave === 1 ? 74 : 112),
  };
}

// A long frame can cross several landing times, including a row just before a wave change.
export function landings(from: number, to: number) {
  const events = [];
  const start = waveAt(from).beat,
    end = waveAt(to).beat;
  for (let i = start; i <= end; i++) {
    const v = VOLLEYS[i];
    for (const drop of v.drops) {
      const at = v.start + drop.impact * v.period;
      if (at > from && at <= to) events.push({ at, drop, volley: v });
    }
  }
  return events.sort((a, b) => a.at - b.at);
}
export function arcadeStep(
  t: number,
  dt: number,
  roof: Roof,
  people: Neighbour[] = ARCADE_PEOPLE,
) {
  const state = waveAt(t);
  const duration = Math.max(0, Math.min(dt, 0.1, GAME_SECONDS - t));

  const count = people
    .slice(state.group * 2, state.group * 2 + 2)
    .filter((p) => coveredByRoof(p.x, [roof], state.offset)).length;
  return { earned: count * duration, possible: 2 * duration };
}
export const testOffset = (seconds: number) =>
  Math.sin((seconds / AFTERNOON) * Math.PI * 2) * 75;
export function readBest() {
  try {
    return Math.max(
      0,
      Math.min(
        100,
        Number(localStorage.getItem("shade-shift-nine-best") || 0) || 0,
      ),
    );
  } catch {
    return 0;
  }
}
export function writeBest(n: number) {
  const value = Math.max(readBest(), n);
  try {
    localStorage.setItem("shade-shift-nine-best", String(value));
  } catch {
    /* local storage is optional */
  }
  return value;
}
