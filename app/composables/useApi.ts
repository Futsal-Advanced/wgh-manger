import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse } from '~/types';

let apiInstance: AxiosInstance | null = null;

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
        if (import.meta.client) {
          const token = localStorage.getItem('wgh_access_token');
          if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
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
        alert(error?.message);
        // 401 Unauthorized - 인증 만료
        if (error.response?.status === 401) {
          // if (import.meta.client) {
          //   localStorage.removeItem('wgh_access_token');
          //   localStorage.removeItem('wgh_refresh_token');
          //   window.location.href = '/login';
          // }
        }
        return Promise.reject(error);
      },
    );
  }

  return {
    api: apiInstance,
  };
}
