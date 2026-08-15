/**
 * API client.
 *
 * In dev, Vite proxies `/api` to the backend so the browser sees one origin and
 * CORS never comes up. In production, `VITE_API_URL` points at the deployed API.
 */

import type {
  Application,
  ApplicationStats,
  Cv,
  Health,
  Preference,
  Resume,
  SearchPlan,
  Timeline,
  UserProfile,
} from './types';

const BASE = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'mevron.autoapply.token';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Fires when a request 401s, so the app can drop back to the sign-in screen. */
export const SESSION_EXPIRED = 'mevron:session-expired';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, auth = true } = options;
  const headers: Record<string, string> = {};

  if (auth) {
    const stored = token.get();
    if (!stored) throw new ApiError('You are signed out', 401);
    headers.Authorization = `Bearer ${stored}`;
  }

  // Never set Content-Type for FormData — the browser must add the boundary.
  if (body !== undefined && !formData) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(
      `Cannot reach the Mevron API at ${BASE}. Is the backend running?`,
      0,
    );
  }

  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : (payload?.message ?? `Request failed with status ${response.status}`);

    if (response.status === 401) {
      token.clear();
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED));
    }

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export const api = {
  raw: request,

  // ── Auth ──────────────────────────────────────────────────────────────
  async login(email: string, password: string) {
    const result = await request<{ accessToken: string; user: unknown }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
    token.set(result.accessToken);
    return request<UserProfile>('/auth/me');
  },

  async register(input: { email: string; password: string; fullName: string }) {
    const result = await request<{ accessToken: string; user: unknown }>('/auth/register', {
      method: 'POST',
      body: input,
      auth: false,
    });
    token.set(result.accessToken);
    return request<UserProfile>('/auth/me');
  },

  me: () => request<UserProfile>('/auth/me'),
  updateProfile: (patch: Partial<UserProfile>) =>
    request<UserProfile>('/users/me', { method: 'PATCH', body: patch }),
  health: () => request<Health>('/health', { auth: false }),

  // ── Preferences ───────────────────────────────────────────────────────
  preferences: () => request<Preference>('/preferences'),
  updatePreferences: (patch: Partial<Preference>) =>
    request<Preference>('/preferences', { method: 'PATCH', body: patch }),
  searchPlan: () => request<SearchPlan>('/preferences/search-plan'),

  // ── CVs ───────────────────────────────────────────────────────────────
  listCvs: () => request<Cv[]>('/cv'),
  uploadCv: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Cv>('/cv/upload', { method: 'POST', formData });
  },
  cv: (id: string) => request<Cv>(`/cv/${id}`),
  setPrimaryCv: (id: string) => request<Cv>(`/cv/${id}/primary`, { method: 'POST' }),
  reparseCv: (id: string) => request<Cv>(`/cv/${id}/reparse`, { method: 'POST' }),
  deleteCv: (id: string) => request<void>(`/cv/${id}`, { method: 'DELETE' }),

  // ── Résumés ───────────────────────────────────────────────────────────
  listResumes: (limit = 100) => request<Resume[]>(`/resumes?limit=${limit}`),
  resume: (id: string) => request<Resume>(`/resumes/${id}`),
  generateResume: (input: {
    jobTitle: string;
    companyName?: string;
    jobDescription?: string;
    searchRole?: string;
    cvId?: string;
    force?: boolean;
  }) => request<Resume>('/resumes/generate', { method: 'POST', body: input }),

  // ── Applications ──────────────────────────────────────────────────────
  listApplications: (params: { limit?: number; status?: string } = {}) => {
    const query = new URLSearchParams();
    query.set('limit', String(params.limit ?? 100));
    if (params.status) query.set('status', params.status);
    return request<Application[]>(`/applications?${query}`);
  },
  stats: () => request<ApplicationStats>('/applications/stats'),
  timeline: (days = 30) => request<Timeline>(`/applications/timeline?days=${days}`),
};

/**
 * Downloads an authenticated file.
 *
 * A plain `<a href>` can't carry the bearer token, so the bytes are fetched,
 * turned into an object URL, clicked, and revoked.
 */
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const stored = token.get();
  const response = await fetch(`${BASE}${path}`, {
    headers: stored ? { Authorization: `Bearer ${stored}` } : {},
  });

  if (!response.ok) throw new ApiError('That file could not be downloaded', response.status);

  const disposition = response.headers.get('Content-Disposition') ?? '';
  const name = decodeURIComponent(disposition.match(/filename="?([^"]+)"?/)?.[1] ?? fallbackName);

  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
