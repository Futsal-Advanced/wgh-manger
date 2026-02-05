import type { User, Position } from '~/types'

interface MemberSearchParams {
  userId?: number
  teamId?: number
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

const members = ref<User[]>([])
const isLoading = ref(false)
const totalPages = ref(0)
const totalElements = ref(0)
const currentPage = ref(0)

export function useMembers() {
  const { api } = useApi()

  // 회원 목록 로드 (role=MEMBER 필터링)
  const loadMembers = async (params?: MemberSearchParams) => {
    try {
      isLoading.value = true
      const { data } = await api.get<PageableResponse<User>>('/api/v1/users', {
        params: {
          ...params,
          role: 'MEMBER', // MEMBER만 조회
          page: params?.page ?? 0,
          size: params?.size ?? 100,
          sort: params?.sort ?? 'name,asc',
        }
      })
      members.value = data.content
      totalPages.value = data.totalPages
      totalElements.value = data.totalElements
      currentPage.value = data.number
    } catch (error) {
      console.error('Failed to load members:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 회원 상세 조회
  const getMemberById = async (userId: number): Promise<User> => {
    try {
      const { data } = await api.get<User>(`/api/v1/users/${userId}`)
      return data
    } catch (error) {
      console.error('Failed to get member:', error)
      throw error
    }
  }

  // 로컬 캐시에서 회원 찾기
  const findMemberById = (userId: number) => {
    return members.value.find(m => m.id === userId)
  }

  // 회원 정보 수정 (관리자용)
  const updateMember = async (userId: number, updateData: Partial<User>): Promise<User> => {
    try {
      const { data } = await api.patch<User>(`/api/v1/users/${userId}`, updateData)
      // 로컬 목록 업데이트
      const index = members.value.findIndex(m => m.id === userId)
      if (index !== -1) {
        members.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update member:', error)
      throw error
    }
  }

  // 팀별 회원 수
  const getMemberCountByTeam = (teamId: number) => {
    return members.value.filter(m => m.teamId === teamId).length
  }

  // 프로필 미완성 회원
  const incompleteProfileMembers = computed(() =>
    members.value.filter(m => !m.profileCompleted)
  )

  // 팀 미배정 회원
  const noTeamMembers = computed(() =>
    members.value.filter(m => !m.teamId)
  )

  return {
    members: readonly(members),
    isLoading: readonly(isLoading),
    totalPages: readonly(totalPages),
    totalElements: readonly(totalElements),
    currentPage: readonly(currentPage),
    incompleteProfileMembers,
    noTeamMembers,
    loadMembers,
    getMemberById,
    findMemberById,
    updateMember,
    getMemberCountByTeam,
  }
}
