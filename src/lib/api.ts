// Centralized fetch client for FITNEX PRO MERN REST API.
// Auth Bearer token is held strictly in memory (never localStorage/sessionStorage).

let memoryToken: string | null = null;

// Production on Netlify and AI Studio both serve the React SPA and /api/* backend on the same origin.
// Prevent stale cross-origin VITE_API_BASE_URL values (e.g. pointing to another domain during preview)
// from causing CORS / "Failed to fetch" errors on same-origin full-stack hosts.
const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '') || '/api';

function resolveEffectiveApiBase(): string {
  if (typeof window === 'undefined') {
    return RAW_API_BASE;
  }

  // Relative paths like "/api" always work cleanly on the current origin
  if (!/^https?:\/\//i.test(RAW_API_BASE)) {
    return RAW_API_BASE.startsWith('/') ? RAW_API_BASE : `/${RAW_API_BASE}`;
  }

  try {
    const configured = new URL(RAW_API_BASE);
    const currentOrigin = window.location.origin;

    // If configured URL matches current origin, use relative path for clean same-origin calls
    if (configured.origin === currentOrigin) {
      return configured.pathname.replace(/\/+$/, '') || '/api';
    }

    // On full-stack same-origin runtimes (AI Studio preview, localhost, Netlify sites/previews),
    // always prefer same-origin "/api" so preview/dev never breaks trying to call another domain
    const host = window.location.hostname.toLowerCase();
    const isSameOriginFullStackHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app') ||
      host.endsWith('.netlify.app');

    if (isSameOriginFullStackHost) {
      return '/api';
    }

    return RAW_API_BASE;
  } catch {
    return '/api';
  }
}

export const API_BASE_URL = resolveEffectiveApiBase();

function joinBaseAndPath(base: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  // Avoid duplicate /api/api/... when base ends with /api and path starts with /api
  if (base.endsWith('/api') && (normalizedPath === '/api' || normalizedPath.startsWith('/api/'))) {
    const suffix = normalizedPath.slice('/api'.length);
    return `${base}${suffix}`;
  }

  return `${base}${normalizedPath}`;
}

export function resolveApiUrl(path: string): string {
  return joinBaseAndPath(API_BASE_URL, path);
}

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function fetchWithFallback(url: string, path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    // If a cross-origin API base failed with a network/CORS error, fall back to same-origin /api
    const sameOriginUrl = joinBaseAndPath('/api', path);
    if (url !== sameOriginUrl) {
      try {
        return await fetch(sameOriginUrl, init);
      } catch {
        // continue to brief retry below
      }
    }

    // One brief automatic retry for transient restarts / cold starts
    await new Promise((resolve) => setTimeout(resolve, 600));
    try {
      return await fetch(sameOriginUrl, init);
    } catch {
      throw err;
    }
  }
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
  let res = await fetchWithFallback(url, path, {
    ...options,
    headers,
  });

  let contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    res = await fetchWithFallback(joinBaseAndPath('/api', path), path, {
      ...options,
      headers,
    });
    contentType = res.headers.get('content-type') || '';
  }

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
