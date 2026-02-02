import type { Staff } from '~/types'
import { mockStaff } from './mock-data'

const staff = ref<Staff[]>([])
const isLoading = ref(false)

export function useStaff() {
  // 스텝 목록 로드
  const loadStaff = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 300))
    staff.value = [...mockStaff]
    isLoading.value = false
  }

  // 스텝 상세 조회
  const getStaffById = (staffId: string) => {
    return staff.value.find(s => s.id === staffId)
  }

  // 지점별 스텝 목록
  const getStaffByBranch = (branchId: string) => {
    return staff.value.filter(s => s.branchPermissions.includes(branchId))
  }

  // 활성 스텝만
  const activeStaff = computed(() => staff.value.filter(s => s.isActive))

  // 비활성 스텝만
  const inactiveStaff = computed(() => staff.value.filter(s => !s.isActive))

  return {
    staff: readonly(staff),
    isLoading: readonly(isLoading),
    activeStaff,
    inactiveStaff,
    loadStaff,
    getStaffById,
    getStaffByBranch,
  }
}
