const SAFE_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const SAFE_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export function validateUploadFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  kind: "image" | "document";
}): { ok: true; sanitizedName: string } | { ok: false; reason: string } {
  const rawName = params.fileName.trim();
  if (
    !rawName ||
    rawName.includes("..") ||
    rawName.includes("/") ||
    rawName.includes("\\") ||
    rawName.includes("\0")
  ) {
    return { ok: false, reason: "Nome de arquivo inválido ou inseguro." };
  }

  const maxBytes = params.kind === "image" ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES;
  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return {
      ok: false,
      reason: `Arquivo excede o limite permitido (${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }

  const allowedTypes = params.kind === "image" ? SAFE_IMAGE_MIME_TYPES : SAFE_DOCUMENT_MIME_TYPES;
  if (!allowedTypes.has(params.mimeType.toLowerCase())) {
    return {
      ok: false,
      reason: "Tipo de arquivo não permitido por política de segurança.",
    };
  }

  const sanitizedName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  if (!sanitizedName) {
    return { ok: false, reason: "Nome de arquivo inválido." };
  }

  return { ok: true, sanitizedName };
}

export function isSafeRedirectPath(rawPath: string | undefined): boolean {
  if (!rawPath) return false;
  if (!rawPath.startsWith("/")) return false;
  if (rawPath.startsWith("//") || rawPath.startsWith("/\\")) return false;
  return !/[\r\n\0]/.test(rawPath);
}
