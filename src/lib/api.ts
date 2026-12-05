// Centralized fetch client for FITNEX PRO MERN REST API.
// Auth Bearer token is held strictly in memory (never localStorage/sessionStorage).

let memoryToken: string | null = null;

// Production on Netlify uses VITE_API_BASE_URL=/api (same-origin Netlify Function via /api/* redirect).
// Never defaults to localhost; prevents accidental /api/api/ duplication when path already starts with /api.
const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim();
export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, '') || '/api';

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  // Avoid duplicate /api/api/... when VITE_API_BASE_URL ends with /api and path starts with /api
  if (API_BASE_URL.endsWith('/api') && (normalizedPath === '/api' || normalizedPath.startsWith('/api/'))) {
    const suffix = normalizedPath.slice('/api'.length);
    return `${API_BASE_URL}${suffix}`;
  }

  return `${API_BASE_URL}${normalizedPath}`;
}

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (memoryToken) {
    headers['Authorization'] = `Bearer ${memoryToken}`;
  }

  const url = resolveApiUrl(path);
  const res = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errData = (await res.json()) as { error?: string; message?: string };
      if (errData.error) errorMessage = errData.error;
      else if (errData.message) errorMessage = errData.message;
    }
    throw new Error(errorMessage);
  }

  if (contentType.includes('application/json')) {
    return (await res.json()) as T;
  }

  if (contentType.includes('text/html')) {
    throw new Error(
      'Received HTML instead of API JSON. Verify Netlify Functions deployed cleanly and /api/* redirect is active.'
    );
  }

  return (await res.text()) as unknown as T;
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
