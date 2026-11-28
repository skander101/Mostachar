import { expect, test } from "@playwright/test";

test("connexion par profil et RBAC", async ({ page }) => {
  await page.goto("/fr/login");
  await page.getByRole("button", { name: /Membre commission/ }).first().click();
  await expect(page).toHaveURL(/\/fr\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pilotage des marchés publics");
  await expect(page.getByRole("link", { name: "Administration" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Plan annuel & consultations" })).toBeVisible();
});

test("création d'une consultation via l'assistant", async ({ page }) => {
  await page.goto("/fr/consultations");
  await page.getByRole("button", { name: "Nouvelle consultation" }).click();
  await page.getByLabel("Objet de la consultation (FR)").fill("Consultation E2E");
  await page.getByLabel("Objet de la consultation (AR)").fill("استشارة اختبار");
  await page.getByRole("textbox", { name: "Direction", exact: true }).fill("Direction E2E");
  await page.getByLabel("Montant estimé (TND)").fill("250000");
  await page.getByRole("button", { name: "Suivant" }).click();
  await expect(page.getByText("Appel d'offres restreint").first()).toBeVisible();
  await page.getByRole("button", { name: "Suivant" }).click();
  await page.getByRole("button", { name: "Suivant" }).click();
  await page.getByRole("button", { name: "Créer la consultation" }).click();
  await expect(page).toHaveURL(/\/fr\/consultations\/[^/]+$/, { timeout: 15_000 });
  await expect(page.getByText("Consultation créée")).toBeVisible();
});

test("bascule FR/AR et RTL instantané", async ({ page }) => {
  await page.goto("/fr/dashboard");
  await page.getByRole("group", { name: "Langue" }).getByRole("button", { name: "ar" }).click();
  await expect(page).toHaveURL(/\/ar\/dashboard$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("إدارة الصفقات العمومية");
});

test("chat juridique en mode mock avec citations", async ({ page }) => {
  await page.goto("/fr/juridique");
  await page
    .getByRole("textbox", { name: "Votre question juridique…" })
    .fill("Quel est le délai de publication d'un appel d'offres ?");
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(page.getByText(/MODE MOCK/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Article 12/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Validation humaine recommandée/)).toBeVisible({ timeout: 15_000 });
});

test("import Excel simulé jusqu'à confirmation", async ({ page }) => {
  await page.goto("/fr/documents");
  await page.getByRole("tab", { name: "Import Excel" }).click();
  await page.locator("#import-xlsx").setInputFiles({
    name: "consultations.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.from("mock-xlsx-content"),
  });
  await page.getByRole("button", { name: "Simuler l'import" }).click();
  await expect(page.getByRole("heading", { name: "Mapping des colonnes" })).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Suivant" }).click();
  await expect(page.getByRole("heading", { name: "Aperçu et contrôle" })).toBeVisible();
  await page.getByRole("button", { name: "Suivant" }).click();
  await page.getByRole("button", { name: "Confirmer l'import" }).click();
  await expect(page.getByText(/consultation\(s\) importée\(s\)/)).toBeVisible({ timeout: 10_000 });
});
