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
    en: "A longer queue.",
    zh: "條隊長咗。",
    noteEn: "Same three roofs. A little more space between neighbours.",
    noteZh: "同樣三個帳篷，街坊之間多咗距離。",
    offset: -100,
    people: crowd([260, 570, 860, 1100, 1420, 1680]),
  },
  {
    en: "Later in the afternoon.",
    zh: "下晝再嚟睇。",
    noteEn: "Can your design keep up with this new angle?",
    noteZh: "陽光換個角度，仲遮唔遮到大家？",
    offset: 140,
    people: crowd([310, 600, 850, 1130, 1430, 1680]),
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
const SEQUENCE = [0, 1, 2, 0, 2, 1, 0, 1, 2, 1, 0, 2, 1, 2, 0];
export function waveAt(t: number) {
  const wave = Math.min(2, Math.floor(t / 45));
  const local = t - wave * 45;
  const resting = wave > 0 && local < 3;
  const playTime = Math.max(0, local - (wave > 0 ? 3 : 0));
  const period = [4.5, 3.4, 2.6][wave];
  const index = Math.floor(playTime / period);
  const group = SEQUENCE[(index + wave * 3) % SEQUENCE.length];
  const next = SEQUENCE[(index + 1 + wave * 3) % SEQUENCE.length];
  return {
    wave,
    beat: wave * 100 + index,
    resting,
    group,
    next,
    warning: !resting && playTime % period > period - 0.9,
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
        Number(localStorage.getItem("shade-shift-v2-best") || 0) || 0,
      ),
    );
  } catch {
    return 0;
  }
}
export function writeBest(n: number) {
  const value = Math.max(readBest(), n);
  try {
    localStorage.setItem("shade-shift-v2-best", String(value));
  } catch {
    /* local storage is optional */
  }
  return value;
}
