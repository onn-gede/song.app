import { expect, test } from "@playwright/test";
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});
test("cleared collection remains empty during searching and reload", async ({ page }) => {
  await page.goto("/test-fixtures/library?collection=cor");
  await page.getByLabel("Colecție", { exact: true }).selectOption("");
  await expect(page).toHaveURL(/collection=&/);
  const search = page.getByRole("searchbox", { name: "Caută în bibliotecă" });
  await search.fill("Isus");
  await expect(page).toHaveURL(/q=Isus/);
  await expect(page.getByLabel("Colecție", { exact: true })).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Colecție", { exact: true })).toHaveValue("");
  await page.getByLabel("Colecție", { exact: true }).selectOption("cor");
  await expect(page).toHaveURL(/collection=cor/);
});
test("recent use opens on click without relying on hover", async ({ page }) => {
  await page.goto("/test-fixtures?screen=usage");
  await page.getByRole("button", { name: "Folosită recent", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Repetiție test");
  await page.getByRole("button", { name: "Folosită recent", exact: true }).click();
  await expect(page.getByRole("status")).toHaveCount(0);
});
test("monitor coordinates from prototype getters are used for projection placement", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Desktop screen management only");
  await page.addInitScript(() => {
    const current = { left: 0, top: 0, width: 1280, height: 800 };
    const secondary = Object.create({ left: 1920, top: 0, width: 1920, height: 1080 });
    Object.assign(window, {
      getScreenDetails: async () => ({ screens: [current, secondary], currentScreen: current }),
    });
    window.open = (_url, _target, features) => {
      Object.assign(window, { projectionFeatures: features });
      return null;
    };
  });
  await page.goto("/test-fixtures?screen=launch");
  await page.getByRole("button", { name: "Prezintă", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { projectionFeatures: string }).projectionFeatures))
    .toContain("popup=yes,left=1920,top=0,width=1920,height=1080");
});

test("mobile save dock fits narrow screens and submits the actual form", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Touch layout");
  await page.goto("/test-fixtures");
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 850 });
    const dock = page.locator(".lyrics-mobile-dock");
    await expect(dock).toBeVisible();
    const rect = await dock.boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
    for (const button of await dock.locator("button,a").all()) {
      const b = await button.boundingBox();
      expect(b!.x).toBeGreaterThanOrEqual(0);
      expect(b!.x + b!.width).toBeLessThanOrEqual(width);
    }
  }
  await expect(page.locator(".lyrics-mobile-dock button")).toHaveAttribute("form", "song-lyrics-form");
  await page.screenshot({ path: "/tmp/songapp-v119-mobile-editor.png" });
});
