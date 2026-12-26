import { translator, type Locale } from '#lib/i18n/index.js';

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/**
 * The page the service worker shows without signal. It stands alone, because nothing else can be
 * loaded then, and says nothing about who is signed in. It tries again when the signal is back.
 */
export function offlinePage(locale: Locale): string {
  const t = translator(locale);
  const [title, text, retry] = [t('offline.title'), t('offline.text'), t('common.retry')].map(
    escape,
  );
  return `<!doctype html>
<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#095c39">
<title>${title}</title>
<style>
  body { margin: 0; min-height: 100dvh; display: grid; place-content: center; justify-items: center;
    gap: 12px; padding: 24px; box-sizing: border-box; text-align: center;
    background: #f5f9f6; color: #15211a; font: 16px/1.5 system-ui, sans-serif; }
  h1 { margin: 0; font-size: 24px; }
  p { margin: 0; max-width: 20rem; color: #5a675f; }
  button { margin-top: 12px; min-height: 48px; padding: 0 24px; border: 0; border-radius: 12px;
    background: #0f7648; color: #fff; font: inherit; font-weight: 600; }
</style>
</head>
<body>
<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0f7648" stroke-width="1.5"
  stroke-linecap="round" aria-hidden="true"><path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01M3 3l18 18"/></svg>
<h1>${title}</h1>
<p>${text}</p>
<button type="button" onclick="location.reload()">${retry}</button>
<script>
  // The phone says "online" before the network really works, so ask the server itself.
  (async function again() {
    const up = await fetch('/healthz').then((r) => r.ok, () => false);
    if (up) location.reload();
    else setTimeout(again, 3000);
  })();
</script>
</body>
</html>
`;
}
