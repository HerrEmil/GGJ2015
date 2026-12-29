import { test, expect } from "@playwright/test";

test("play through day and night with only the keyboard", async ({ page }) => {
  await page.goto("/");
  const press = (key: string) => page.keyboard.press(key);
  const target = async (name: string) => {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeFocused();
    await expect(button).toBeInViewport();
    await expect(button).toHaveCSS("outline-style", "solid");
  };
  const read = async (...ids: string[]) => {
    for (const id of ids) {
      const bubble = page.locator("button.bubble:not([inert])");
      await expect(bubble).toHaveCount(1);
      await expect(bubble).toBeFocused();
      await expect(bubble).toHaveAccessibleName(/\w/);
      await expect(bubble).toHaveCSS("background-image", new RegExp("bubble-" + id + "\\.svg"));
      await press("Space");
    }
  };

  await press("Tab");
  await target("Start Sand Grains");
  await press("Enter");
  await expect(page.locator("button.bubble").first()).toHaveAccessibleName("We are in the desert.");
  await read("01", "02", "03", "04");
  await press("Tab");
  await target("Tent");
  await press("Enter");
  await read("05", "06");
  await target("Tent");
  await press("ArrowUp");
  await target("Dead tree");
  await press("Space");
  await read("10", "11");
  await press("ArrowDown");
  await target("Tent");
  await press("Enter");
  await read("08", "28");

  await press("Tab");
  await target("Tent");
  await press("ArrowUp");
  await target("Dead tree");
  await press("Tab");
  await target("Bag");
  await press("Enter");
  await read("16", "17", "18");
  await press("Shift+Tab");
  await target("Dead tree");
  await press("Space");
  await read("20", "21");
  await press("ArrowUp");
  await target("Wolf");
  await press("Enter");
  await read("23", "24", "25", "26", "27");
  await target("Wolf");
});

test("the layer controls skip hidden objects and a locked hint returns focus", async ({ page }) => {
  await page.goto("/");
  for (let i = 0; i < 5; i++) await page.mouse.click(640, 360);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Tent" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Move up a layer" })).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Shift+Tab");
  const tree = page.getByRole("button", { name: "Dead tree" });
  await expect(tree).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "It´s a tree." })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tree).toBeFocused();
});
