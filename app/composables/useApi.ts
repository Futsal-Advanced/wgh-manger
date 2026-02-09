import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig, type AxiosError } from 'axios';
import type { ApiResponse } from '~/types';

let apiInstance: AxiosInstance | null = null;
let isRedirectingToLogin = false;
let abortController: AbortController | null = null;

// 에러가 이미 처리되었는지 확인하는 심볼
const HANDLED_ERROR_KEY = '__apiErrorHandled__';

// 새로운 AbortController 생성
const createAbortController = () => {
  abortController = new AbortController();
  return abortController;
};

// 모든 대기 중인 요청 취소
const cancelAllPendingRequests = () => {
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
};

// 에러를 처리됨으로 마킹
const markErrorAsHandled = (error: unknown) => {
  if (error && typeof error === 'object') {
    (error as Record<string, boolean>)[HANDLED_ERROR_KEY] = true;
  }
  return error;
};

export function useApi() {
  const config = useRuntimeConfig();

  // Singleton 패턴으로 axios 인스턴스 생성
  if (!apiInstance) {
    apiInstance = axios.create({
      baseURL: config.public.apiBaseUrl as string,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request 인터셉터: Authorization 헤더 자동 추가
    apiInstance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        // 이미 로그인 페이지로 리다이렉트 중이면 요청 취소
        if (isRedirectingToLogin) {
          const controller = new AbortController();
          controller.abort();
          config.signal = controller.signal;
          return config;
        }

        if (import.meta.client) {
          const token = localStorage.getItem('wgh_access_token');
          if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }

        // AbortController가 없으면 생성
        if (!abortController) {
          createAbortController();
        }
        config.signal = abortController!.signal;

        return config;
      },
      (error) => {
        return Promise.reject(error);
      },
    );

    // Response 인터셉터: API 응답 래퍼 처리 및 401 에러 처리
    apiInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        // API 응답이 { code, message, data } 형식이면 data만 반환
        if (response.data && typeof response.data === 'object' && 'data' in response.data) {
          return { ...response, data: response.data.data };
        }
        return response;
      },
      (error) => {
        // 요청이 취소된 경우 (처리됨으로 마킹)
        if (axios.isCancel(error) || error.name === 'CanceledError') {
          return Promise.reject(markErrorAsHandled(error));
        }

        // 401 Unauthorized - 인증 만료
        if (error.response?.status === 401) {
          // 이미 리다이렉트 중이면 중복 처리 방지
          if (!isRedirectingToLogin && import.meta.client) {
            isRedirectingToLogin = true;

            // 모든 대기 중인 요청 취소
            cancelAllPendingRequests();

            // 토큰 제거
            localStorage.removeItem('wgh_access_token');
            localStorage.removeItem('wgh_refresh_token');

            // 한 번만 alert 표시
            alert('인증이 만료되었습니다. 다시 로그인해주세요.');

            // 로그인 페이지로 이동
            window.location.href = '/login';
          }
          // 401 에러는 처리됨으로 마킹
          return Promise.reject(markErrorAsHandled(error));
        }

        return Promise.reject(error);
      },
    );
  }

  return {
    api: apiInstance,
  };
}

// 로그인 성공 시 플래그 초기화 (useAuth에서 호출)
export function resetApiAuthState() {
  isRedirectingToLogin = false;
  createAbortController();
}

// 에러가 이미 처리되었는지 확인 (컴포넌트에서 사용)
export function isApiErrorHandled(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  return (error as Record<string, boolean>)[HANDLED_ERROR_KEY] === true;
}
