import { coveredByRoof } from "./World";
import type { Neighbour, Roof } from "./World";
export const GAME_SECONDS = 135;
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
    noteEn: "Place the roofs, then watch a whole afternoon in 12 seconds.",
    noteZh: "放好帳篷，再用 12 秒睇一個下午嘅影子。",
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
const SHOTS = [15, 20, 28];
export const TOTAL_SHOTS = SHOTS.reduce((n, v) => n + v, 0);
export const IMPACT = 0.71;
export function aimFor(people: Neighbour[], group: number, offset: number) {
  return (people[group * 2].x + people[group * 2 + 1].x) / 2 - offset;
}
export function sunLands(
  people: Neighbour[],
  group: number,
  roof: Roof,
  offset: number,
) {
  const x = aimFor(people, group, offset);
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
  const wave = Math.min(2, Math.floor(t / 45));
  const local = t - wave * 45;
  const resting = wave > 0 && local < 3;
  const playTime = Math.max(0, local - (wave > 0 ? 3 : 0));
  const period = (wave === 0 ? 45 : 42) / SHOTS[wave];
  const index = Math.min(SHOTS[wave] - 1, Math.floor(playTime / period + 1e-9));
  const beat = index + SHOTS.slice(0, wave).reduce((n, v) => n + v, 0);
  const group = SEQUENCE[beat % SEQUENCE.length];
  const next = SEQUENCE[(beat + 1) % SEQUENCE.length];
  const progress = Math.max(0, (playTime - index * period) / period);
  return {
    wave,
    beat,
    progress,
    resting,
    group,
    next,
    warning: !resting && index < SHOTS[wave] - 1 && progress >= IMPACT,
    offset:
      wave === 0
        ? 0
        : Math.sin(t / (wave === 1 ? 7 : 5)) * (wave === 1 ? 90 : 130),
  };
}
export function arcadeStep(
  t: number,
  dt: number,
  roof: Roof,
  people: Neighbour[] = ARCADE_PEOPLE,
) {
  const state = waveAt(t);
  const duration = Math.max(0, Math.min(dt, 0.1, GAME_SECONDS - t));
  if (state.resting) return { earned: 0, possible: 0 };
  const count = people
    .slice(state.group * 2, state.group * 2 + 2)
    .filter((p) => coveredByRoof(p.x, [roof], state.offset)).length;
  return { earned: count * duration, possible: 2 * duration };
}
export const testOffset = (seconds: number) =>
  Math.sin((seconds / 12) * Math.PI * 2) * 75;
export function readBest() {
  try {
    return Math.max(
      0,
      Math.min(
        100,
        Number(localStorage.getItem("shade-shift-v3-best") || 0) || 0,
      ),
    );
  } catch {
    return 0;
  }
}
export function writeBest(n: number) {
  const value = Math.max(readBest(), n);
  try {
    localStorage.setItem("shade-shift-v3-best", String(value));
  } catch {
    /* local storage is optional */
  }
  return value;
}
