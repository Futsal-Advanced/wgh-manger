export default defineNuxtRouteMiddleware((to) => {
  // 클라이언트 사이드에서만 체크
  if (import.meta.server) return

  const { isAuthenticated } = useAuth()

  // 로그인 페이지는 패스
  if (to.path === '/login') {
    if (isAuthenticated.value) {
      return navigateTo('/dashboard')
    }
    return
  }

  // 인덱스 페이지는 리다이렉트 처리
  if (to.path === '/') {
    return
  }

  // 인증 안된 경우 로그인으로
  if (!isAuthenticated.value) {
    return navigateTo('/login')
  }
})
