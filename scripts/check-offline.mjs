import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const base = process.env.BASE_URL || "http://127.0.0.1:3001/";
const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
async function check(file) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    offline: file,
    ...(file ? { serviceWorkers: "block" } : {}),
  });
  const errors = [],
    network = [];
  const page = await context.newPage();
  page.setDefaultTimeout(16000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (file && /^https?:/.test(r.url())) network.push(r.url());
  });
  if (file) {
    const path = resolve(process.env.BOOTH_FILE || "dist/play-offline.html");
    if (process.env.TEST_LOCAL_FILE) await page.goto(pathToFileURL(path).href);
    else await page.setContent(await readFile(path, "utf8"));
    await page.getByText("Offline edition").waitFor();
  } else {
    await page.goto(base);
    await page.waitForFunction(
      () =>
        document.documentElement.dataset.offlineReady === "true" &&
        navigator.serviceWorker.controller,
      null,
      { timeout: 45000 },
    );
    await context.setOffline(true);
    await page.reload({ waitUntil: "networkidle" });
    for (const path of ["notes", "sun", "shade", "valencia", ""]) {
      await page.goto(new URL("/" + path, base).href);
      await page
        .locator(
          {
            notes: ".note-paper",
            sun: ".arcade .scoreboard",
            shade: ".puzzle .mission",
            valencia: ".plaza-3d",
            "": ".opening",
          }[path],
        )
        .waitFor();
    }
  }
  await page.getByRole("button", { name: "Build a shady street" }).click();
  await page.getByTestId("coverage").waitFor();
  await page.getByRole("button", { name: "切換至繁體中文" }).click();
  await page.getByRole("heading", { name: "先照顧等車嘅人。" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.ok(
    await page.evaluate(() =>
      document.fonts.check("700 24px Noto", "熱浪精靈"),
    ),
  );
  await page.getByRole("button", { name: "Switch to English" }).click();
  const home = () =>
    page.getByRole("button", { name: "Choose a game", exact: true }).click();
  await home();
  await page.getByRole("button", { name: "The Sun Has an Attitude" }).click();
  await page.getByTestId("timer").waitFor();
  await page.locator(".sun-flight").first().waitFor();
  await home();
  await page.getByRole("button", { name: /Calor/ }).click();
  await page.getByRole("button", { name: "Take the cape" }).click();
  await page.keyboard.press("ArrowLeft");
  await page.locator(".plaza[data-cue=click]").waitFor({ timeout: 40000 });
  await page.keyboard.press("Space");
  await page.waitForFunction(
    () =>
      Number(document.querySelector(".plaza-points strong")?.textContent) > 0,
  );
  await home();
  await page.getByRole("button", { name: "Sticky notes" }).click();
  await page.locator(".note-paper").waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  console.log(
    file
      ? "Standalone file passed from cold start with no HTTP or service worker."
      : "Cached origin passed direct offline navigation, reload and play.",
  );
  await context.close();
}
try {
  if (process.env.ONLY !== "site") await check(true);
  if (process.env.ONLY !== "file") await check(false);
} finally {
  await browser.close();
}
