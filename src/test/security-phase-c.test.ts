import { describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitBuckets } from "@/lib/rate-limit";
import { sanitizeEventHtml } from "@/lib/sanitize-html";
import { isSafeRedirectPath, validateUploadFile } from "@/lib/upload-validation";

describe("FASE C — Segurança, Rate Limiting, Uploads e Testes Negativos", () => {
  it("aplica rate limit por janela e libera após expiração", () => {
    resetRateLimitBuckets();
    const t0 = 1_700_000_000_000;

    expect(checkRateLimit("coupon:evt1", 2, 60_000, t0).allowed).toBe(true);
    expect(checkRateLimit("coupon:evt1", 2, 60_000, t0 + 1000).allowed).toBe(true);

    const blocked = checkRateLimit("coupon:evt1", 2, 60_000, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    const afterWindow = checkRateLimit("coupon:evt1", 2, 60_000, t0 + 61_000);
    expect(afterWindow.allowed).toBe(true);
  });

  it("bloqueia path traversal, SVG XSS, arquivos gigantes e tipos executáveis no upload", () => {
    expect(
      validateUploadFile({
        fileName: "../../etc/passwd",
        mimeType: "image/png",
        sizeBytes: 1024,
        kind: "image",
      }).ok,
    ).toBe(false);

    expect(
      validateUploadFile({
        fileName: "banner.svg",
        mimeType: "image/svg+xml",
        sizeBytes: 1024,
        kind: "image",
      }).ok,
    ).toBe(false);

    expect(
      validateUploadFile({
        fileName: "gigante.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 15 * 1024 * 1024,
        kind: "image",
      }).ok,
    ).toBe(false);

    expect(
      validateUploadFile({
        fileName: "payload.html",
        mimeType: "text/html",
        sizeBytes: 512,
        kind: "document",
      }).ok,
    ).toBe(false);

    const validImg = validateUploadFile({
      fileName: "banner festival.webp",
      mimeType: "image/webp",
      sizeBytes: 250_000,
      kind: "image",
    });
    expect(validImg.ok).toBe(true);
    if (validImg.ok) {
      expect(validImg.sanitizedName).toBe("banner_festival.webp");
    }
  });

  it("neutraliza vetores avançados de XSS e open-redirect", () => {
    const xssPayload =
      '<p>Evento</p><svg onload="alert(1)"><a href="javascript:alert(2)">Clique</a><iframe src="https://evil.com"></iframe>';
    const clean = sanitizeEventHtml(xssPayload);
    expect(clean).not.toContain("<svg");
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("<iframe");

    expect(isSafeRedirectPath("/e/meu-evento")).toBe(true);
    expect(isSafeRedirectPath("//evil.com")).toBe(false);
    expect(isSafeRedirectPath("/\\evil.com")).toBe(false);
    expect(isSafeRedirectPath("https://evil.com")).toBe(false);
  });
});
