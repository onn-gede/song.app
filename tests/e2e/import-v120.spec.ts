import { test, expect } from "@playwright/test";
const COR = "11111111-1111-4111-8111-111111111111";
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});
test("text import exposes collection number and a required independent notebook only for Cor", async ({
  page,
}) => {
  await page.goto("/test-fixtures?screen=import-fields");
  await expect(page.getByLabel("Număr în colecție", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Colecție existentă", exact: true }).selectOption(COR);
  const book = page.getByLabel("Caiet · Cor", { exact: false });
  await expect(book).toBeVisible();
  await expect(book).toHaveAttribute("required", "");
  await book.fill("7");
  await page.getByLabel("Număr în colecție", { exact: true }).fill("1b");
  const value = await page
    .locator("form")
    .evaluate((form) => Object.fromEntries(new FormData(form as HTMLFormElement)));
  expect(value.notebook_number).toBe("7");
  expect(value.song_number).toBe("1b");
  await page
    .getByRole("combobox", { name: "Colecție existentă", exact: true })
    .selectOption("22222222-2222-4222-8222-222222222222");
  await expect(book).toHaveCount(0);
  const fields = await page
    .locator("form")
    .evaluate((form) => Object.fromEntries(new FormData(form as HTMLFormElement)));
  expect(fields.notebook_number).toBeUndefined();
  expect(fields.song_number).toBe("1b");
});
test("editing a Cor source preserves its saved notebook and alphanumeric song number", async ({ page }) => {
  await page.goto("/test-fixtures?screen=source-editor");
  await expect(page.getByLabel("Caiet · Cor", { exact: false })).toHaveValue("2");
  await expect(page.getByLabel("Număr", { exact: true })).toHaveValue("1b");
});
test("duplicating a stanza keeps text and label, creates independent editable inputs and fits mobile", async ({
  page,
}) => {
  await page.goto("/test-fixtures");
  const original = await page.locator("textarea").first().inputValue();
  await page.getByRole("button", { name: "Duplică secțiunea", exact: true }).first().click();
  await expect(page.locator("textarea")).toHaveCount(2);
  await expect(page.locator("textarea").nth(1)).toHaveValue(original);
  await expect(page.locator(".import-section-fields input").nth(1)).toHaveValue("Strofa 1");
  await page.locator("textarea").nth(1).fill("Versuri pentru copia independentă");
  await expect(page.locator("textarea").first()).toHaveValue(original);
  await expect(page.locator('input[name="section_content_1"]')).toHaveValue(
    "Versuri pentru copia independentă",
  );
  for (const button of await page.locator(".import-section-actions").first().getByRole("button").all()) {
    const box = await button.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  }
});
