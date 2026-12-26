import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { bootGame, clearBubbles } from "./helpers";

// Regression: on a touch device normalizedEvents binds touchstart/touchmove,
// but onMouseDrag read `e.screenX` straight off the event. A TouchEvent has no
// screenX (it lives on e.touches[0]), so the first touchmove computed
// `undefined - undefined` = NaN, positionRatio became NaN for the rest of the
// session (NaN survives the clamp and every later pan, arrow keys included) and
// the scene could never be panned. The tent and the trees sit off-screen at the
// starting pan, so the story could not be played on a phone at all.
// Pre-fix this FAILS (ratio is NaN, layers frozen); post-fix it PASSES.

test.use({ hasTouch: true, isMobile: true, viewport: { width: 812, height: 375 } });

// `_sceneState` and `normalizedEvents` are top-level let/const in the game's
// scripts: reachable by name from evaluate, but not as window properties.
declare const _sceneState: { positionRatio: number };
declare const normalizedEvents: { down: string };

const panState = (page: Page) =>
  page.evaluate(() => ({
    ratio: _sceneState.positionRatio,
    // day-5 is the middle layer, which moves 1:1 with the pointer.
    left: parseFloat(document.getElementById("day-5")!.style.left),
  }));

test("a touch drag pans the scene instead of poisoning the pan position with NaN", async ({ page }) => {
  await bootGame(page);
  await clearBubbles(page);

  // Guard: the touch path is really the one under test (else this passes vacuously).
  expect(await page.evaluate(() => normalizedEvents.down)).toBe("touchstart");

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
  // The scene follows the finger: 200px left, although the phone-sized page is
  // drawn scaled down (the page has no viewport meta, so screen px != page px).
  expect(after.left - before.left).toBeCloseTo(-200, 0);

  // And the pan is still alive afterwards: the arrow keys share the same state.
  await page.keyboard.down("ArrowLeft");
  await expect.poll(async () => (await panState(page)).ratio).toBeGreaterThan(after.ratio);
  await page.keyboard.up("ArrowLeft");
});
