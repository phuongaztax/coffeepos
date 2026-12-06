import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe("Hướng dẫn sử dụng @dat-mon", () => {
  for (const [user, vai] of [["phache1", "Pha chế"], ["thungan1", "Thu ngân"], ["quanly", "Quản lý"], ["chuquan", "Chủ quán"]] as const) {
    test(`${vai}: mở từ menu, phần của mình hiện đầu tiên`, async ({ page }) => {
      await login(page, user);
      await page.getByRole("link", { name: "Hướng dẫn" }).first().click();
      await expect(page).toHaveURL(/\/huong-dan$/);
      await expect(page.getByRole("heading", { level: 1, name: "Hướng dẫn sử dụng" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2 }).first()).toContainText(vai);
    });
  }
});
