import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { bootGame, clearBubbles } from "./helpers";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 812, height: 375 } });

declare const _sceneState: { positionRatio: number };

const panState = (page: Page) =>
  page.evaluate(() => ({
    ratio: _sceneState.positionRatio,
    // day-5 is the middle layer, which moves 1:1 with the pointer.
    left: parseFloat(document.getElementById("day-5")!.style.left),
  }));

test("a touch drag pans the scene instead of poisoning the pan position with NaN", async ({ page }) => {
  await bootGame(page);
  await clearBubbles(page);

  const before = await panState(page);
  expect(before.ratio).toBe(-1);

  // A real finger drag, 200px to the left.
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: string, x?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: type as "touchStart" | "touchMove" | "touchEnd",
      touchPoints: x === undefined ? [] : [{ x, y: 180 }],
    });
  await touch("touchStart", 500);
  for (let x = 480; x >= 300; x -= 20) await touch("touchMove", x);
  await touch("touchEnd");

  const after = await panState(page);
  expect(Number.isFinite(after.ratio)).toBe(true);
  // The scene follows the finger: 200px left.
  expect(after.left - before.left).toBeCloseTo(-200, 0);

  // And the pan is still alive afterwards: the arrow keys share the same state.
  await page.keyboard.down("ArrowLeft");
  await expect.poll(async () => (await panState(page)).ratio).toBeGreaterThan(after.ratio);
  await page.keyboard.up("ArrowLeft");
});

test("a mouse drag also works on a touch-capable screen", async ({ page }) => {
  await bootGame(page);
  await clearBubbles(page);
  const before = await panState(page);
  await page.mouse.move(500, 180);
  await page.mouse.down();
  await page.mouse.move(300, 180, { steps: 10 });
  await page.mouse.up();
  expect((await panState(page)).left - before.left).toBeCloseTo(-200, 0);
});
