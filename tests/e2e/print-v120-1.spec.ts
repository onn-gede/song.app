import { test, expect } from "@playwright/test";

test("compact print shows program position, exact song number and title on one line, without other song details", async ({
  page,
  context,
}) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
  await page.goto("/test-fixtures?screen=program-layout");
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 794, height: 1123 });
  const doc = page.locator(".meeting-print-document");
  await expect(doc).toBeVisible();
  await expect(doc.locator(".print-song")).toHaveCount(2);
  await expect(doc.locator(".print-item-position")).toHaveText(["1.", "2."]);
  await expect(doc.locator(".print-song-number")).toHaveText(["510", "510"]);
  const moment = doc.locator(".print-moment");
  await expect(moment).toHaveText("Versete copii și un moment de rugăciune împreună");
  await expect(moment.locator(".print-item-position,.print-song-number")).toHaveCount(0);
  for (const row of await doc.locator(".print-song").all()) {
    const cells = await row.locator(":scope > span").all();
    const rectangles = await Promise.all(cells.map((cell) => cell.boundingBox()));
    for (const rect of rectangles) expect(Math.abs(rect!.y - rectangles[0]!.y)).toBeLessThan(3);
    expect((await row.boundingBox())!.height).toBeLessThan(34);
    expect(await row.evaluate((el) => getComputedStyle(el, "::before").content)).toBe("none");
  }
  await expect(doc).not.toContainText("Tonalitate");
  await expect(doc).not.toContainText("S1, S2");
  await expect(doc).not.toContainText("Solist:");
  await expect(doc).not.toContainText("Cântări tineri");
  await page.pdf({ path: "/tmp/songapp-v120-1-print.pdf", format: "A4", preferCSSPageSize: true });
});
