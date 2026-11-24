import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { type ApiErrorResponse, AppError } from '@/shared/model/error';

let inFlightRefreshPromise: Promise<Response> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  try {
    if (!inFlightRefreshPromise) {
      inFlightRefreshPromise = fetch('/api/auth/refresh', { method: 'POST' });
    }

    const refreshResponse = await inFlightRefreshPromise;
    return refreshResponse.ok;
  } catch {
    return false;
  } finally {
    inFlightRefreshPromise = null;
  }
}

function redirectToLogin() {
  if (typeof window !== 'undefined') {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/login?reason=${AUTH_REDIRECT_REASON.SESSION_EXPIRED}`;
  }
}

async function request<T>(url: string, options: RequestInit = {}, retried = false): Promise<T> {
  const mergedOptions: RequestInit = {
    cache: 'no-store',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  const response = await fetch(url, mergedOptions);
  const body = await response.json();

  if (response.status === 401 && !retried) {
    const isRefreshed = await refreshAccessToken();
    if (isRefreshed) {
      return request<T>(url, mergedOptions, true);
    }
  }

  if (response.status === 401) {
    redirectToLogin();
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorResponse;
    throw new AppError(
      errorBody.error.code,
      errorBody.error.message ?? '요청을 처리하는 중 문제가 발생했습니다.',
    );
  }

  return body as T;
}

export const apiClient = {
  get: <T>(url: string, options?: Omit<RequestInit, 'method'>) =>
    request<T>(url, { ...options, method: 'GET' }),

  post: <T>(url: string, body?: unknown, options?: Omit<RequestInit, 'method' | 'body'>) =>
    request<T>(url, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),

  put: <T>(url: string, body?: unknown, options?: Omit<RequestInit, 'method' | 'body'>) =>
    request<T>(url, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }),

  delete: <T>(url: string, options?: Omit<RequestInit, 'method'>) =>
    request<T>(url, { ...options, method: 'DELETE' }),
};

export async function uploadFile<T>(
  url: string,
  file: File,
  fieldName = 'file',
  options?: Omit<RequestInit, 'method' | 'body'>,
  retried = false,
): Promise<T> {
  const formData = new FormData();
  formData.set(fieldName, file);

  const response = await fetch(url, {
    ...options,
    method: 'POST',
    body: formData,
    headers: {
      ...options?.headers,
    },
  });
  const body = await response.json();

  if (response.status === 401 && !retried) {
    const isRefreshed = await refreshAccessToken();
    if (isRefreshed) {
      return uploadFile<T>(url, file, fieldName, options, true);
    }
  }

  if (response.status === 401) {
    redirectToLogin();
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorResponse;
    throw new AppError(
      errorBody.error.code,
      errorBody.error.message ?? '파일 업로드에 실패했습니다.',
    );
  }

  return body as T;
}
