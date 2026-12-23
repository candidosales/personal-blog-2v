import { expect, test } from "@playwright/test";

test("tab bar marks the current page, opens More, and shrinks on scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog", { waitUntil: "networkidle" });
  // Astro's dev-only toolbar sits over the bar at phone width.
  await page.addStyleTag({ content: "astro-dev-toolbar { display: none }" });
  const nav = page.getByRole("navigation", { name: "navigation" });
  await expect(nav.getByRole("link", { name: "Blog" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");

  // The bar and the Ask button fit an iPhone-width screen.
  const right = async (name: string) => {
    const box = (await page.getByRole("link", { name, exact: true }).boundingBox())!;
    return box.x + box.width;
  };
  expect(await right("Ask about Candido")).toBeLessThanOrEqual(390);
  const openLeft = (await nav.boundingBox())!.x;
  const openRight = await right("Ask about Candido");
  expect(openLeft).toBeGreaterThan(0);

  await nav.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "More" });
  await expect(sheet.getByRole("link", { name: "Presentations" })).toBeVisible();
  await page.screenshot({ path: "e2e/artifacts/tab-bar-more.png" });
  await page.mouse.click(195, 100);
  await expect(sheet).toBeHidden();

  // Scrolling down keeps only the active tab; the tabs leave the keyboard order.
  await page.mouse.wheel(0, 600);
  const expand = nav.getByRole("button", { name: "Open navigation" });
  await expect(expand).toBeVisible();
  await expect(nav.locator("a:not([inert])")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ask about Candido" })).toBeVisible();
  // The two buttons stay at the edges instead of meeting in the middle.
  await expect.poll(async () => (await nav.boundingBox())!.width).toBeLessThan(60);
  expect((await nav.boundingBox())!.x).toBeCloseTo(openLeft, 0);
  expect(await right("Ask about Candido")).toBeCloseTo(openRight, 0);
  await page.screenshot({ path: "e2e/artifacts/tab-bar-min.png" });

  // Tapping the shrunken bar reopens it in place, with focus on the current tab.
  await expand.click();
  await expect(nav.getByRole("link", { name: "Blog" })).toBeFocused();
  await expect(page).toHaveURL(/\/blog$/);
  await page.screenshot({ path: "e2e/artifacts/tab-bar-open.png" });

  // So does scrolling up.
  await page.mouse.wheel(0, 300);
  await expect(expand).toBeVisible();
  await page.mouse.wheel(0, -300);
  await expect(nav.getByRole("link", { name: "Home" })).not.toHaveAttribute("inert");
});
