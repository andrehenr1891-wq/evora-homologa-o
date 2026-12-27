const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "blockquote",
  "span",
  "div",
]);

/**
 * Sanitizes rich-text HTML authored in the event editor against XSS before rendering.
 */
export function sanitizeEventHtml(input: string): string {
  if (!input) return "";

  // Remove dangerous blocks entirely
  let cleaned = input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<(iframe|object|embed|form|input|button|svg|math)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(iframe|object|embed|form|input|button|svg|math)[^>]*\/?>/gi, "");

  // Strip event handlers (onload, onclick, onerror, etc.) and javascript:/data: URLs
  cleaned = cleaned
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*')/gi,
      '$1="#"',
    );

  // Filter tags against allowlist
  cleaned = cleaned.replace(
    /<\/?([a-zA-Z0-9]+)([^>]*)>/g,
    (full, rawTag: string, attrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (full.startsWith("</")) return `</${tag}>`;

      if (tag === "a") {
        const hrefMatch = /href\s*=\s*("[^"]*"|'[^']*')/i.exec(attrs);
        const href = hrefMatch ? hrefMatch[1] : '"#"';
        return `<a href=${href} target="_blank" rel="noopener noreferrer" class="text-cyan-300 underline">`;
      }

      if (tag === "img") {
        const srcMatch = /src\s*=\s*("https?:\/\/[^"]*"|'https?:\/\/[^']*')/i.exec(attrs);
        if (!srcMatch) return "";
        const altMatch = /alt\s*=\s*("[^"]*"|'[^']*')/i.exec(attrs);
        const alt = altMatch ? altMatch[1] : '""';
        return `<img src=${srcMatch[1]} alt=${alt} class="my-3 max-h-96 rounded-xl border border-border object-cover" />`;
      }

      return `<${tag}>`;
    },
  );

  return cleaned.trim();
}

export function stripHtmlToText(input: string): string {
  if (!input) return "";
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}
