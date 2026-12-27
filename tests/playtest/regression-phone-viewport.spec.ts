import { test, expect } from "@playwright/test";
import { bootGame, clearBubbles } from "./helpers";

// Regression: the page had no viewport meta, so a phone held upright laid it out
// 980px wide and drew it at 40%: the 50px layer arrows came out about 20px on
// screen and a text hint about 12px. With the meta the page is laid out at the
// phone's own width and both keep their size.
// Pre-fix this FAILS (arrow about 20px on screen); post-fix it PASSES.

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test("the layer arrows keep a finger-sized target on a phone held upright", async ({ page }) => {
  await bootGame(page);
  await clearBubbles(page);
  await page.evaluate(() => document.body.classList.remove("has-bubble"));

  const onScreen = await page.evaluate(() => {
    const r = document.querySelector("#day .nav-arrow--up")!.getBoundingClientRect();
    const scale = window.visualViewport!.scale;
    return { width: r.width * scale, height: r.height * scale, pageWidth: window.innerWidth };
  });

  expect(onScreen.pageWidth).toBe(390);
  expect(onScreen.width).toBeGreaterThanOrEqual(44);
  expect(onScreen.height).toBeGreaterThanOrEqual(44);
});
