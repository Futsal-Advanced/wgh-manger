export default defineNuxtRouteMiddleware((to) => {
  // 클라이언트 사이드에서만 체크
  if (import.meta.server) return

  const { isAuthenticated, needsOnboarding } = useAuth()

  // Public 경로 (인증 불필요)
  const publicPaths = ['/login', '/oauth/kakao/callback']
  const isPublicPath = publicPaths.some(path => to.path.startsWith(path))

  // 로그인 페이지는 패스
  if (to.path === '/login') {
    if (isAuthenticated.value) {
      // 이미 로그인된 경우
      if (needsOnboarding.value) {
        return navigateTo('/onboarding')
      }
      return navigateTo('/dashboard')
    }
    return
  }

  // OAuth 콜백 페이지는 패스
  if (isPublicPath) {
    return
  }

  // 인덱스 페이지는 리다이렉트 처리
  if (to.path === '/') {
    if (isAuthenticated.value) {
      if (needsOnboarding.value) {
        return navigateTo('/onboarding')
      }
      return navigateTo('/dashboard')
    }
    return navigateTo('/login')
  }

  // 인증 안된 경우 로그인으로
  if (!isAuthenticated.value) {
    return navigateTo('/login')
  }

  // 온보딩 필요한 경우 온보딩 페이지로
  const isOnboardingPage = to.path === '/onboarding'
  if (needsOnboarding.value && !isOnboardingPage) {
    return navigateTo('/onboarding')
  }

  // 온보딩 완료된 사용자가 온보딩 페이지 접근 시 대시보드로
  if (!needsOnboarding.value && isOnboardingPage) {
    return navigateTo('/dashboard')
  }
})
