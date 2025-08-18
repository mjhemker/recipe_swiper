'use client';

// Lazy-loaded PostHog instance. We import the type to avoid adding it
// eagerly to the client bundle and to satisfy TypeScript without `any`.
let posthog: import('posthog-js').PostHog | null = null;
let initialized = false;
// Buffered events captured while PostHog script hasn’t loaded or analytics
// is disabled entirely (e.g., no key provided). Stored in localStorage so
// they survive reloads/offline usage.
let queue: Array<{ event: string; properties?: Record<string, unknown>; ts: number }> = [];

const STORAGE_KEY = 'analytics-queue';

function loadQueue() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) queue = JSON.parse(raw);
  } catch {}
}

function saveQueue() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(queue.slice(-200)));
  } catch {}
}

export async function init() {
  if (initialized) return;
  loadQueue();
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com';
  if (typeof window !== 'undefined' && key) {
    try {
      const mod = await import('posthog-js');
      posthog = mod.default;
      posthog.init(key, { api_host: host, autocapture: false });
      initialized = true;
      // flush queue
      for (const item of queue) {
        posthog.capture(item.event, item.properties);
      }
      queue = [];
      saveQueue();
    } catch (e) {
      console.warn('PostHog init failed', e);
    }
  }
}

export function track(event: string, properties?: Record<string, unknown>) {
  const payload = { event, properties, ts: Date.now() };
  if (posthog) {
    posthog.capture(event, properties);
  } else {
    queue.push(payload);
    saveQueue();
  }
}
