import { test, expect, type Locator } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});
async function contained(inner: Locator, outer: Locator) {
  const a = (await inner.boundingBox())!,
    b = (await outer.boundingBox())!;
  expect(a.x).toBeGreaterThanOrEqual(b.x - 1);
  expect(a.y).toBeGreaterThanOrEqual(b.y - 1);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 1);
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 1);
}
test("all editor actions stay inside the card with the real workspace at every breakpoint", async ({
  page,
}) => {
  await page.goto("/test-fixtures?screen=workspace-editor");
  for (const width of [320, 390, 700, 768, 820, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const card = page.locator(".import-section-card").first();
    for (const button of await card.locator(".import-section-actions button").all()) {
      await expect(button).toBeVisible();
      await contained(button, card);
    }
    await contained(card.locator("textarea"), card);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.getByRole("button", { name: "Duplică secțiunea", exact: true }).click();
  await expect(page.locator("textarea")).toHaveCount(2);
});
test("program actions, metadata and moment handles have separate space at mobile and desktop widths", async ({
  page,
}) => {
  await page.goto("/test-fixtures?screen=program-layout");
  for (const width of [320, 390, 430, 768, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    for (const card of await page.locator(".program-card-layout").all()) {
      const main = card.locator(":scope > .program-main");
      await contained(main, card);
      if (await card.locator(".program-handle").count()) {
        const grip = card.locator(".program-handle");
        await contained(grip, card);
        const a = (await grip.boundingBox())!,
          b = (await main.boundingBox())!;
        expect(a.x + a.width + 4).toBeLessThanOrEqual(b.x);
        const actions = card.locator(":scope > .program-actions-v10");
        const positions = [];
        for (const button of await actions.locator("button").all()) {
          await contained(button, card);
          const rect = (await button.boundingBox())!;
          positions.push(Math.round(rect.y));
        }
        expect(new Set(positions).size).toBeLessThanOrEqual(2);
        const m = (await main.boundingBox())!,
          c = (await actions.boundingBox())!;
        expect(c.x >= m.x + m.width - 1 || c.y >= m.y + m.height - 1).toBe(true);
      }
    }
    await expect(page.getByTitle("Structura cântării")).toHaveCount(0);
    await expect(page.getByText("S1, S2, R, S3, R, S4, R, R", { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 900 });
  const moment = page.locator(".is-manageable.program-item-moment");
  await moment.getByRole("button", { name: "Mută mai jos", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Mutat mai jos");
  await page.screenshot({ path: "/tmp/songapp-v120-1-program-mobile.png", fullPage: true });
  await moment.getByRole("button", { name: "Editează", exact: true }).click();
  await expect(moment.getByRole("textbox", { name: "Titlu", exact: true })).toBeVisible();
  await page.screenshot({ path: "/tmp/songapp-v120-1-program.png", fullPage: true });
});
test("a real link reader action returns an understandable access error and preserves the URL for retry", async ({
  page,
}) => {
  await page.goto("/test-fixtures?screen=link-reader");
  const url = "https://melodia.ro/cantari/Frumoasa-zi-de-bucurii";
  await page.getByRole("textbox", { name: "Linkul cântării" }).fill(url);
  await page.getByRole("button", { name: "Citește linkul" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Trebuie să te autentifici." })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Linkul cântării" })).toHaveValue(url);
  await expect(page.getByRole("button", { name: "Citește linkul" })).toBeEnabled();
  await expect(page.getByText(/Minified React error/)).toHaveCount(0);
});

test("shared program editing also contains controls without the private workspace shell", async ({
  page,
}) => {
  await page.goto("/test-fixtures?screen=public-program-layout");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const card of await page.locator(".program-card-layout").all()) {
      await contained(card.locator(":scope > .program-main"), card);
      for (const button of await card.locator(":scope > .program-actions-v10 button").all())
        await contained(button, card);
    }
  }
});
