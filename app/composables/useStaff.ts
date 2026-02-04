import type { Staff, StaffStatus, StaffUpdateData, UserRole } from '~/types'

interface StaffSearchParams {
  userId?: number
  teamId?: number
  role?: UserRole
  keyword?: string
  page?: number
  size?: number
  sort?: string
}

interface PageableResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

const staffList = ref<Staff[]>([])
const isLoading = ref(false)
const totalPages = ref(0)
const totalElements = ref(0)
const currentPage = ref(0)

export function useStaff() {
  const { api } = useApi()

  // 스텝 목록 로드
  const loadStaff = async (params?: StaffSearchParams) => {
    try {
      isLoading.value = true
      const { data } = await api.get<PageableResponse<Staff>>('/api/v1/users', {
        params: {
          ...params,
          page: params?.page ?? 0,
          size: params?.size ?? 20,
          sort: params?.sort ?? 'name,asc',
        }
      })
      staffList.value = data.content
      totalPages.value = data.totalPages
      totalElements.value = data.totalElements
      currentPage.value = data.number
    } catch (error) {
      console.error('Failed to load staff:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 스텝 상세 조회
  const getStaffById = async (staffId: number): Promise<Staff> => {
    try {
      const { data } = await api.get<Staff>(`/api/v1/users/${staffId}`)
      return data
    } catch (error) {
      console.error('Failed to get staff:', error)
      throw error
    }
  }

  // 스텝 역할 변경
  const updateStaffRole = async (userId: number, userRole: UserRole): Promise<Staff> => {
    try {
      const { data } = await api.patch<Staff>('/api/manager/role', {
        userId,
        userRole,
      })
      // 로컬 목록 업데이트
      const index = staffList.value.findIndex(s => s.id === userId)
      if (index !== -1) {
        staffList.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update staff role:', error)
      throw error
    }
  }

  // 스텝 팀 배정
  const updateStaffTeams = async (staffId: number, teamIds: number[]): Promise<Staff> => {
    try {
      // TODO: 팀 배정 API 엔드포인트 확인 필요
      const { data } = await api.patch<Staff>(`/api/v1/users/${staffId}/teams`, { teamIds })
      // 로컬 목록 업데이트
      const index = staffList.value.findIndex(s => s.id === staffId)
      if (index !== -1) {
        staffList.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update staff teams:', error)
      throw error
    }
  }

  // 스텝 활성화 (API 엔드포인트 확인 필요)
  const activateStaff = async (staffId: number): Promise<Staff> => {
    try {
      // TODO: 활성화 API 엔드포인트 확인 필요
      const { data } = await api.patch<Staff>(`/api/v1/users/${staffId}/activate`)
      const index = staffList.value.findIndex(s => s.id === staffId)
      if (index !== -1) {
        staffList.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to activate staff:', error)
      throw error
    }
  }

  // 스텝 비활성화 (API 엔드포인트 확인 필요)
  const deactivateStaff = async (staffId: number): Promise<Staff> => {
    try {
      // TODO: 비활성화 API 엔드포인트 확인 필요
      const { data } = await api.patch<Staff>(`/api/v1/users/${staffId}/deactivate`)
      const index = staffList.value.findIndex(s => s.id === staffId)
      if (index !== -1) {
        staffList.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to deactivate staff:', error)
      throw error
    }
  }

  // 활성 스텝만
  const activeStaff = computed(() => staffList.value.filter(s => s.isActive))

  // 비활성 스텝만
  const inactiveStaff = computed(() => staffList.value.filter(s => !s.isActive))

  // PENDING 스텝만
  const pendingStaff = computed(() => staffList.value.filter(s => s.role === 'PENDING'))

  return {
    staffList: readonly(staffList),
    isLoading: readonly(isLoading),
    totalPages: readonly(totalPages),
    totalElements: readonly(totalElements),
    currentPage: readonly(currentPage),
    activeStaff,
    inactiveStaff,
    pendingStaff,
    loadStaff,
    getStaffById,
    updateStaffRole,
    updateStaffTeams,
    activateStaff,
    deactivateStaff,
  }
}
