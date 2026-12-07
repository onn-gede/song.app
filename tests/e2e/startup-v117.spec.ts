import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});

test("deferred program dialog opens, closes and can be reopened", async ({ page }) => {
  await page.goto("/test-fixtures?screen=create-program");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const trigger = page.getByRole("button", { name: "+ Creează program nou", exact: true });
  await trigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Titlu", exact: true })).toBeFocused();
  await page.getByRole("textbox", { name: "Titlu", exact: true }).fill("Test nesalvat");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(page.getByRole("textbox", { name: "Titlu", exact: true })).toHaveValue("");
  await page.getByRole("button", { name: "Renunță", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".navigation-loading-overlay")).toHaveCount(0);
});

test("login overlay lasts four seconds and ordinary navigation does not restart it", async ({
  page,
  context,
}) => {
  await context.addCookies([{ name: "songapp_login_loader", value: "1", url: "http://127.0.0.1:3100" }]);
  await page.addInitScript(() => {
    const times: { shown?: number; hidden?: number } = {};
    Object.assign(window, { songappOverlayTimes: times });
    let previous = false;
    new MutationObserver(() => {
      const visible = !!document.querySelector(".navigation-loading-overlay");
      if (visible && !previous) times.shown = performance.now();
      if (!visible && previous) times.hidden = performance.now();
      previous = visible;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/test-fixtures?screen=guest-entry");
  await expect(page.locator(".navigation-loading-overlay")).toBeVisible();
  await expect(page.locator(".navigation-loading-overlay")).toHaveCount(0, { timeout: 7000 });
  const duration = await page.evaluate(() => {
    const times = (window as unknown as { songappOverlayTimes: { shown: number; hidden: number } })
      .songappOverlayTimes;
    return times.hidden - times.shown;
  });
  expect(duration).toBeGreaterThanOrEqual(3800);
  expect(duration).toBeLessThan(6500);
  await page.goto("/test-fixtures?screen=create-program");
  await expect(page.getByRole("button", { name: "+ Creează program nou", exact: true })).toBeVisible();
  await expect(page.locator(".navigation-loading-overlay")).toHaveCount(0);
});
