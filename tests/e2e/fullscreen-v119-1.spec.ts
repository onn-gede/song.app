import { expect, test } from "@playwright/test";
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});
test("actual fullscreen API succeeds in projection when Chrome grants automatic fullscreen", async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(isMobile, "Desktop fullscreen permission");
  await context.addCookies([
    {
      name: "songapp_test_text",
      value: encodeURIComponent("Primul slide\n\nAl doilea slide"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  const cdp = await context.newCDPSession(page);
  const { targetInfo } = await cdp.send("Target.getTargetInfo");
  await cdp.send("Browser.setPermission", {
    browserContextId: targetInfo.browserContextId,
    permission: { name: "fullscreen", allowWithoutGesture: true },
    setting: "granted",
    origin: "http://127.0.0.1:3100",
  });
  await page.goto("/test-fixtures");
  await page.getByRole("button", { name: "Selectează cântarea test" }).click();
  const popupPromise = page.waitForEvent("popup");
  await page.keyboard.press("Shift+F5");
  const output = await popupPromise;
  await expect.poll(() => output.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "Fullscreen confirmat" })).toBeVisible();
  await expect(output.locator(".projection-controller")).toHaveCount(0);
  await page
    .locator(".projection-controller")
    .getByRole("button", { name: "Înainte →", exact: true })
    .click();
  await expect(output.locator(".presentation-lyrics")).toHaveText("Al doilea slide");
  expect(await output.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await output.evaluate(() => document.exitFullscreen());
  await expect.poll(() => output.isClosed()).toBe(true);
});
test("refused automatic fullscreen is reported on the source window", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "Desktop fullscreen permission");
  const cdp = await context.newCDPSession(page);
  const { targetInfo } = await cdp.send("Target.getTargetInfo");
  await cdp.send("Browser.setPermission", {
    browserContextId: targetInfo.browserContextId,
    permission: { name: "fullscreen", allowWithoutGesture: true },
    setting: "denied",
    origin: "http://127.0.0.1:3100",
  });
  await page.goto("/test-fixtures");
  await page.getByRole("button", { name: "Selectează cântarea test" }).click();
  const popupPromise = page.waitForEvent("popup");
  await page.keyboard.press("Shift+F5");
  const output = await popupPromise;
  await expect(page.locator(".projection-controller [role=alert]")).toContainText("Chrome a refuzat");
  await expect(page.getByRole("link", { name: "Deschide asistentul de configurare" })).toHaveAttribute(
    "href",
    "/projection-setup",
  );
  expect(await output.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await page
    .locator(".projection-controller")
    .getByRole("button", { name: "Închide proiecția", exact: true })
    .click();
});
