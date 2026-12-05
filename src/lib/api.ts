// Centralized fetch client for FITNEX PRO MERN REST API.
// Auth Bearer token is held strictly in memory (never localStorage/sessionStorage).

let memoryToken: string | null = null;

// In production (e.g. Netlify frontend -> Render backend), set VITE_API_BASE_URL
// to your deployed Express origin (e.g. https://fitnex-pro-api.onrender.com).
// When unset (local dev or same-origin hosting), relative /api/* paths are used.
const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim();
export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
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
      const errData = (await res.json()) as { error?: string };
      if (errData.error) errorMessage = errData.error;
    } else if (res.status === 404 && !API_BASE_URL && typeof window !== 'undefined' && window.location.hostname.endsWith('netlify.app')) {
      errorMessage = 'Backend API not reachable (404). Set VITE_API_BASE_URL in Netlify to your deployed Render backend URL.';
    }
    throw new Error(errorMessage);
  }

  if (contentType.includes('application/json')) {
    return (await res.json()) as T;
  }

  if (contentType.includes('text/html') && path.startsWith('/api')) {
    throw new Error(
      'Received HTML instead of API JSON. Set VITE_API_BASE_URL in Netlify environment variables to your Render backend URL.'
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
