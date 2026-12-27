import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { bootGame, clearBubbles } from "./helpers";

// Regression: the tent sits on the middle layer, which follows the pointer 1:1.
// A mouse pan that started on the tent therefore also ended on it, the browser
// reported a click, and the story step fired: panning past the tent rattled it
// and opened its bubbles. A press that moves is a pan, not a click.
// Pre-fix the first test FAILS (2 bubbles); post-fix it PASSES.

// A point on screen that hits the tent's painted art, or null while it is off-screen.
const tentPoint = (page: Page) =>
  page.evaluate(() => {
    const tent = document.getElementById("tent")!;
    const r = tent.getBoundingClientRect();
    for (let fy = 0.1; fy < 1; fy += 0.1) {
      for (let fx = 0.1; fx < 1; fx += 0.1) {
        const x = r.left + r.width * fx;
        const y = r.top + r.height * fy;
        const onScreen = x > 0 && x < innerWidth && y > 0 && y < innerHeight;
        if (onScreen && tent.contains(document.elementFromPoint(x, y))) return { x, y };
      }
    }
    return null;
  });

// The tent starts off-screen to the left: pan it into view by dragging the sky.
async function bringTentIntoView(page: Page) {
  await bootGame(page);
  await page.waitForSelector("#tent", { state: "attached" });
  await clearBubbles(page);
  await page.mouse.move(300, 80);
  await page.mouse.down();
  await page.mouse.move(1000, 80, { steps: 14 });
  await page.mouse.up();
  const point = await tentPoint(page);
  expect(point).not.toBeNull();
  // Guard: panning over the sky opens nothing, so the counts below are the tent's.
  await expect(page.locator(".bubble")).toHaveCount(0);
  return point!;
}

test("a pan that starts on the tent does not activate it on release", async ({ page }) => {
  const { x, y } = await bringTentIntoView(page);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 150, y, { steps: 10 });
  await page.mouse.up();

  // The scene followed the pointer, so the release was on the tent again...
  const after = await tentPoint(page);
  expect(after).not.toBeNull();
  expect(after!.x).toBeCloseTo(x - 150, 0);
  // ...and the tent stayed quiet.
  await expect(page.locator(".bubble")).toHaveCount(0);
});

test("a plain click on the tent still activates it", async ({ page }) => {
  const { x, y } = await bringTentIntoView(page);

  await page.mouse.click(x, y);

  // "clicking tent" succeeds (05) and "sleeping in tent" shows its locked hint (06).
  await expect(page.locator(".bubble")).toHaveCount(2);
});
