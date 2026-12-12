import { describe, it, expect } from "vitest";
import { coveredByRoof } from "../src/World";
import { initialActors, stepActors, waitingArea } from "../src/crowd";
import {
  LEVELS,
  freshRoofs,
  getCoverage,
  testOffset,
  GAME_SECONDS,
  waveAt,
  arcadeStep,
  ARCADE_PEOPLE,
  roofClamp,
  shiftRoofs,
  ROOF_GAP,
  crossingClear,
  sunLands,
  TOTAL_SHOTS,
} from "../src/rules";

describe("the shared shade geometry", () => {
  it("uses the shadow position and leaves room for the whole waiting spot", () => {
    const roof = [{ x: 600, width: 400, art: "awning-mint" as const }];
    expect(coveredByRoof(450, roof, -100)).toBe(true);
    expect(coveredByRoof(450, roof, 100)).toBe(false);
    expect(coveredByRoof(776, roof, 0)).toBe(true);
    expect(coveredByRoof(777, roof, 0)).toBe(false);
  });
  it("keeps every complete roof inside the street", () => {
    for (const roof of freshRoofs()) {
      expect(roofClamp(-1000, roof.width) - roof.width / 2).toBe(20);
      expect(roofClamp(3000, roof.width) + roof.width / 2).toBe(1900);
    }
  });
  it("warns about the actual next pair in every wave", () => {
    const beats = new Set<number>();
    for (let i = 1; i < GAME_SECONDS * 100; i++) {
      const current = waveAt(i / 100),
        last = waveAt((i - 1) / 100);
      if (!current.resting) beats.add(current.beat);
      if (current.beat === last.beat || current.resting) continue;
      expect(last.warning).toBe(true);
      expect(last.next).toBe(current.group);
      expect(last.group).not.toBe(current.group);
    }
    expect(beats.size).toBe(TOTAL_SHOTS);
  });
  it("separates an edge catch from a catch covering the full pair", () => {
    const roof = { ...freshRoofs()[0], x: 410 };
    expect(sunLands(ARCADE_PEOPLE, 0, roof, 0)).toMatchObject({
      hit: true,
      perfect: true,
    });
    expect(sunLands(ARCADE_PEOPLE, 0, roof, 113)).toMatchObject({
      hit: true,
      perfect: false,
    });
    expect(sunLands(ARCADE_PEOPLE, 0, { ...roof, x: 710 }, 0).hit).toBe(false);
  });
  it("does not award score for a missing frame or after the game ends", () => {
    expect(waveAt(-0.016)).toEqual(waveAt(0));
    const roof = { x: 410, width: 520, art: "awning-coral" as const };
    expect(arcadeStep(0, 100, roof)).toEqual({ earned: 0.2, possible: 0.2 });
    expect(arcadeStep(135, 0.1, roof)).toEqual({ earned: 0, possible: 0 });
    expect(arcadeStep(46, 0.1, roof)).toEqual({ earned: 0, possible: 0 });
  });
});
describe("rebuilt street rules", () => {
  it("has reachable solutions for every street situation", () => {
    const solutions = [
      [400, 920, 1450],
      [450, 950, 1440],
      [280, 790, 1355],
      [515, 1080, 1650],
      [315, 850, 1415],
      [390, 885, 1430],
    ];
    LEVELS.forEach((level, i) => {
      const roofs = freshRoofs().map((r, j) => ({ ...r, x: solutions[i][j] }));
      expect(crossingClear(roofs, level.crossing)).toBe(true);
      if (level.crossing)
        expect(crossingClear(freshRoofs(), level.crossing)).toBe(false);
      expect(
        getCoverage(level.people, roofs, level.offset).every(Boolean),
        level.en,
      ).toBe(true);
    });
  });
  it("allows a design that shades everyone for the entire afternoon test", () => {
    const roofs = freshRoofs().map((r, i) => ({
      ...r,
      x: [390, 885, 1430][i],
    }));
    for (let s = 0; s <= 12; s += 0.05)
      expect(
        getCoverage(LEVELS[5].people, roofs, testOffset(s)).every(Boolean),
      ).toBe(true);
  });
  it("includes two recovery breaks and three progressively quicker waves", () => {
    expect(waveAt(46).resting).toBe(true);
    expect(waveAt(91).resting).toBe(true);
    expect(waveAt(49).resting).toBe(false);
    expect(waveAt(120).wave).toBe(2);
    expect(GAME_SECONDS).toBe(135);
  });
  it("can earn a perfect game score; rest time is excluded", () => {
    let earned = 0,
      possible = 0;
    for (let i = 0; i < GAME_SECONDS * 100; i++) {
      const time = i / 100;
      const state = waveAt(time);
      const pair = ARCADE_PEOPLE.slice(state.group * 2, state.group * 2 + 2);
      const center = (pair[0].x + pair[1].x) / 2 - state.offset;
      const points = arcadeStep(time, 0.01, {
        x: center,
        width: 520,
        art: "awning-coral",
      });
      earned += points.earned;
      possible += points.possible;
    }
    expect(possible).toBeCloseTo(258, 1);
    expect(earned).toBeCloseTo(possible, 1);
  });
});

