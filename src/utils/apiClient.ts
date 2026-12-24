// Centralized authenticated API client.
// Session authentication uses server-issued HttpOnly cookies (`credentials: 'include'`).
// CSRF protection uses a session-bound Synchronizer Token held strictly in JS memory (never localStorage).

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token && token.trim() ? token.trim() : null;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function clearCsrfToken(): void {
  inMemoryCsrfToken = null;
}

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});

  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }

  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS' && inMemoryCsrfToken) {
    headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }

  // AI requests can take longer than ordinary API calls, but they must never
  // leave the UI spinner running forever if the server or upstream model stalls.
  const isAiRequest = input.startsWith('/api/gemini/');
  if (!isAiRequest) {
    return fetch(input, {
      ...init,
      method,
      headers,
      credentials: 'include',
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 100_000);
  const externalSignal = init.signal;
  const abortFromCaller = () => controller.abort();

  if (externalSignal?.aborted) {
    controller.abort();
  } else {
    externalSignal?.addEventListener('abort', abortFromCaller, { once: true });
  }

  try {
    return await fetch(input, {
      ...init,
      method,
      headers,
      signal: controller.signal,
      credentials: 'include',
    });
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortFromCaller);
  }
}
