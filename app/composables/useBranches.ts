import type { Branch, Team, PaginatedResponse } from '~/types'

const branches = ref<Branch[]>([])
const teams = ref<Team[]>([])
const selectedBranchId = ref<number | null>(null)
const isLoading = ref(false)

// Branch 페이지네이션
const branchPageInfo = ref({ page: 0, size: 20, hasNext: false })
// Team 페이지네이션
const teamPageInfo = ref({ page: 0, size: 20, hasNext: false })

export function useBranches() {
  const { api } = useApi()

  // ============ Branch API ============

  // 지점 목록 로드
  const loadBranches = async (page = 0, size = 20) => {
    try {
      isLoading.value = true
      const { data } = await api.get<PaginatedResponse<Branch>>('/api/v1/branches', {
        params: { page, size }
      })
      branches.value = data.items
      branchPageInfo.value = data.pageInfo
    } catch (error) {
      console.error('Failed to load branches:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 지점 상세 조회
  const getBranchById = async (branchId: number): Promise<Branch> => {
    try {
      const { data } = await api.get<Branch>(`/api/v1/branches/${branchId}`)
      return data
    } catch (error) {
      console.error('Failed to get branch:', error)
      throw error
    }
  }

  // 지점 생성
  const createBranch = async (branchData: { name: string; address: string }): Promise<Branch> => {
    try {
      const { data } = await api.post<Branch>('/api/v1/branches', branchData)
      branches.value.unshift(data)
      return data
    } catch (error) {
      console.error('Failed to create branch:', error)
      throw error
    }
  }

  // 지점 수정
  const updateBranch = async (branchId: number, branchData: Partial<{ name: string; address: string }>): Promise<Branch> => {
    try {
      const { data } = await api.patch<Branch>(`/api/v1/branches/${branchId}`, branchData)
      const index = branches.value.findIndex(b => b.id === branchId)
      if (index !== -1) {
        branches.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update branch:', error)
      throw error
    }
  }

  // 지점 삭제
  const deleteBranch = async (branchId: number): Promise<void> => {
    try {
      await api.delete(`/api/v1/branches/${branchId}`)
      branches.value = branches.value.filter(b => b.id !== branchId)
    } catch (error) {
      console.error('Failed to delete branch:', error)
      throw error
    }
  }

  // ============ Team API ============

  // 팀 목록 로드
  const loadTeams = async (page = 0, size = 100) => {
    try {
      isLoading.value = true
      const { data } = await api.get<PaginatedResponse<Team>>('/api/manager/teams', {
        params: { page, size }
      })
      teams.value = data.items
      teamPageInfo.value = data.pageInfo
    } catch (error) {
      console.error('Failed to load teams:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 팀 생성
  const createTeam = async (teamData: { name: string; branchId: number }): Promise<Team> => {
    try {
      const { data } = await api.post<Team>('/api/manager/teams', teamData)
      teams.value.unshift(data)
      return data
    } catch (error) {
      console.error('Failed to create team:', error)
      throw error
    }
  }

  // 팀 수정
  const updateTeam = async (teamId: number, teamData: Partial<{ name: string; branchId: number }>): Promise<Team> => {
    try {
      const { data } = await api.patch<Team>(`/api/manager/teams/${teamId}`, teamData)
      const index = teams.value.findIndex(t => t.id === teamId)
      if (index !== -1) {
        teams.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update team:', error)
      throw error
    }
  }

  // 팀 삭제
  const deleteTeam = async (teamId: number): Promise<void> => {
    try {
      await api.delete(`/api/manager/teams/${teamId}`)
      teams.value = teams.value.filter(t => t.id !== teamId)
    } catch (error) {
      console.error('Failed to delete team:', error)
      throw error
    }
  }

  // 팀별 코치 조회
  const getTeamCoaches = async (teamId: number) => {
    try {
      const { data } = await api.get(`/api/manager/teams/${teamId}/coaches`)
      return data.items
    } catch (error) {
      console.error('Failed to get team coaches:', error)
      throw error
    }
  }

  // ============ Utilities ============

  // 특정 지점의 팀 목록
  const getTeamsByBranch = (branchId: number) => {
    return teams.value.filter(t => t.branchId === branchId)
  }

  // 지점 이름 가져오기
  const getBranchName = (branchId: number) => {
    return branches.value.find(b => b.id === branchId)?.name ?? '-'
  }

  // 팀 이름 가져오기
  const getTeamName = (teamId: number) => {
    return teams.value.find(t => t.id === teamId)?.name ?? '-'
  }

  // 선택된 지점 변경
  const selectBranch = (branchId: number | null) => {
    selectedBranchId.value = branchId
  }

  // 활성 지점 (전체)
  const activeBranches = computed(() => branches.value)

  // 활성 팀 (전체)
  const activeTeams = computed(() => teams.value)

  // 선택된 지점의 팀들
  const selectedBranchTeams = computed(() => {
    if (!selectedBranchId.value) return teams.value
    return teams.value.filter(t => t.branchId === selectedBranchId.value)
  })

  return {
    branches: readonly(branches),
    teams: readonly(teams),
    selectedBranchId: readonly(selectedBranchId),
    isLoading: readonly(isLoading),
    branchPageInfo: readonly(branchPageInfo),
    teamPageInfo: readonly(teamPageInfo),
    activeBranches,
    activeTeams,
    selectedBranchTeams,
    loadBranches,
    getBranchById,
    createBranch,
    updateBranch,
    deleteBranch,
    loadTeams,
    createTeam,
    updateTeam,
    deleteTeam,
    getTeamCoaches,
    getTeamsByBranch,
    getBranchName,
    getTeamName,
    selectBranch,
  }
}