describe("physical roof contact", () => {
  it("pushes the next roof instead of crossing it", () => {
    const original = freshRoofs();
    const moved = shiftRoofs(original, 0, 500);
    expect(moved[1].x).toBeGreaterThan(original[1].x);
    expect(moved[2].x).toBeGreaterThan(original[2].x);
    expect(original[0].x).toBe(280);
    expect(moved[1].x - moved[0].x).toBeCloseTo(
      (moved[1].width + moved[0].width) / 2 + ROOF_GAP,
    );
  });
  it("keeps all roofs solid and in bounds after repeated pushes at either edge", () => {
    let roofs = freshRoofs();
    for (let step = 0; step < 120; step++) {
      roofs = shiftRoofs(roofs, step % 3, step % 2 === 0 ? -200 : 2200);
      expect(roofs[0].x - roofs[0].width / 2).toBeGreaterThanOrEqual(20);
      expect(roofs[2].x + roofs[2].width / 2).toBeLessThanOrEqual(1900);
      for (let i = 1; i < 3; i++)
        expect(roofs[i].x - roofs[i - 1].x).toBeGreaterThanOrEqual(
          (roofs[i].width + roofs[i - 1].width) / 2 + ROOF_GAP,
        );
    }
  });
});

describe("neighbours move into nearby shade", () => {
  it("uses different walking speeds and advances poses with distance", () => {
    const homes = [
      { id: 0, x: 300 },
      { id: 1, x: 800 },
    ];
    const roofs = [
      { x: 440, width: 400, art: "awning-mint" as const },
      { x: 900, width: 350, art: "awning-lilac" as const },
    ];
    const start = initialActors(homes);
    const next = stepActors(start, homes, roofs, 0, 0.05);
    expect(next[0].x - homes[0].x).toBeCloseTo(6.5);
    expect(next[1].x - homes[1].x).toBeCloseTo(9);
    expect(next.every((p) => p.walking)).toBe(true);
    const later = stepActors(
      stepActors(next, homes, roofs, 0, 0.05),
      homes,
      roofs,
      0,
      0.05,
    );
    expect(later[0].frame).not.toBe(next[0].frame);
  });
  it("keeps the seat fixed and nobody crosses another person's waiting space", () => {
    const homes = ARCADE_PEOPLE;
    let actors = initialActors(homes);
    for (let i = 0; i < 600; i++) {
      actors = stepActors(
        actors,
        homes,
        [{ x: 200 + (i % 200) * 8, width: 520, art: "awning-coral" }],
        Math.sin(i / 30) * 130,
        0.016,
      );
      actors.forEach((p, index) => {
        const area = waitingArea(homes, index);
        expect(p.x).toBeGreaterThanOrEqual(area.left);
        expect(p.x).toBeLessThanOrEqual(area.right);
        if (index)
          expect(p.x - actors[index - 1].x).toBeGreaterThanOrEqual(104);
      });
      expect(actors[5].x).toBe(homes[5].x);
      expect(actors[5].walking).toBe(false);
    }
  });
  it("doesn't solve the opening puzzle by waiting, and scores the visible people", () => {
    let actors = initialActors(LEVELS[0].people);
    for (let i = 0; i < 300; i++)
      actors = stepActors(actors, LEVELS[0].people, freshRoofs(), 0, 0.016);
    expect(getCoverage(actors, freshRoofs(), 0).every(Boolean)).toBe(false);
    const roof = { x: 410, width: 520, art: "awning-coral" as const };
    const moved = ARCADE_PEOPLE.map((p) => ({ ...p, x: p.x + 500 }));
    expect(arcadeStep(0, 0.1, roof, moved).earned).toBe(0);
    expect(arcadeStep(0, 0.1, roof).earned).toBe(0.2);
  });
});

