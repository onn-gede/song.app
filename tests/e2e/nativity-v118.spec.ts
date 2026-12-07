import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});

test("small Nativity decorations preserve mobile layout and usable navigation", async ({ page }) => {
  await page.goto("/test-fixtures?screen=nativity");
  await expect(page.getByRole("heading", { name: "Biblioteca echipei" })).toBeVisible();
  await expect(page.locator(".workspace-nativity-mark")).toBeVisible();
  await expect(page.locator("main .nativity-note")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const mark = await page.locator(".workspace-nativity-mark").boundingBox();
  const search = await page.locator(".workspace-top-search").boundingBox();
  expect(mark).toBeTruthy();
  expect(search).toBeTruthy();
  expect(mark!.x + mark!.width).toBeLessThanOrEqual(search!.x);
  await expect(page.locator(".navigation-loading-overlay")).toHaveCount(0);
});

test("public programs retry loads its data client on demand and remains functional", async ({ page }) => {
  let requests = 0;
  await page.route("https://example.supabase.co/rest/v1/rpc/list_public_programs_v66", async (route) => {
    requests++;
    await route.fulfill({
      json: {
        total: 1,
        page: 1,
        pageSize: 4,
        programs: [
          {
            title: "Program recuperat",
            date: "2026-12-25T10:00:00Z",
            slug: "program-recuperat",
            phase: "planned",
            programKind: "official",
          },
        ],
      },
    });
  });
  await page.goto("/test-fixtures?screen=public-retry");
  await expect(page.getByRole("button", { name: "Încearcă din nou" })).toBeVisible();
  expect(requests).toBe(0);
  await page.getByRole("button", { name: "Încearcă din nou" }).click();
  await expect(page.getByRole("heading", { name: "Program recuperat" })).toBeVisible();
  expect(requests).toBe(1);
});
