import { type ApiErrorResponse, AppError } from '@/shared/model/error';

let inFlightRefreshPromise: Promise<Response> | null = null;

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
    try {
      if (!inFlightRefreshPromise) {
        inFlightRefreshPromise = fetch('/api/auth/refresh', { method: 'POST' });
      }

      const refreshResponse = await inFlightRefreshPromise;
      if (refreshResponse.ok) {
        return request<T>(url, mergedOptions, true);
      }
    } catch {
      // 토큰 갱신 실패 시 하단의 에러 처리 로직 동일하게 적용
    } finally {
      inFlightRefreshPromise = null;
    }
  }

  if (response.status === 401 && typeof window !== 'undefined') {
    window.location.href = '/login';
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorResponse;
    throw new AppError(
      errorBody.error.code,
      errorBody.error.message ?? '요청을 처리하는 중 오류가 발생했습니다.',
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

  if (!response.ok) {
    const errorBody = body as ApiErrorResponse;
    throw new AppError(
      errorBody.error.code,
      errorBody.error.message ?? '파일 업로드에 실패했습니다.',
    );
  }

  return body as T;
}
