// Importing this module does not access browser signals, persistent storage or the network.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validId(value) {
  return (
    typeof value === 'string' &&
    value.length === 36 &&
    uuid.test(value) &&
    value !== '00000000-0000-0000-0000-000000000000'
  );
}

function read(get, valid) {
  try {
    const value = get();
    return valid(value) ? value : null;
  } catch {
    return null;
  }
}

function dimension(value) {
  return Number.isInteger(value) && value > 0 && value <= 32768;
}

// Check specific families first because Edge includes Chrome and iOS includes Mac tokens.
const browsers = [
  [/Edg(?:e|A|iOS)?\//, 'edge'],
  [/Firefox\/|FxiOS\//, 'firefox'],
  [/Chrom(?:e|ium)\/|CriOS\//, 'chromium'],
  [/Version\/.*Safari\//, 'safari'],
];
const platforms = [
  [/Android/, 'android'],
  [/iPhone|iPad|iPod/, 'ios'],
  [/CrOS/, 'chromeos'],
  [/Windows/, 'windows'],
  [/Macintosh/, 'macos'],
  [/Linux/, 'linux'],
];

function signals() {
  return {
    profile: read(
      () => {
        const ua = navigator.userAgent;
        const family = browsers.find(([pattern]) => pattern.test(ua))?.[1];
        const platform = platforms.find(([pattern]) => pattern.test(ua))?.[1];
        const cores = navigator.hardwareConcurrency;
        if (!family || !platform || !Number.isInteger(cores) || cores < 1) return null;
        return { family, platform, cores: Math.min(32, cores) };
      },
      (value) => value !== null,
    ),
    webDriver: read(
      () => navigator.webdriver,
      (v) => typeof v === 'boolean',
    ),
    language: read(
      () => navigator.language,
      (v) => typeof v === 'string' && /^[a-zA-Z0-9-]{1,35}$/.test(v),
    ),
    timeZone: read(
      () => Intl.DateTimeFormat().resolvedOptions().timeZone,
      (v) => typeof v === 'string' && /^[a-zA-Z0-9_+\-/]{1,64}$/.test(v),
    ),
    // Bucket the long and short sides so an orientation change preserves this component.
    screen: read(() => {
      const { width, height } = window.screen;
      if (!dimension(width) || !dimension(height)) return null;
      return [Math.ceil(Math.max(width, height) / 100), Math.ceil(Math.min(width, height) / 100)];
    }, Array.isArray),
  };
}

/** Submit one already-issued action challenge to the application's first-party route. */
export async function identify(options) {
  const { challengeId, endpoint, signal } = options ?? {};
  if (!validId(challengeId)) return { status: 'unavailable' };
  let timer;
  let controller;
  let cancel;
  try {
    const url = new URL(endpoint, location.origin);
    if (
      typeof endpoint !== 'string' ||
      !endpoint.startsWith('/') ||
      url.origin !== location.origin ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return { status: 'unavailable' };
    if (signal?.aborted) return { status: 'cancelled' };
    controller = new AbortController();
    cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(cancel, 3000);
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      mode: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      // Some engines send Origin: null on same-origin POST with no-referrer.
      // Send the origin alone so the first-party server can enforce its CSRF check.
      referrerPolicy: 'origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: 2, challengeId, signals: signals() }),
      signal: controller.signal,
    });
    if (
      !response.ok ||
      !response.headers.get('content-type')?.toLowerCase().startsWith('application/json')
    )
      return { status: 'unavailable' };
    // Only an opaque server receipt crosses back into application code.
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let json = '';
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 1024) {
        controller.abort();
        return { status: 'unavailable' };
      }
      json += decoder.decode(value, { stream: true });
    }
    const receipt = JSON.parse(json + decoder.decode());
    if (!validId(receipt?.eventId)) return { status: 'unavailable' };
    return { status: 'observed', eventId: receipt.eventId };
  } catch {
    return { status: signal?.aborted ? 'cancelled' : 'unavailable' };
  } finally {
    clearTimeout(timer);
    if (cancel) signal?.removeEventListener('abort', cancel);
  }
}
