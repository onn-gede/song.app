import { expect, test } from "@playwright/test";
import JSZip from "jszip";

test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "songapp_test_session", value: "editor", url: "http://127.0.0.1:3100" }]);
});

test("PC wizard offers a complete standalone Windows package", async ({ page, request }) => {
  await page.goto("/test-fixtures?screen=projection-setup");
  await expect(page.getByRole("heading", { name: "Acest calculator", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Înainte", exact: true }).click();
  const link = page.getByRole("link", { name: "Descarcă asistentul Windows" });
  await expect(link).toHaveAttribute("download", "");
  const response = await request.get((await link.getAttribute("href"))!);
  expect(response.status()).toBe(200);
  const zip = await JSZip.loadAsync(await response.body());
  expect(Object.keys(zip.files).sort()).toEqual([
    "CITESTE-MAI-INTAI.txt",
    "Configurare-Proiectie.ps1",
    "START-CONFIGURARE.cmd",
  ]);
  const cmd = await zip.file("START-CONFIGURARE.cmd")!.async("string");
  expect(cmd).toContain('"%~dp0Configurare-Proiectie.ps1"');
  const script = await zip.file("Configurare-Proiectie.ps1")!.async("uint8array");
  expect(Array.from(script.slice(0, 3))).toEqual([239, 187, 191]);
});

test("wizard asks for screens only on click and stays usable at mobile widths", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as Window & { getScreenDetails?: () => Promise<never>; screenRequests?: number };
    w.screenRequests = 0;
    w.getScreenDetails = async () => {
      w.screenRequests = (w.screenRequests || 0) + 1;
      throw new Error("denied");
    };
  });
  await page.goto("/test-fixtures?screen=projection-setup");
  for (let step = 0; step < 3; step++) {
    expect(await page.evaluate(() => (window as Window & { screenRequests?: number }).screenRequests)).toBe(
      0,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (step < 2) await page.getByRole("button", { name: "Înainte", exact: true }).click();
  }
  await page.getByRole("button", { name: "Detectează ecranele" }).click();
  await expect(
    page.getByRole("region", { name: "Asistent de configurare proiecție" }).getByRole("alert"),
  ).toContainText("Nu am putut detecta ecranele");
  expect(await page.evaluate(() => (window as Window & { screenRequests?: number }).screenRequests)).toBe(1);
  await page.getByRole("button", { name: "Înainte", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Testul nu este pornit" })).toBeVisible();
  await expect(page.getByText("Test reușit", { exact: false })).toHaveCount(0);
});

test("wizard confirms actual native fullscreen, not just stored permission", async ({
  page,
  context,
  isMobile,
  request,
}) => {
  test.skip(isMobile, "Automatic fullscreen targets desktop");
  // Compile the separate output route before interacting with the source in next dev.
  await request.get("/projection-test");
  const cdp = await context.newCDPSession(page);
  const { targetInfo } = await cdp.send("Target.getTargetInfo");
  await cdp.send("Browser.setPermission", {
    browserContextId: targetInfo.browserContextId,
    permission: { name: "fullscreen", allowWithoutGesture: true },
    setting: "granted",
    origin: "http://127.0.0.1:3100",
  });
  await page.goto("/test-fixtures?screen=projection-setup");
  await page.getByRole("button", { name: "Verifică acest browser" }).click();
  await expect(page.getByText("Permis", { exact: true })).toBeVisible();
  await expect(page.getByText("Test reușit", { exact: false })).toHaveCount(0);
  for (let n = 0; n < 3; n++) await page.getByRole("button", { name: "Înainte", exact: true }).click();
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Pornește testul de proiecție" }).click();
  const output = await popupPromise;
  await expect.poll(() => output.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(output.locator(".presentation-lyrics")).toContainText("Proiecție de test");
  await expect(output.locator(".projection-controller")).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Test reușit" })).toBeVisible();
  await output.evaluate(() => document.exitFullscreen());
  await expect.poll(() => output.isClosed()).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "Testul nu este pornit" })).toBeVisible();
});
