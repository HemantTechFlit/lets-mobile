import {
  peekCachedTranslation,
  translateForDisplay,
} from "@/lib/translate-for-display";
import { useEffect, useState } from "react";

/**
 * Returns comment text translated into the active i18n language for display.
 */
export function useTranslatedCommentDisplay(
  raw: string | undefined,
  i18nLanguage: string,
): { text: string; pending: boolean } {
  const source = raw?.trim() ?? "";

  const [text, setText] = useState(() => {
    if (!source) return "";
    return peekCachedTranslation(source, i18nLanguage) ?? source;
  });
  const [pending, setPending] = useState(() => {
    if (!source) return false;
    return peekCachedTranslation(source, i18nLanguage) === undefined;
  });

  useEffect(() => {
    if (!source) {
      setText("");
      setPending(false);
      return;
    }

    const cached = peekCachedTranslation(source, i18nLanguage);
    if (cached !== undefined) {
      setText(cached);
      setPending(false);
      return;
    }

    const ac = new AbortController();
    setText(source);
    setPending(true);

    let cancelled = false;
    void translateForDisplay(source, i18nLanguage, ac.signal)
      .then((out) => {
        if (!cancelled) {
          setText(out);
          setPending(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setText(source);
          setPending(false);
        }
      });

    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [source, i18nLanguage]);

  return { text, pending };
}
