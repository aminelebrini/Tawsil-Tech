import axios from 'axios';
import type { AuthUser } from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface FastApiValidationItem {
  loc?: Array<string | number>;
  msg?: string;
}

export function formatApiError(err: unknown, fallback = 'An unexpected error occurred'): string {
  if (!err) return fallback;

  if (typeof err === 'string') return err;

  const axiosErr = err as {
    response?: { data?: { detail?: unknown; message?: unknown } };
    message?: string;
  };

  const detail = axiosErr.response?.data?.detail;

  if (Array.isArray(detail)) {
    const formatted = detail
      .map((item: unknown) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const entry = item as FastApiValidationItem;
          const locParts = Array.isArray(entry.loc)
            ? entry.loc.filter((part) => part !== 'body')
            : [];
          const field = locParts.length > 0 ? String(locParts[locParts.length - 1]) : '';
          const msg = typeof entry.msg === 'string' ? entry.msg : JSON.stringify(item);
          return field ? `${field}: ${msg}` : msg;
        }
        return String(item);
      })
      .filter(Boolean)
      .join('; ');
    return formatted || fallback;
  }

  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (detail && typeof detail === 'object') {
    const obj = detail as { msg?: unknown; message?: unknown };
    if (typeof obj.msg === 'string') return obj.msg;
    if (typeof obj.message === 'string') return obj.message;
    return JSON.stringify(detail);
  }

  const message = axiosErr.response?.data?.message;
  if (typeof message === 'string' && message.trim()) {
    return message;
  }

  if (typeof axiosErr.message === 'string' && axiosErr.message.trim()) {
    return axiosErr.message;
  }

  return fallback;
}

export function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const obj = data as { items?: unknown; results?: unknown; data?: unknown };
    if (Array.isArray(obj.items)) return obj.items as T[];
    if (Array.isArray(obj.results)) return obj.results as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

export function getStoredToken(): string | null {
  return localStorage.getItem('token');
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser): void {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuthSession(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function getRoleHomeRoute(role?: string): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'client':
      return '/client';
    case 'livreur':
      return '/livreur';
    case 'destinataire':
      return '/suivi';
    default:
      return '/suivi';
  }
}

export default api;
