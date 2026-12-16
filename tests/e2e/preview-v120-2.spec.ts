import { test, expect } from "@playwright/test";
test("source preview follows the actual projected slide through next, previous and last", async ({
  page,
  context,
}) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
  await page.goto("/test-fixtures?screen=launch");
  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Prezintă", exact: true }).click();
  await page.getByRole("button", { name: "Deschide proiecția separată", exact: true }).click();
  const output = await opened;
  const preview = page.locator(".projection-preview-text");
  await expect(preview).toContainText("Slavă Domnului");
  await page.bringToFront();
  await page.getByRole("button", { name: "Înainte →", exact: true }).click();
  await expect(preview).toContainText("Primul vers al cântării");
  await expect
    .poll(() => output.locator(".presentation-lyrics").textContent())
    .toBe(await preview.textContent());
  await page.keyboard.press("ArrowLeft");
  await expect(preview).toContainText("Slavă Domnului");
  await page.keyboard.press("ArrowRight");
  await expect(preview).toContainText("Primul vers al cântării");
  await expect(page.getByLabel("Slide proiectat", { exact: true })).toHaveText("2 / 3");
  const projectedFont = () =>
    output.locator(".presentation-lyrics").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await expect
    .poll(() => preview.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)))
    .toBe(await projectedFont());
  const before = await projectedFont();
  await page.getByRole("button", { name: "Micșorează textul proiectat" }).click();
  await expect.poll(projectedFont).toBeLessThan(before);
  await expect
    .poll(() => preview.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)))
    .toBe(await projectedFont());
  await page.getByRole("button", { name: "Mărește textul proiectat" }).click();
  await expect.poll(projectedFont).toBe(before);
  await page.evaluate(() => {
    const input = document.createElement("input");
    input.id = "typing-test";
    document.body.appendChild(input);
    input.focus();
  });
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("Slide proiectat", { exact: true })).toHaveText("2 / 3");
  await page.locator("#typing-test").evaluate((el) => el.remove());
  await page.getByRole("button", { name: "Ultimul slide proiectat" }).click();
  await expect(preview).toContainText("Un refren");
  await page.getByRole("button", { name: "← Înapoi", exact: true }).click();
  await expect(preview).toContainText("Primul vers al cântării");
  expect(await page.evaluate(() => sessionStorage.getItem("songapp:projection-session-v115"))).not.toContain(
    "Primul vers al cântării",
  );
  await page.keyboard.press("Escape");
  await expect.poll(() => output.isClosed()).toBe(true);
  await expect(page.locator(".projection-controller")).toHaveCount(0);
});
