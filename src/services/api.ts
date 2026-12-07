import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorPayload, LoginResponse } from '@/types/api';

const DEFAULT_API_PATH = '/api/v1';

function resolveBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();

  if (!configuredUrl) {
    return DEFAULT_API_PATH;
  }

  const normalizedUrl = configuredUrl.replace(/\/+$/, '');

  return normalizedUrl.endsWith('/api/v1')
    ? normalizedUrl
    : `${normalizedUrl}/api/v1`;
}

const baseURL = resolveBaseUrl();

let accessToken: string | null = null;
let refreshPromise: Promise<LoginResponse | null> | null = null;

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

const refreshClient = axios.create({
  baseURL,
  withCredentials: true,
});

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export async function refreshSession(): Promise<LoginResponse | null> {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post<LoginResponse>('/auth/refresh')
      .then((response) => {
        accessToken = response.data.accessToken;
        return response.data;
      })
      .catch(() => {
        accessToken = null;
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';
    const isAuthRequest =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh');

    if (status === 401 && original && !original._retry && !isAuthRequest) {
      original._retry = true;
      const session = await refreshSession();

      if (session) {
        original.headers.Authorization = `Bearer ${session.accessToken}`;
        return api(original);
      }

      window.dispatchEvent(new Event('auth:expired'));
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(' ');
    }

    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }

    if (error.code === 'ERR_NETWORK') {
      return 'Não foi possível conectar ao servidor. Verifique se a API está em execução.';
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Erro inesperado. Tente novamente.';
}
