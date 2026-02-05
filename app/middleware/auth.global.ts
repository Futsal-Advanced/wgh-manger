export default defineNuxtRouteMiddleware(async (to) => {
  // 클라이언트 사이드에서만 체크
  if (import.meta.server) return;

  const { isAuthenticated, isStaff, user, isInitialized, initAuth } = useAuth();

  // 초기화가 아직 안 되었으면 초기화 (플러그인 실행 전 미들웨어가 실행되는 경우 대비)
  if (!isInitialized.value) {
    await initAuth();
  }

  // Public 경로 (인증 불필요)
  const publicPaths = ['/login', '/oauth/kakao/callback'];
  const isPublicPath = publicPaths.some((path) => to.path.startsWith(path));

  // 권한 없음 페이지
  const unauthorizedPaths = ['/unauthorized', '/onboarding'];
  const isUnauthorizedPath = unauthorizedPaths.some((path) => to.path.startsWith(path));

  // 로그인 페이지
  if (to.path === '/login') {
    if (isAuthenticated.value) {
      if (isStaff.value) {
        return navigateTo('/dashboard');
      } else {
        return navigateTo('/unauthorized');
      }
    }
    return;
  }

  // OAuth 콜백 페이지는 패스
  if (isPublicPath) {
    return;
  }

  // 인증 안된 경우 로그인으로
  if (!isAuthenticated.value) {
    return navigateTo('/login');
  }

  // 인덱스 페이지는 리다이렉트 처리
  if (to.path === '/') {
    if (isStaff.value) {
      return navigateTo('/dashboard');
    } else {
      return navigateTo('/unauthorized');
    }
  }

  // 일반 회원(MEMBER)은 unauthorized 페이지만 접근 가능
  if (!isStaff.value && !isUnauthorizedPath) {
    return navigateTo('/unauthorized');
  }

  // 코칭스텝이 unauthorized 페이지 접근 시 대시보드로
  if (isStaff.value && isUnauthorizedPath) {
    return navigateTo('/dashboard');
  }
});
