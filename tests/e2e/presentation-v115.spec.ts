import { expect, test } from "@playwright/test";
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});
test("touch presentation opens visible local navigation", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("mobile"));
  await page.goto("/test-fixtures?screen=launch-local");
  await page.getByRole("button", { name: "Prezintă", exact: true }).click();
  await expect(page).toHaveURL(/screen=projection/);
  await expect(page.getByRole("button", { name: "Slide următor", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Slide următor", exact: true }).click();
  await expect(page.locator(".presentation-page-number")).toHaveText("2 / 3");
});
test("PDF projection keeps its controls at the source and advances one page", async ({ page }) => {
  await page.goto("/test-fixtures?screen=pdf");
  await expect(page.locator(".pdf-slide-stage canvas")).toBeVisible();
  await expect(page.locator(".pdf-slide-toolbar [aria-live]")).toHaveText("1 / 2");
  await page.getByRole("button", { name: "Alt ecran", exact: true }).click();
  const promise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Deschide proiecția separată", exact: true }).click();
  const output = await promise;
  await output.bringToFront();
  const controls = page.locator(".projection-controller");
  await expect(controls.locator("strong")).toHaveText("1 / 2");
  await expect(output.locator(".pdf-projection-output button")).toHaveCount(0);
  await page.bringToFront();
  await controls.getByRole("button", { name: "Înainte →", exact: true }).click();
  await expect(output.locator(".pdf-output-indicators > span")).toHaveText("2 / 2");
  await expect(output.locator("canvas")).toBeVisible();
  await controls.getByRole("button", { name: "← Înapoi", exact: true }).click();
  await expect(output.locator(".pdf-output-indicators > span")).toHaveText("1 / 2");
  await controls.getByRole("button", { name: "Închide proiecția", exact: true }).click();
  await expect.poll(() => output.isClosed()).toBe(true);
});
test("uniform fitted text, source navigation, clean projection and single-step remote controls", async ({
  page,
}) => {
  await page.goto("/test-fixtures?screen=projection&sample=1");
  const next = page.getByRole("button", { name: "Slide următor", exact: true });
  await expect(next).toBeVisible();
  await expect.poll(() => page.locator(".presentation-lyrics").getAttribute("data-font-size")).not.toBe("0");
  const size = await page.locator(".presentation-lyrics").evaluate((e) => getComputedStyle(e).fontSize);
  await next.click();
  await expect(page.locator(".presentation-page-number")).toHaveText("2 / 3");
  await expect(page.locator(".presentation-lyrics")).toHaveCSS("font-size", size);
  const fit = await page.locator(".presentation-lyrics").evaluate((e) => {
    const a = e.getBoundingClientRect(),
      b = e.parentElement!.getBoundingClientRect();
    return a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.width <= b.width + 1;
  });
  expect(fit).toBe(true);
  await page.getByRole("button", { name: "Slide anterior", exact: true }).click();
  await expect(page.locator(".presentation-page-number")).toHaveText("1 / 3");
  await page.getByRole("button", { name: "Alt ecran", exact: true }).click();
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Deschide proiecția separată", exact: true }).click();
  const output = await popupPromise;
  await output.bringToFront();
  const controls = page.getByRole("complementary", { name: "Control proiecție" });
  await expect(controls.locator("strong")).toHaveText("1 / 3");
  await expect(output.locator(".presentation-v115").getByRole("button")).toHaveCount(0);
  await expect(output.locator(".presentation-v115").getByRole("link")).toHaveCount(0);
  await expect(output.locator(".presentation-dots > span")).toHaveCount(3);
  await expect
    .poll(() => output.locator(".presentation-lyrics").getAttribute("data-font-size"))
    .not.toBe("0");
  const outputSize = await output
    .locator(".presentation-lyrics")
    .evaluate((e) => getComputedStyle(e).fontSize);
  await page.bringToFront();
  await controls.getByRole("button", { name: "Înainte →", exact: true }).click();
  await expect(output.locator(".presentation-page-number")).toHaveText("2 / 3");
  await expect(output.locator(".presentation-lyrics")).toHaveCSS("font-size", outputSize);
  await page.reload();
  await expect(controls.locator("strong")).toHaveText("2 / 3");
  await controls.getByRole("button", { name: "← Înapoi", exact: true }).click();
  await expect(output.locator(".presentation-page-number")).toHaveText("1 / 3");
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(output.locator(".presentation-page-number")).toHaveText("2 / 3");
  await controls.getByRole("button", { name: "Închide proiecția", exact: true }).click();
  await expect.poll(() => output.isClosed()).toBe(true);
});
test("FreeShow does not probe localhost until an explicit click", async ({ page }) => {
  let requests = 0;
  await page.route("http://127.0.0.1:5510/health", async (route) => {
    requests++;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ ok: true, freeshowConnected: true }),
    });
  });
  await page.goto("/test-fixtures?screen=connector");
  const button = page.getByRole("button", { name: /FreeShow Sync:/ });
  await expect(button).toContainText("verifică");
  expect(requests).toBe(0);
  await button.click();
  await expect(button).toContainText("activ");
  expect(requests).toBe(1);
});
test("FreeShow stops background checks after a failed or denied connection", async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route("http://127.0.0.1:5510/health", async (route) => {
    requests++;
    await route.fulfill({ status: 503, headers: { "Access-Control-Allow-Origin": "*" }, body: "offline" });
  });
  await page.goto("/test-fixtures?screen=connector");
  const button = page.getByRole("button", { name: /FreeShow Sync:/ });
  await button.click();
  await expect(button).toContainText("indisponibil");
  expect(requests).toBe(1);
  await page.clock.fastForward(60000);
  expect(requests).toBe(1);
});
test("mobile save and Back dock stay above projection controls and the hosting badge", async ({
  page,
}, info) => {
  test.skip(!info.project.name.startsWith("mobile"));
  await page.goto("/test-fixtures");
  await page.getByRole("button", { name: "Selectează cântarea test" }).click();
  const promise = page.waitForEvent("popup");
  await page.keyboard.press("Shift+F6");
  const output = await promise;
  await expect(page.locator(".projection-controller strong")).toHaveText("1 / 1");
  await page.bringToFront();
  await page.evaluate(() => {
    const badge = document.createElement("div");
    badge.id = "test-hosting-badge";
    badge.textContent = "Powered by Netlify";
    Object.assign(badge.style, {
      position: "fixed",
      bottom: "12px",
      right: "12px",
      height: "36px",
      width: "180px",
      zIndex: "2147483647",
    });
    document.body.appendChild(badge);
  });
  const dock = await page.locator(".lyrics-mobile-dock").boundingBox(),
    controls = await page.locator(".projection-controller").boundingBox(),
    badge = await page.locator("#test-hosting-badge").boundingBox();
  expect(dock).not.toBeNull();
  expect(controls).not.toBeNull();
  expect(dock!.y + dock!.height).toBeLessThanOrEqual(controls!.y);
  expect(controls!.y + controls!.height).toBeLessThanOrEqual(badge!.y);
  const save = await page.locator(".lyrics-mobile-dock button").boundingBox(),
    back = await page.locator(".lyrics-mobile-dock a").boundingBox();
  expect(save!.height).toBeGreaterThanOrEqual(44);
  expect(back!.height).toBeGreaterThanOrEqual(44);
  expect(save!.x + save!.width).toBeLessThanOrEqual(back!.x);
  await page.locator(".projection-close").click();
  await expect.poll(() => output.isClosed()).toBe(true);
});
