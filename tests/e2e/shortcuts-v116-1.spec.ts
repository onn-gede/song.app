import { expect, test } from "@playwright/test";

test("Shift+F6 projects pairs, Shift+F5 projects whole sections and hover advertises shortcuts", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" },
    {
      name: "songapp_test_text",
      value: encodeURIComponent("Unu\nDoi\nTrei\nPatru\nCinci"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/test-fixtures");
  await page.getByRole("button", { name: "Selectează cântarea test" }).click();
  const first = page.waitForEvent("popup");
  await page.keyboard.press("Shift+F6");
  const paired = await first;
  await expect(paired).toHaveURL(/lines=2/);
  await expect(page.locator(".projection-controller strong")).toHaveText("1 / 2");
  await expect(paired.locator(".presentation-lyrics")).toHaveText("Unu\nDoi");
  await page.bringToFront();
  const second = page.waitForEvent("popup");
  await page.keyboard.press("Shift+F5");
  const whole = await second;
  await expect(whole).toHaveURL(/lines=all/);
  await expect(page.locator(".projection-controller strong")).toHaveText("1 / 1");
  await expect(whole.locator(".presentation-lyrics")).toContainText("Cinci");
  await page.bringToFront();
  await page
    .locator(".projection-controller")
    .getByRole("button", { name: "Închide proiecția", exact: true })
    .click();
  await page.goto("/test-fixtures?screen=launch");
  await expect(
    page.getByRole("button", { name: "Prezentare 2x2", exact: true, includeHidden: true }),
  ).toHaveAttribute("title", /Shift\+F6/);
  await expect(page.getByRole("button", { name: "Prezintă", exact: true })).toHaveAttribute(
    "title",
    /Shift\+F5/,
  );
});
