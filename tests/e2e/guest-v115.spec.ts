import { expect, test } from "@playwright/test";
test("guest library offers titles, numbers, collections, search and lyrics without edit actions", async ({
  page,
}) => {
  await page.goto("/test-fixtures/guest");
  await expect(page.locator(".guest-song-list article")).toHaveCount(2);
  await expect(page.getByText("Nr. 510 · Cântări tineri")).toBeVisible();
  await expect(page.getByText("Nr. 15 · Cor")).toBeVisible();
  await page.getByRole("searchbox").fill("Har");
  await page.getByRole("button", { name: "Caută", exact: true }).click();
  await expect(page).toHaveURL(/q=Har/);
  await expect(page.locator(".guest-song-list article")).toHaveCount(1);
  await page.getByRole("link", { name: "Har și pace", exact: true }).click();
  await expect(page.locator(".guest-lyrics")).toContainText("Domnului Îi cântăm");
  await expect(
    page.locator(".guest-library button,.guest-library input,.guest-library textarea,.guest-library select"),
  ).toHaveCount(0);
  const response = await page.request.get("/biblioteca/not-an-id", { maxRedirects: 0 });
  // Next can stream its not-found UI with HTTP 200 after the shell was sent.
  expect([200, 404]).toContain(response.status());
  expect(response.headers().location || "").not.toContain("/login");
  const privatePage = await page.request.get("/songs", { maxRedirects: 0 });
  expect(privatePage.status()).toBe(307);
});
