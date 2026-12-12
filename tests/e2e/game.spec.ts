import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
const SOLUTIONS = [
  [400, 920, 1450],
  [450, 950, 1440],
  [280, 790, 1355],
  [515, 1080, 1650],
  [315, 850, 1415],
  [390, 885, 1430],
];
async function point(page: Page, x: number, y: number) {
  return page.locator(".street-world").evaluate(
    (el, position) => {
      const s = el as SVGSVGElement,
        p = s.createSVGPoint();
      p.x = position.x;
      p.y = position.y;
      const out = p.matrixTransform(s.getScreenCTM()!);
      return { x: out.x, y: out.y };
    },
    { x, y },
  );
}
async function drag(page: Page, id: number, to: number) {
  const roof = page.getByTestId(`awning-${id}`),
    box = (await page.getByTestId(`awning-hit-${id}`).boundingBox())!;
  const from = Number(await roof.getAttribute("data-x"));
  const dx =
    ((to - from) * (await page.locator(".street-world").boundingBox())!.width) /
    1920;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  await expect(roof).toHaveAttribute("data-x", String(to));
}

test("all six puzzle situations, afternoon test and replay", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "Build a shady street" }).click();
  for (let level = 0; level < 6; level++) {
    await page.clock.runFor(1250);
    if (level === 3 || level === 4) {
      await expect(page.locator(".crossing")).toHaveAttribute(
        "data-clear",
        "false",
      );
      await expect(
        page.getByRole("button", { name: "See what changes" }),
      ).toBeDisabled();
    }
    for (let i = 0; i < 3; i++) await drag(page, i, SOLUTIONS[level][i]);
    if (level === 3 || level === 4)
      await expect(page.locator(".crossing")).toHaveAttribute(
        "data-clear",
        "true",
      );
    const expected = level === 0 ? 3 : level === 1 ? 4 : 6;
    await expect(page.getByTestId("coverage")).toHaveText(
      `${expected} / ${expected}`,
    );
    const sun = await page.locator(".sky-sun .sun-normal").boundingBox();
    const roof = (await page.locator(".roof-image").first().boundingBox())!;
    expect(sun!.y + sun!.height).toBeLessThan(roof.y);
    if (level < 5)
      await page.getByRole("button", { name: "See what changes" }).click();
  }
  await page.screenshot({
    path: "/tmp/shade-shift-qa/rebuild-final-puzzle.png",
  });
  // An arrangement can pass at noon but fail when the sunlight moves.
  await drag(page, 0, 502);
  await expect(page.getByTestId("coverage")).toHaveText("6 / 6");
  await page.getByRole("button", { name: "Test the afternoon" }).click();
  await page.clock.runFor(1600);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.clock.runFor(2000);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Keep playing" })
    .click();
  await page.clock.runFor(2600);
  await expect(page.locator(".street-actions")).toContainText(
    "The sun found a gap",
  );
  await drag(page, 0, 390);
  await page.clock.runFor(1250);
  await page.getByRole("button", { name: "Test the afternoon" }).click();
  await page.clock.runFor(4300);
  await expect(
    page.getByRole("heading", { name: "Room for everyone." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Somewhere to sit", exact: true })
    .click();
  await expect(page.locator(".answer")).toContainText("seat and the shade");
  await page.screenshot({ path: "/tmp/shade-shift-qa/rebuild-result.png" });
  await page.getByRole("button", { name: "Pass it to a friend" }).click();
  await expect(page.locator(".chapter")).toHaveText("1 / 6");
  expect(errors).toEqual([]);
});
test("arcade has nine simultaneous suns, three waves, pause and a 45-second finish", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: /The Sun Has an Attitude/ }).click();
  await expect(page.getByTestId("timer")).toHaveText("0:45");
  await page.clock.runFor(1000);
  await expect(page.getByTestId("score")).not.toHaveText("0% in shade");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const time = await page.getByTestId("timer").textContent();
  await page.clock.runFor(3000);
  expect(await page.getByTestId("timer").textContent()).toBe(time);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Keep playing" })
    .click();
  await page.clock.runFor(14500);
  await expect(page.locator(".chapter")).toHaveText("WAVE 2 / 3");
  await expect(page.locator(".sunlight-rays")).toHaveCount(1);
  await expect(page.locator(".resident-status")).toHaveCount(2);
  await page.clock.runFor(15300);
  await expect(page.locator(".chapter")).toHaveText("WAVE 3 / 3");
  await page.screenshot({ path: "/tmp/shade-shift-qa/rebuild-arcade.png" });
  await page.clock.runFor(14600);
  await expect(
    page.getByRole("heading", { name: "Nice shade work." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pass it to a friend" }).click();
  await expect(page.getByTestId("timer")).toHaveText("0:45");
});
test("keyboard movement, modal focus and Chinese text", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Build a shady street" }).click();
  const roof = page.getByRole("slider", { name: "Mint awning" });
  await roof.focus();
  await page.keyboard.press("ArrowRight");
  await expect(roof).toHaveAttribute("data-x", "295");
  await page.keyboard.press("Meta+z");
  await expect(roof).toHaveAttribute("data-x", "280");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Tab");
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.contains(document.activeElement)),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "切換至繁體中文" }).click();
  await expect(
    page.getByRole("heading", { name: "先照顧等車嘅人。" }),
  ).toBeVisible();
  await page.screenshot({ path: "/tmp/shade-shift-qa/rebuild-zh.png" });
});

