import { expect, test } from "@playwright/test";

test("paired mode preserves stanza boundaries and groups odd endings", async ({ page, context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
  await page.goto("/test-fixtures?screen=projection&sample=1&lines=2");
  await expect(page.locator(".presentation-page-number")).toHaveText("1 / 6");
  const next = page.getByRole("button", { name: "Slide următor", exact: true });
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.locator(".presentation-page-number")).toHaveText("5 / 6");
  await expect(page.locator(".presentation-lyrics")).toContainText("Din inimă cântăm");
  await expect(page.locator(".presentation-lyrics")).toContainText("Amin");
  await next.click();
  await expect(page.locator(".presentation-lyrics")).toContainText("Un refren");
  await page.getByRole("link", { name: "Prezentare", exact: true }).click();
  await expect(page.locator(".presentation-page-number")).toContainText("/ 3");
});

test("login library entry is visible and clearly offers guest access", async ({ page }) => {
  await page
    .context()
    .addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
  await page.goto("/test-fixtures?screen=guest-entry");
  const entry = page.getByRole("link", { name: /Descoperă biblioteca de cântări/ });
  await expect(entry).toBeVisible();
  await expect(entry).toHaveAttribute("href", "/biblioteca");
  await expect(entry).toContainText("Intră fără cont");
});
