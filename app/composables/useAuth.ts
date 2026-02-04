import type { User, UserRole, KakaoAuthResponse, OnboardingData } from '~/types';

const user = ref<User | null>(null);
const isLoading = ref(false);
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
  const handleKakaoCallback = async (accessToken: string, refreshToken: string, onboardingRequired: boolean): Promise<void> => {
    try {
      isLoading.value = true;

      // // 백엔드 콜백 엔드포인트 호출
      // const { data } = await api.get<KakaoAuthResponse>('/auth/kakao/callback', {
      //   params: { code },
      // });

      // 토큰 저장
      setTokens(accessToken, refreshToken);

      // 사용자 정보 조회
      await fetchCurrentUser();

      // 온보딩 필요 여부 확인
      if (onboardingRequired || user.value?.profileCompleted === false) {
        await navigateTo('/onboarding');
      } else {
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
      clearTokens();
      throw error;
    }
  };

  // 온보딩 완료 (사용자 추가 정보 저장)
  const completeOnboarding = async (data: OnboardingData): Promise<void> => {
    try {
      isLoading.value = true;
      const response = await api.post<User>('/api/v1/user', data);
      user.value = response.data;
      await navigateTo('/dashboard');
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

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

  // 온보딩 필요 여부
  const needsOnboarding = computed(() => user.value?.profileCompleted === false);

  // 초기화 (페이지 로드 시 세션 복구)
  const initAuth = async (): Promise<void> => {
    const token = getAccessToken();

    if (token) {
      try {
        await fetchCurrentUser();
      } catch (error) {
        // 토큰이 만료되었거나 유효하지 않으면 제거
        clearTokens();
      }
    }
  };

  return {
    user: readonly(user),
    isLoading: readonly(isLoading),
    isAuthenticated,
    isAdmin,
    needsOnboarding,
    loginWithKakao,
    handleKakaoCallback,
    fetchCurrentUser,
    completeOnboarding,
    logout,
    hasRole,
    initAuth,
    getAccessToken,
    setTokens,
    clearTokens,
  };
}
