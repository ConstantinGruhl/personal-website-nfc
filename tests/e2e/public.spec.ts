import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectAccessible(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test("public homepage contains only public profile content", async ({ page }) => {
  const response = await page.goto("/");
  await expect(page.getByRole("heading", { name: "YOUR_NAME" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Contact details stay off|Temporarily unavailable|Checking access/ })).toBeVisible();
  const html = await response?.text();
  expect(html).not.toContain("YOUR_PRIVATE_CV_SUMMARY");
  expect(html).not.toContain("YOUR_PRIVATE_LOCATION");
  await expectAccessible(page);
});

test("unlock is a single accessible paste-friendly field", async ({ page }) => {
  await page.goto("/unlock");
  await expect(page.getByLabel("Enter access code")).toHaveAttribute("autocomplete", "off");
  await expectAccessible(page);
});

test("unauthorized CV is locked and not indexed", async ({ page }) => {
  const response = await page.goto("/cv");
  await expect(page.getByRole("heading", { name: "A private professional view." })).toBeVisible();
  const cacheControl = response?.headers()["cache-control"] ?? "";
  expect(cacheControl).toMatch(/no-store|no-cache/);
  if (process.env.CI) expect(cacheControl).toContain("no-store");
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  await expectAccessible(page);
});

test("about page explains the core and optional modules", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "A simple profile with optional modules" })).toBeVisible();
  await expect(page.getByText("NFC card", { exact: true })).toBeVisible();
  await expectAccessible(page);
});
