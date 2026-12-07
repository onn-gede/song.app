import { expect, test } from "@playwright/test";
test("library keeps drafts, filters and Back; progressive list restores a distant row", async ({
  page,
  context,
}) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
  await page.goto("/test-fixtures/library");
  const search = page.getByRole("searchbox", { name: "Caută în bibliotecă" });
  await search.pressSequentially("Isus", { delay: 30 });
  await expect(page).toHaveURL(/q=Isus/);
  await search.pressSequentially(" este Domn", { delay: 20 });
  await expect(search).toHaveValue("Isus este Domn");
  await expect(page).toHaveURL(/q=Isus\+este\+Domn/);
  await page.getByLabel("Colecție", { exact: true }).selectOption("cor");
  await expect(page).toHaveURL(/collection=cor/);
  await page.getByRole("link", { name: "Deschide editorul test" }).click();
  await expect(page.getByRole("heading", { name: "Editor izolat" })).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue("Isus este Domn");
  await expect(page.getByLabel("Colecție", { exact: true })).toHaveValue("cor");
  await page.goto("/test-fixtures/library?view=all#song-song-test-150");
  await expect(page.locator("#song-song-test-150")).toBeInViewport();
  await expect(page.locator(".song-list-v44 [id^='song-']")).toHaveCount(169);
});
