import type { Neighbour, Roof } from "./World";

export type Actor = Neighbour & {
  walking: boolean;
  frame: number;
  facing: 1 | -1;
  stride: number;
};
const SPEEDS = [130, 180, 115, 125, 200, 0];
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));

export function initialActors(people: Neighbour[]): Actor[] {
  return people.map((p) => ({
    ...p,
    walking: false,
    frame: 0,
    facing: 1,
    stride: 0,
  }));
}

/** Keep a person's place in the queue. A small step is possible; moving a seat isn't. */
export function waitingArea(people: Neighbour[], index: number) {
  const home = people[index].x;
  return {
    left: Math.max(
      home - 90,
      index ? (people[index - 1].x + home) / 2 + 52 : 80,
    ),
    right: Math.min(
      home + 90,
      index < people.length - 1 ? (people[index + 1].x + home) / 2 - 52 : 1840,
    ),
  };
}

function shadeTarget(
  actor: Actor,
  homes: Neighbour[],
  index: number,
  roofs: Roof[],
  offset: number,
) {
  const home = homes[index];
  if (home.id === 5) return home.x;
  const area = waitingArea(homes, index);
  const choices = roofs.flatMap((roof) => {
    const left = Math.max(area.left, roof.x + offset - roof.width / 2 + 50);
    const right = Math.min(area.right, roof.x + offset + roof.width / 2 - 50);
    if (left > right) return [];
    const comfortable = roof.x + offset + (home.id % 2 ? 65 : -65);
    return [clamp(comfortable, left, right)];
  });
  return (
    choices.sort((a, b) => Math.abs(a - actor.x) - Math.abs(b - actor.x))[0] ??
    home.x
  );
}

export function stepActors(
  actors: Actor[],
  homes: Neighbour[],
  roofs: Roof[],
  offset: number,
  dt: number,
): Actor[] {
  let changed = false;
  const next = actors.map((actor, index) => {
    const target = shadeTarget(actor, homes, index, roofs, offset);
    const distance = target - actor.x;
    const step =
      Math.sign(distance) *
      Math.min(Math.abs(distance), SPEEDS[actor.id] * clamp(dt, 0, 0.06));
    const walking = Math.abs(step) > 0.05;
    if (!walking && !actor.walking) return actor;
    changed = true;
    const stride = actor.stride + Math.abs(step);
    return {
      ...actor,
      x: actor.x + step,
      walking,
      stride,
      frame: Math.floor(stride / 18) % 4,
      facing: (step < 0 ? -1 : step > 0 ? 1 : actor.facing) as 1 | -1,
    };
  });
  return changed ? next : actors;
}
