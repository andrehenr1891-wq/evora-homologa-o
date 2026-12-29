import { expect, test } from "@playwright/test";

test.describe("EVORA public read-only routes", () => {
  test("home renders hero image and without links to removed /marca or /sistema-visual pages", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/EVORA/);
    await expect(page.locator('a[href="/marca"]')).toHaveCount(0);
    await expect(page.locator('a[href="/sistema-visual"]')).toHaveCount(0);

    const heroImg = page.locator(".hero-visual > img");
    await expect(heroImg).toBeVisible();
    const imageLoaded = await heroImg.evaluate(
      (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
    );
    expect(imageLoaded).toBe(true);

    await expect(page.getByText("EVORATICKETS").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Explorar eventos/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Conta de Comprador/i })).toHaveCount(0);
  });

  test("public /ingressos page loads cleanly with Criar Conta button", async ({ page }) => {
    await page.goto("/ingressos");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByRole("link", { name: "Criar Conta" })).toBeVisible();
  });

  test("removed /marca and /sistema-visual return not found view", async ({ page }) => {
    for (const removedPath of ["/marca", "/sistema-visual"]) {
      await page.goto(removedPath);
      await expect(page.getByText("404")).toBeVisible();
    }
  });

  test("institutional, product, and legal draft routes load cleanly", async ({ page }) => {
    for (const route of [
      "/sobre",
      "/planos",
      "/ingressos",
      "/e",
      "/contato",
      "/ajuda",
      "/produtos/platform",
      "/produtos/tickets",
      "/produtos/market",
      "/produtos/production",
      "/termos",
      "/privacidade",
      "/cookies",
      "/cancelamento",
    ]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      const bodyText = (await page.locator("body").innerText()).toLowerCase();
      expect(bodyText).not.toContain("minuta");
      expect(bodyText).not.toContain("rascunho");
      expect(bodyText).not.toContain("em desenvolvimento");
      expect(bodyText).not.toContain("homologação");
      expect(bodyText).not.toContain("fase 1");
    }
  });

  test("protected /organizacoes redirects unauthenticated users to /auth without Google login", async ({
    page,
  }) => {
    await page.goto("/organizacoes");
    await expect(page).toHaveURL(/\/auth/);
    await expect(page.getByRole("heading", { name: /Bem-vindo à EVORA/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Continuar com Google/i })).toHaveCount(0);
  });

  test("reset password page without recovery link shows guidance", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByText(/Abra o link de recuperação/i)).toBeVisible();
  });
});
