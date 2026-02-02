import type { Branch, Team } from '~/types'
import { mockBranches, mockTeams } from './mock-data'

const branches = ref<Branch[]>([])
const teams = ref<Team[]>([])
const selectedBranchId = ref<string | null>(null)
const isLoading = ref(false)

export function useBranches() {
  // 지점 목록 로드
  const loadBranches = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 300))
    branches.value = [...mockBranches]
    isLoading.value = false
  }

  // 팀 목록 로드
  const loadTeams = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 200))
    teams.value = [...mockTeams]
    isLoading.value = false
  }

  // 특정 지점의 팀 목록
  const getTeamsByBranch = (branchId: string) => {
    return teams.value.filter(t => t.branchId === branchId)
  }

  // 지점 이름 가져오기
  const getBranchName = (branchId: string) => {
    return branches.value.find(b => b.id === branchId)?.name ?? '-'
  }

  // 팀 이름 가져오기
  const getTeamName = (teamId: string) => {
    return teams.value.find(t => t.id === teamId)?.name ?? '-'
  }

  // 선택된 지점 변경
  const selectBranch = (branchId: string | null) => {
    selectedBranchId.value = branchId
  }

  // 활성 지점만 필터
  const activeBranches = computed(() => branches.value.filter(b => b.isActive))

  // 활성 팀만 필터
  const activeTeams = computed(() => teams.value.filter(t => t.isActive))

  // 선택된 지점의 팀들
  const selectedBranchTeams = computed(() => {
    if (!selectedBranchId.value) return activeTeams.value
    return activeTeams.value.filter(t => t.branchId === selectedBranchId.value)
  })

  return {
    branches: readonly(branches),
    teams: readonly(teams),
    selectedBranchId: readonly(selectedBranchId),
    isLoading: readonly(isLoading),
    activeBranches,
    activeTeams,
    selectedBranchTeams,
    loadBranches,
    loadTeams,
    getTeamsByBranch,
    getBranchName,
    getTeamName,
    selectBranch,
  }
}
