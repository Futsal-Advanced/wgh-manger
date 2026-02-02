import type { Member, MemberStatus, Position, CreditHistory } from '~/types'
import { mockMembers, mockCreditHistory } from './mock-data'

const members = ref<Member[]>([])
const creditHistory = ref<CreditHistory[]>([])
const isLoading = ref(false)

export interface MemberFilter {
  search?: string | null
  branchId?: string | null
  teamId?: string | null
  position?: Position | null
  role?: 'member' | 'trial' | null
  status?: MemberStatus | null
  noTeam?: boolean
}

export function useMembers() {
  // 회원 목록 로드
  const loadMembers = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 300))
    members.value = [...mockMembers]
    isLoading.value = false
  }

  // 회원 상세 조회
  const getMemberById = (memberId: string) => {
    return members.value.find(m => m.id === memberId)
  }

  // 회원 수강권 이력 조회
  const loadCreditHistory = async (memberId: string) => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 200))
    creditHistory.value = mockCreditHistory.filter(h => h.memberId === memberId)
    isLoading.value = false
  }

  // 필터링된 회원 목록
  const getFilteredMembers = (filter: MemberFilter) => {
    return members.value.filter(member => {
      // 검색어 (이름, 등번호)
      if (filter.search) {
        const searchLower = filter.search.toLowerCase()
        const nameMatch = member.name.toLowerCase().includes(searchLower)
        const numberMatch = member.uniformNumber?.toString().includes(filter.search)
        if (!nameMatch && !numberMatch) return false
      }

      if (filter.branchId && member.branchId !== filter.branchId) return false
      if (filter.teamId && member.teamId !== filter.teamId) return false
      if (filter.position && member.position !== filter.position) return false
      if (filter.role && member.role !== filter.role) return false
      if (filter.status && member.status !== filter.status) return false
      if (filter.noTeam && member.teamId) return false

      return true
    })
  }

  // 팀별 회원 수
  const getMemberCountByTeam = (teamId: string) => {
    return members.value.filter(m => m.teamId === teamId).length
  }

  // 지점별 회원 수
  const getMemberCountByBranch = (branchId: string) => {
    return members.value.filter(m => m.branchId === branchId).length
  }

  // 수강권 부족 회원
  const lowCreditMembers = computed(() =>
    members.value.filter(m => m.remainingCredits <= 2 && m.remainingCredits > 0)
  )

  // 수강권 없는 회원
  const noCreditMembers = computed(() =>
    members.value.filter(m => m.remainingCredits === 0)
  )

  return {
    members: readonly(members),
    creditHistory: readonly(creditHistory),
    isLoading: readonly(isLoading),
    lowCreditMembers,
    noCreditMembers,
    loadMembers,
    getMemberById,
    loadCreditHistory,
    getFilteredMembers,
    getMemberCountByTeam,
    getMemberCountByBranch,
  }
}