test("Mac windows use the whole painted scene and catches give visible contact", async ({
  page,
}) => {
  await page.goto("/");
  for (const [width, height] of [
    [1280, 800],
    [1512, 982],
    [1920, 1080],
    [1920, 900],
  ]) {
    await page.setViewportSize({ width, height });
    const bounds = (await page.locator(".stage").boundingBox())!;
    expect(bounds).toEqual({ x: 0, y: 0, width, height });
    await expect
      .poll(async () => (await page.locator(".sun-normal").boundingBox())!.y)
      .toBeGreaterThanOrEqual(0);
    const bubble = (await page.locator(".sun-dialogue").boundingBox())!;
    const sun = (await page.locator(".sun-normal").boundingBox())!;
    expect(bubble.y).toBeGreaterThanOrEqual(0);
    expect(bubble.y + bubble.height).toBeLessThan(sun.y);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.getByRole("button", { name: /The Sun Has an Attitude/ }).click();
  await expect(page.locator(".sky-sun")).toHaveClass(/foiled/);
  await expect(page.locator(".shade-contact")).toHaveCount(2);
  await expect(page.locator(".light-contact")).toHaveCount(3);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page
    .getByRole("button", { name: "Choose a game", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Build a shady street" }).click();
  const roof = page.getByTestId("awning-hit-0");
  const hit = (await roof.boundingBox())!;
  await page.mouse.move(hit.x + hit.width / 2, hit.y + hit.height / 2);
  await page.mouse.down();
  await expect(page.getByTestId("awning-0")).toHaveClass(/dragged/);
  await page.mouse.move(hit.x + hit.width / 2 + 40, hit.y + hit.height / 2);
  await page.mouse.up();
  await expect(page.getByTestId("awning-0")).toHaveClass(/settled/);
});

test("walking uses distinct poses, stops on pause and leaves Granny seated", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-12T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-12T00:00:01Z"));
  await page.goto("/");
  await page.getByRole("button", { name: /The Sun Has an Attitude/ }).click();
  await page.clock.runFor(120);
  await expect(page.locator(".walk-pose")).toHaveCount(2);
  const before = await page
    .locator('.resident[data-person="0"]')
    .getAttribute("data-x");
  const frame = await page
    .locator('.resident[data-person="0"] .walk-pose')
    .getAttribute("data-frame");
  await page.clock.runFor(160);
  expect(
    await page.locator('.resident[data-person="0"]').getAttribute("data-x"),
  ).not.toBe(before);
  expect(
    await page
      .locator('.resident[data-person="0"] .walk-pose')
      .getAttribute("data-frame"),
  ).not.toBe(frame);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const stopped = await page
    .locator('.resident[data-person="0"]')
    .getAttribute("data-x");
  await page.clock.runFor(1000);
  expect(
    await page.locator('.resident[data-person="0"]').getAttribute("data-x"),
  ).toBe(stopped);
  await expect(page.locator('.resident[data-person="5"]')).toHaveAttribute(
    "data-x",
    "1620.0",
  );
  await expect(
    page.locator('.resident[data-person="5"] .walk-pose'),
  ).toHaveCount(0);
});

test("catch, miss, recover, and reset mid-wave", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-12T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-12T00:00:01Z"));
  await page.goto("/sun");
  await page.getByTestId("timer").waitFor();
  await page.clock.runFor(944);
  await expect(page.getByTestId("caught")).toHaveText("2 / 302");
  await expect(page.locator(".impact-bloom")).toHaveCount(2);
  await page.keyboard.press("3");
  await page.clock.runFor(1000);
  await expect(page.locator(".sun-escape")).toHaveCount(3);
  await expect(page.getByTestId("caught")).toHaveText("2 / 302");
  await page.clock.runFor(1000);
  await expect(page.getByTestId("caught")).toHaveText("4 / 302");
  await page.getByRole("button", { name: "Start again" }).click();
  await page.clock.runFor(320);
  await expect(page.getByTestId("timer")).toHaveText("0:45");
  await expect(page.getByTestId("caught")).toHaveText("0 / 302");
});

test("Valencia story, first real sweep with a mouse, pause and replay", async ({
  page,
}) => {
  test.setTimeout(75000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/valencia");
  await page.getByRole("button", { name: /gold belt/ }).click();
  await expect(page.getByRole("dialog")).toContainText("bullfighter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Take the cape" }).click();
  const area = page.locator(".plaza");
  await page.mouse.move(255, 600);
  await expect(area).toHaveAttribute("data-cue", "click", { timeout: 40000 });
  await page.mouse.click(255, 600);
  await expect(page.locator(".plaza-points strong")).toHaveText(/^(100|150)$/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Keep playing" })
    .click();
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.locator(".plaza-points strong")).toHaveText("0");
  await page.getByRole("button", { name: "Choose a game" }).click();
  await expect(page.locator(".opening")).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("iPad touch controls", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 1024, height: 740 },
  });
  test("tap a column to catch all nine, rotate and keep the full street", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-12T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-12T00:00:01Z"));
    await page.goto("/nine-suns");
    await page.getByTestId("timer").waitFor();
    await page.clock.runFor(6200);
    await page.touchscreen.tap(890, 610);
    await page.clock.runFor(200);
    await expect(page.locator(".sun-flight")).toHaveCount(9);
    const before = Number(
      (await page.getByTestId("caught").innerText()).split(" ")[0],
    );
    await page.touchscreen.tap(225, 555);
    await page.clock.runFor(560);
    const after = Number(
      (await page.getByTestId("caught").innerText()).split(" ")[0],
    );
    expect(after - before).toBe(9);
    await page.setViewportSize({ width: 820, height: 1100 });
    await page.clock.runFor(120);
    for (const id of [0, 5]) {
      const person = await page
        .locator('.resident[data-person="' + id + '"] > ellipse:first-child')
        .boundingBox();
      expect(person!.x).toBeGreaterThan(0);
      expect(person!.x + person!.width).toBeLessThan(820);
    }
  });
  test("the first charge needs no hover and just one tap", async ({ page }) => {
    await page.goto("/ole");
    await page.getByRole("button", { name: "Take the cape" }).tap();
    await expect(page.locator(".plaza")).toHaveAttribute("data-cue", "tap", {
      timeout: 18000,
    });
    await page.touchscreen.tap(222, 575);
    await expect(page.locator(".plaza-points strong")).toHaveText(
      /^(100|150)$/,
      { timeout: 9000 },
    );
  });
});
