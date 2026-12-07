import { supabase } from '../utils/supabase.js';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1');

export class ApiError extends Error {
  constructor(message, status, code, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function getAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function apiRequest(path, { method = 'GET', body = null, isFormData = false } = {}) {
  const token = await getAccessToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === null ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Cannot connect to the backend API (${API_BASE}). Make sure the backend server is running.`,
      0,
      'NETWORK_ERROR'
    );
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    const errObj = payload?.error || {};
    throw new ApiError(
      errObj.message || `Request failed (${res.status})`,
      res.status,
      errObj.code || 'API_ERROR',
      errObj.details || null
    );
  }

  return payload;
}

export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDateOnly(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}
