import { env } from '../config/env';
import { authStorage } from './auth.storage';

export class ApiError extends Error {
  status: number;
  body?: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

async function parseError(
  response: Response,
): Promise<{ message: string; body?: unknown }> {
  try {
    const data = (await response.json()) as {
      message?: string | string[] | Record<string, unknown>;
    };

    if (typeof data.message === 'object' && data.message !== null) {
      const payload = data.message as Record<string, unknown>;
      if (payload.codigo === 'CREDITO_EXCEDIDO') {
        return {
          message: 'El cliente supera su límite de crédito',
          body: data,
        };
      }
    }

    if (Array.isArray(data.message)) {
      return { message: data.message.join(', '), body: data };
    }
    if (typeof data.message === 'string') {
      return { message: data.message, body: data };
    }
    return { message: `Error en la API: ${response.status}`, body: data };
  } catch {
    // respuesta no JSON
  }

  return { message: `Error en la API: ${response.status}` };
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const token = authStorage.getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers ?? {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${env.apiUrl}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const { message, body } = await parseError(response);
    throw new ApiError(message, response.status, body);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(
    path: string,
    body: unknown,
    headers?: Record<string, string>,
  ) => apiRequest<T>(path, { method: 'POST', body, headers }),
  patch: <T>(path: string, body: unknown) =>
    apiRequest<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};
