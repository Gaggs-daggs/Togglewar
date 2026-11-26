const STORAGE_KEY = 'shippulse_visitor_identity';

export function generateVisitorId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `visitor_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `visitor_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') {
    return generateVisitorId();
  }
  const params = new URLSearchParams(window.location.search);
  const queryId = params.get('identity')?.trim();
  if (queryId) {
    window.localStorage.setItem(STORAGE_KEY, queryId);
    return queryId;
  }

  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) {
    return existing;
  }

  const fresh = generateVisitorId();
  window.localStorage.setItem(STORAGE_KEY, fresh);
  return fresh;
}

export function saveVisitorId(id: string): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, id);
  }
}