import { PlazaGame, TOTAL, generatePattern } from "../src/plaza/game";
describe("Valencia", () => {
  it("gives the visitor an untimed practice and never pays out for a premature or repeated sweep", () => {
    const game = new PlazaGame();
    game.start();
    for (let frame = 0; frame < 800; frame++) game.tick(1 / 30);
    expect(game.phase).toBe("lineup");
    game.sweep();
    expect(game.score).toBe(0);
    game.steer(-1);
    for (let frame = 0; frame < 300; frame++) game.tick(1 / 30);
    expect(game.ready).toBe(true);
    game.sweep();
    expect(game.score).toBe(150);
    game.sweep();
    game.tick(0.01);
    expect(game.splashes).toBe(1);
    game.paused = true;
    const state = JSON.stringify(game);
    game.tick(1);
    game.sweep();
    game.steer(1);
    expect(JSON.stringify(game)).toBe(state);
  });
  it("can play every pass cleanly, including the late turns, and start again", () => {
    for (const fps of [20, 60, 120]) {
      const g = new PlazaGame();
      g.start();
      const stages = new Set();
      let seconds = 0;
      while (g.phase !== "finish" && seconds < 180) {
        if (g.phase === "lineup" || g.phase === "charge") g.steer(g.primary);
        if (g.phase === "charge" && g.age >= g.travel) g.sweep();
        stages.add(g.round);
        seconds += 1 / fps;
        g.tick(1 / fps);
      }
      expect(g.phase).toBe("finish");
      expect(seconds).toBeGreaterThan(120);
      expect(stages.size).toBe(3);
      expect(g.perfects).toBe(TOTAL);
      expect(g.longest).toBe(TOTAL);
      expect(g.score).toBe(5850);
      g.start();
      expect(g.score + g.pass + g.splashes + g.streak + g.longest).toBe(0);
    }
  });
  it("offers a wider window after a miss and keeps advancing when a player misses", () => {
    const g = new PlazaGame();
    g.start();
    g.steer(-1);
    for (let i = 0; i < 150; i++) g.tick(1 / 30);
    g.sweep();
    const initial = g.early;
    while (g.pass < 2 && g.time < 20) g.tick(1 / 30);
    expect(g.streak).toBe(0);
    expect(g.early).toBeGreaterThan(initial);
    while (g.phase !== "finish" && g.time < 200) g.tick(1 / 30);
    expect(g.phase).toBe("finish");
    expect(g.splashes).toBe(1);
  });
  it("uses all three tiles and never stays put even with a repetitive random source", () => {
    for (const random of [() => 0, () => 1]) {
      const p = generatePattern(random);
      for (let i = 1; i < p.length; i++) {
        expect(p[i]).not.toBe(p[i - 1]);
        if (i > 3) expect(new Set(p.slice(i - 4, i + 1)).size).toBe(3);
      }
    }
  });
});
