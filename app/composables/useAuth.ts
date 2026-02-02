import type { User, UserRole } from '~/types'
import { mockCurrentUser } from './mock-data'

const user = ref<User | null>(null)
const isLoading = ref(false)
const isAuthenticated = computed(() => !!user.value)

export function useAuth() {
  // 로그인 (목업: 카카오 로그인 시뮬레이션)
  const login = async () => {
    isLoading.value = true
    // 실제로는 카카오 OAuth 처리
    await new Promise(resolve => setTimeout(resolve, 1000))
    user.value = mockCurrentUser
    isLoading.value = false
    return navigateTo('/dashboard')
  }

  // 로그아웃
  const logout = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 500))
    user.value = null
    isLoading.value = false
    return navigateTo('/login')
  }

  // 권한 체크
  const hasRole = (role: UserRole) => {
    return user.value?.role === role
  }

  // Admin 권한 체크
  const isAdmin = computed(() => user.value?.role === 'admin')

  // 지점 권한 체크
  const hasBranchPermission = (branchId: string) => {
    if (!user.value) return false
    if (user.value.role === 'admin') return true
    return user.value.branchPermissions.includes(branchId)
  }

  // 초기화 (페이지 로드 시 세션 복구)
  const initAuth = async () => {
    // 실제로는 쿠키/토큰으로 세션 복구
    // 목업에서는 로컬스토리지 체크
    if (import.meta.client) {
      const savedUser = localStorage.getItem('wgh_user')
      if (savedUser) {
        user.value = JSON.parse(savedUser)
      }
    }
  }

  // 사용자 저장 (로그인 시)
  watch(user, (newUser) => {
    if (import.meta.client) {
      if (newUser) {
        localStorage.setItem('wgh_user', JSON.stringify(newUser))
      } else {
        localStorage.removeItem('wgh_user')
      }
    }
  })

  return {
    user: readonly(user),
    isLoading: readonly(isLoading),
    isAuthenticated,
    isAdmin,
    login,
    logout,
    hasRole,
    hasBranchPermission,
    initAuth,
  }
}
