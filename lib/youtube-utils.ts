/** Extract canonical 11-character YouTube video id from common URL shapes. */
export function extractYoutubeVideoId(input: string): string | null {
  const s = input.trim();
  if (!s) return null;

  const patterns: RegExp[] = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})(?=[?&#/]|$)/,
    /[?&]v=([a-zA-Z0-9_-]{11})(?=&|#|$)/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})(?=[?&#/]|$)/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})(?=[?&#/]|$)/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})(?=[?&#/]|$)/,
  ];

  for (const re of patterns) {
    const m = s.match(re);
    if (m?.[1]) return m[1];
  }

  return null;
}

export function youtubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

/**
 * Best-effort check before opening youtube.com in a browser.
 * oEmbed returns 404 when the video is gone, private in a way that hides metadata, or the id is invalid.
 * It does **not** match playback in the browser 1:1 (e.g. embedding-disabled public videos may return 401),
 * so we only treat 404 as "do not open" and still open for other responses or network errors.
 */
export async function youtubeOEmbedPreflight(
  watchUrl: string,
  timeoutMs = 8000,
): Promise<"not_found" | "open"> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const oembed = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(
      watchUrl,
    )}`;
    const res = await fetch(oembed, { signal: controller.signal });
    if (res.status === 404) return "not_found";
    return "open";
  } catch {
    return "open";
  } finally {
    clearTimeout(t);
  }
}
