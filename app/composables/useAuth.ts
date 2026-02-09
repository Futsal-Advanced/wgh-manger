import type { User, UserRole, KakaoAuthResponse, OnboardingData } from '~/types';
import { resetApiAuthState } from './useApi';

const user = ref<User | null>(null);
const isLoading = ref(false);
const isInitialized = ref(false);
const isAuthenticated = computed(() => !!user.value);

export function useAuth() {
  const config = useRuntimeConfig();
  const { api } = useApi();
  const baseURL = config.public.apiBaseUrl as string;

  // 토큰 유틸리티 함수들
  const getAccessToken = (): string | null => {
    if (import.meta.client) {
      return localStorage.getItem('wgh_access_token');
    }
    return null;
  };

  const setTokens = (accessToken: string, refreshToken: string): void => {
    if (import.meta.client) {
      localStorage.setItem('wgh_access_token', accessToken);
      localStorage.setItem('wgh_refresh_token', refreshToken);
      // API 인증 상태 초기화 (401 리다이렉트 플래그 리셋)
      resetApiAuthState();
    }
  };

  const clearTokens = (): void => {
    if (import.meta.client) {
      localStorage.removeItem('wgh_access_token');
      localStorage.removeItem('wgh_refresh_token');
    }
    user.value = null;
  };

  // 카카오 로그인 시작 (백엔드로 리다이렉트)
  const loginWithKakao = async () => {
    if (import.meta.client) {
      const redirectUrl = encodeURIComponent(window.location.origin + '/oauth/kakao/callback');
      const loginUrl = `${baseURL}/auth/kakao/login?redirectUrl=${redirectUrl}`;
      window.location.href = loginUrl;
    }
  };

  // 카카오 콜백 처리
  const handleKakaoCallback = async (accessToken: string, refreshToken: string): Promise<void> => {
    try {
      isLoading.value = true;

      // 토큰 저장
      setTokens(accessToken, refreshToken);

      // 사용자 정보 조회
      await fetchCurrentUser();

      // 역할 기반 리다이렉트
      if (user.value?.role === 'MEMBER') {
        // 일반 회원은 권한 없음 페이지로
        await navigateTo('/unauthorized');
      } else {
        // ADMIN, COACH는 대시보드로
        await navigateTo('/dashboard');
      }
    } catch (error) {
      console.error('Kakao callback error:', error);
      clearTokens();
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  // 현재 사용자 정보 조회
  const fetchCurrentUser = async (): Promise<void> => {
    try {
      const { data } = await api.get<User>('/api/v1/me');
      user.value = data;
    } catch (error) {
      console.error('Failed to fetch current user:', error);
      // 401은 인터셉터가 처리 (토큰 제거 + 로그인 리다이렉트)
      // 다른 오류는 토큰 유지하여 인증 상태 보존
      throw error;
    }
  };

  // 코칭스텝 여부 체크 (PENDING 제외)
  const isStaff = computed(() => {
    return user.value?.role === 'ADMIN' || user.value?.role === 'COACH';
  });

  // 로그아웃
  const logout = async () => {
    isLoading.value = true;
    clearTokens();
    isLoading.value = false;
    return navigateTo('/login');
  };

  // 권한 체크
  const hasRole = (role: UserRole): boolean => {
    return user.value?.role === role;
  };

  // Admin 권한 체크
  const isAdmin = computed(() => user.value?.role === 'ADMIN');

  // 초기화 (페이지 로드 시 세션 복구)
  const initAuth = async (): Promise<void> => {
    if (isInitialized.value) return; // 이미 초기화되었으면 스킵

    const token = getAccessToken();

    if (token) {
      try {
        await fetchCurrentUser();
      } catch (error) {
        // 401은 인터셉터가 처리 (토큰 제거 + 로그인 리다이렉트)
        // 다른 오류(네트워크, 서버 장애)는 토큰 유지
        // 사용자가 새로고침하거나 재시도하면 복구 가능
      }
    }

    isInitialized.value = true;
  };

  return {
    user: readonly(user),
    isLoading: readonly(isLoading),
    isInitialized: readonly(isInitialized),
    isAuthenticated,
    isAdmin,
    isStaff,
    loginWithKakao,
    handleKakaoCallback,
    fetchCurrentUser,
    logout,
    hasRole,
    initAuth,
    getAccessToken,
    setTokens,
    clearTokens,
  };
}
