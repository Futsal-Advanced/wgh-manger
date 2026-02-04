import type { Staff, StaffStatus, StaffUpdateData } from '~/types'

const staffList = ref<Staff[]>([])
const isLoading = ref(false)

export function useStaff() {
  const { api } = useApi()

  // 스텝 목록 로드
  const loadStaff = async (status?: StaffStatus) => {
    try {
      isLoading.value = true
      const params = status && status !== 'all' ? { status } : {}
      const { data } = await api.get<Staff[]>('/api/v1/staff', { params })
      staffList.value = data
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
      const { data } = await api.get<Staff>(`/api/v1/staff/${staffId}`)
      return data
    } catch (error) {
      console.error('Failed to get staff:', error)
      throw error
    }
  }

  // 스텝 정보 업데이트 (role, teams)
  const updateStaff = async (staffId: number, updateData: StaffUpdateData): Promise<Staff> => {
    try {
      const { data } = await api.patch<Staff>(`/api/v1/staff/${staffId}`, updateData)
      // 로컬 목록 업데이트
      const index = staffList.value.findIndex(s => s.id === staffId)
      if (index !== -1) {
        staffList.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update staff:', error)
      throw error
    }
  }

  // 스텝 활성화
  const activateStaff = async (staffId: number): Promise<Staff> => {
    return updateStaff(staffId, { isActive: true })
  }

  // 스텝 비활성화
  const deactivateStaff = async (staffId: number): Promise<Staff> => {
    return updateStaff(staffId, { isActive: false })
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
    activeStaff,
    inactiveStaff,
    pendingStaff,
    loadStaff,
    getStaffById,
    updateStaff,
    activateStaff,
    deactivateStaff,
  }
}
