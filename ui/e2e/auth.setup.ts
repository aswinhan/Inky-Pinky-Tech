import { test as setup, expect } from "@playwright/test";
import path from "node:path";

const authFile = path.join(import.meta.dirname, ".auth/admin.json");

setup("authenticate via Duende BFF and Keycloak OIDC", async ({ page }) => {
  const email = process.env.E2E_ADMIN_EMAIL ?? "admin@inkypinky.tech";
  const password = process.env.E2E_ADMIN_PASSWORD ?? "";

  if (!password) {
    throw new Error(
      "Set E2E_ADMIN_PASSWORD before running live Aspire + Keycloak E2E tests.",
    );
  }

  await page.goto("/bff/login?returnUrl=%2Fadmin");

  await page.getByLabel(/username|email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in|log in/i }).click();

  await page.waitForURL("**/admin**");
  await expect(page.getByText(/Inky Pinky Tech CMS/i)).toBeVisible();

  await page.context().storageState({ path: authFile });
});
