import { expect, test } from "@playwright/test";
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});
test("Enter creates a continuation with the same label, focuses it and preserves failed saves", async ({
  page,
}) => {
  await page.goto("/test-fixtures");
  const text = page.locator("textarea");
  await text.first().focus();
  await page.keyboard.press("Control+End");
  await page.keyboard.press("Enter");
  await expect(text).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(text).toHaveCount(2);
  await page.keyboard.type("Continuare strofa");
  await expect(text.nth(1)).toHaveValue("Continuare strofa");
  await expect(page.locator(".import-section-fields input").nth(1)).toHaveValue("Strofa 1");
  await page.getByLabel("Titlu", { exact: true }).fill("SIMULATE FAILURE");
  await page.getByRole("button", { name: "Salvează versurile" }).click();
  await expect(page.locator(".lyrics-save-error")).toContainText("păstrat");
  await expect(text.nth(1)).toHaveValue("Continuare strofa");
  await expect(page.locator(".app-global-loader")).toHaveCount(0);
});
test("Shift+F6 opens selected lyrics; saving updates the already open projection", async ({
  page,
  context,
}) => {
  await page.goto("/test-fixtures");
  await page.getByRole("button", { name: "Selectează cântarea test" }).click();
  const popupPromise = page.waitForEvent("popup");
  await page.keyboard.press("Shift+F6");
  const projection = await popupPromise;
  await projection.bringToFront();
  await expect(projection.locator(".presentation-lyrics")).toContainText("Primul vers");
  await expect(page.locator(".projection-controller strong")).toHaveText("1 / 1", { timeout: 15000 });
  await expect(page.locator(".projection-preview-text")).toHaveText("Primul vers\nAl doilea vers");
  let polls = 0;
  projection.on("request", (r) => {
    if (r.url().includes("/test-fixtures/version")) polls++;
  });
  await page.bringToFront();
  await page.locator("textarea").first().fill("Versuri schimbate după salvare");
  await page.getByRole("button", { name: "Salvează versurile" }).click();
  await expect
    .poll(async () =>
      decodeURIComponent((await context.cookies()).find((c) => c.name === "songapp_test_text")?.value || ""),
    )
    .toContain(encodeURIComponent("Versuri schimbate după salvare"));
  await expect(page).toHaveURL(/test-fixtures(?:\?lyrics_saved=.+)?$/);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("songapp:lyrics-saved")))
    .toContain("lyrics-saved");
  await expect(projection.locator(".presentation-lyrics")).toContainText("Versuri schimbate după salvare", {
    timeout: 10000,
  });
  await expect(page.locator(".projection-preview-text")).toHaveText("Versuri schimbate după salvare");
  expect(projection.isClosed()).toBe(false);
  await projection.bringToFront();
  await projection.keyboard.press("Escape").catch((error) => {
    if (!projection.isClosed()) throw error;
  });
  await expect.poll(() => projection.isClosed()).toBe(true);
  expect(polls).toBeLessThan(3);
  const unauthorized = await context.newPage();
  await context.clearCookies();
  await unauthorized.goto("/test-fixtures");
  await expect(unauthorized.getByText("Acces interzis.")).toBeVisible();
});
