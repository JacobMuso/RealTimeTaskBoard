import { expect, test } from "@playwright/test";

test("board page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "RealTimeTaskBoard" })).toBeVisible();
});
