/**
 * Translates arbitrary user text into the app's current UI language for display.
 * Uses the public Google Translate "gtx" endpoint (auto-detect source language).
 * For production, prefer Google Cloud Translation or another billed API with a key.
 */

const GTX_BASE =
  "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t";

const cache = new Map<string, string>();

export function gtxTargetLang(i18nLanguage: string): string {
  const base = (i18nLanguage.split("-")[0] ?? "ja").toLowerCase();
  if (base === "zh") return "zh-CN";
  return base;
}

export function peekCachedTranslation(
  raw: string,
  displayI18nLanguage: string,
): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const tl = gtxTargetLang(displayI18nLanguage);
  return cache.get(`${tl}::${trimmed}`);
}

function parseGtxResponse(body: string): string {
  try {
    const data = JSON.parse(body) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    return (data[0] as unknown[])
      .map((part) =>
        Array.isArray(part) && typeof part[0] === "string" ? part[0] : "",
      )
      .join("");
  } catch {
    return "";
  }
}

export async function translateForDisplay(
  raw: string,
  displayI18nLanguage: string,
  signal?: AbortSignal,
): Promise<string> {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const tl = gtxTargetLang(displayI18nLanguage);
  const cacheKey = `${tl}::${trimmed}`;
  const hit = cache.get(cacheKey);
  if (hit !== undefined) return hit;

  const q = trimmed.length > 4000 ? trimmed.slice(0, 4000) : trimmed;
  const url = `${GTX_BASE}&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(q)}`;

  const res = await fetch(url, { signal });
  if (!res.ok) return trimmed;

  const out = parseGtxResponse(await res.text());
  if (!out) return trimmed;

  cache.set(cacheKey, out);
  return out;
}
