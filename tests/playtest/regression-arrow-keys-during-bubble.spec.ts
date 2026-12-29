import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { bootGame } from "./helpers";

// Regression: the up/down nav arrows are switched off while a bubble is on
// screen (`body.has-bubble .nav-arrow`), but the ArrowUp/ArrowDown keys called
// the same switchLayer with no such gate. Pressing ArrowUp while reading the
// "sleeping in tent" bubble moved the day scene to layer 4; dismissing the
// bubble then opened the night scene, whose layers are authored for layer 5,
// with currentLayer = 4. The next ArrowUp left night with no clickable layer
// and a stale foreground drawn over the sky.
// Pre-fix this FAILS (currentLayer is 4 on arrival); post-fix it PASSES.

declare const currentLayer: number;

/** Dismiss every bubble on screen the way a player does: by clicking it. */
async function dismissBubbles(page: Page) {
  while (await page.evaluate(() => document.body.classList.contains("has-bubble"))) {
    await page.mouse.click(640, 360);
  }
}

/** Ids of the layers a click can land on, and any layer holding two depth classes. */
const layerState = (page: Page, scene: string) =>
  page.evaluate((sceneId) => {
    const layers = Array.from(document.querySelectorAll(`#${sceneId} .layer`));
    const depth = ["layer--half", "layer--normal", "layer--twice"];
    return {
      clickable: layers
        .filter((l) => {
          const style = getComputedStyle(l);
          return style.pointerEvents !== "none" && style.opacity !== "0";
        })
        .map((l) => l.id),
      doubled: layers
        .filter((l) => depth.filter((c) => l.classList.contains(c)).length > 1)
        .map((l) => `${l.id}: ${l.className}`),
    };
  }, scene);

test("ArrowUp is ignored while a bubble is up, so night opens on the layer it was drawn for", async ({ page }) => {
  await bootGame(page);
  await dismissBubbles(page);

  // Walk the story up to the bubble whose dismissal opens the night scene.
  const click = (id: string) =>
    page.evaluate((target) => (window as any).clickHandler(target), id);
  await click("tent");
  await dismissBubbles(page);
  await click("dead_x5F_tree_3_");
  await dismissBubbles(page);
  await click("tent");
  await expect(page.locator("#day")).not.toHaveClass(/hidden/);
  expect(await page.evaluate(() => document.body.classList.contains("has-bubble"))).toBe(true);

  // The player presses ArrowUp while still reading the bubble.
  await page.keyboard.press("ArrowUp");
  expect(await page.evaluate(() => currentLayer)).toBe(5);

  // Dismissing it switches to night; then clear the arrival bubble.
  await dismissBubbles(page);
  await expect(page.locator("#night")).not.toHaveClass(/hidden/);
  expect(await layerState(page, "night")).toEqual({ clickable: ["night-5"], doubled: [] });

  // With no bubble up, the keys still move between layers.
  await page.keyboard.press("ArrowUp");
  expect(await page.evaluate(() => currentLayer)).toBe(4);
  expect(await layerState(page, "night")).toEqual({ clickable: ["night-4"], doubled: [] });
});

test("switching windows stops a held pan key even if its release goes elsewhere", async ({ page }) => {
  await bootGame(page);
  await dismissBubbles(page);
  const left = () => page.locator("#day-5").evaluate((el) => parseFloat((el as HTMLElement).style.left));
  const start = await left();
  await page.keyboard.down("ArrowLeft");
  await expect.poll(left).toBeGreaterThan(start);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  const stopped = await left();
  await page.waitForTimeout(100);
  expect(await left()).toBe(stopped);
});
