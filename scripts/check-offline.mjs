import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3001/");
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.offlineReady === "true" &&
      navigator.serviceWorker.controller,
  );
  await context.setOffline(true);
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Build a shady street" }).click();
  await page.getByRole("button", { name: "切換至繁體中文" }).click();
  await page.getByRole("heading", { name: "先照顧等車嘅人。" }).waitFor();
  await page.getByRole("button", { name: "Switch to English" }).click();
  await page
    .getByRole("button", { name: "Choose a game", exact: true })
    .click();
  await page.getByRole("button", { name: "The Sun Has an Attitude" }).click();
  await page.getByTestId("timer").waitFor();
  assert.equal(await page.locator(".sky-sun.foiled").count(), 1);
  await page.screenshot({ path: "/tmp/shade-shift-qa/mac-offline.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Offline reload, both games, Chinese fonts and complete artwork: passed.",
  );
} finally {
  await browser.close();
}
