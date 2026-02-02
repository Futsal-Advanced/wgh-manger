import type { Class, ClassParticipant, ClassType, ClassStatus } from '~/types'
import { mockClasses, mockParticipants } from './mock-data'

const classes = ref<Class[]>([])
const participants = ref<ClassParticipant[]>([])
const selectedClass = ref<Class | null>(null)
const isLoading = ref(false)

export interface ClassFilter {
  branchId?: string | null
  teamId?: string | null
  type?: ClassType | null
  status?: ClassStatus | null
  dateFrom?: string | null
  dateTo?: string | null
}

export function useClasses() {
  // 수업 목록 로드
  const loadClasses = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 300))
    classes.value = [...mockClasses]
    isLoading.value = false
  }

  // 참가자 목록 로드
  const loadParticipants = async (classId: string) => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 200))
    participants.value = mockParticipants.filter(p => p.classId === classId)
    isLoading.value = false
  }

  // 수업 상세 조회
  const getClassById = (classId: string) => {
    return classes.value.find(c => c.id === classId)
  }

  // 수업 선택
  const selectClass = (cls: Class | null) => {
    selectedClass.value = cls
    if (cls) {
      loadParticipants(cls.id)
    }
  }

  // 필터링된 수업 목록
  const getFilteredClasses = (filter: ClassFilter) => {
    return classes.value.filter(cls => {
      if (filter.branchId && cls.branchId !== filter.branchId) return false
      if (filter.teamId && cls.teamId !== filter.teamId) return false
      if (filter.type && cls.type !== filter.type) return false
      if (filter.status && cls.status !== filter.status) return false
      if (filter.dateFrom) {
        const from = new Date(filter.dateFrom)
        const start = new Date(cls.startTime)
        if (start < from) return false
      }
      if (filter.dateTo) {
        const to = new Date(filter.dateTo)
        to.setHours(23, 59, 59, 999)
        const start = new Date(cls.startTime)
        if (start > to) return false
      }
      return true
    })
  }

  // 날짜별 수업 목록
  const getClassesByDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return classes.value.filter(cls => {
      const clsDate = new Date(cls.startTime).toISOString().split('T')[0]
      return clsDate === dateStr
    })
  }

  // 월별 수업 요약 (캘린더용)
  const getMonthSummary = (year: number, month: number) => {
    const summary: Record<string, { total: number; team: number; open: number; hasWaitlist: boolean }> = {}

    classes.value.forEach(cls => {
      const clsDate = new Date(cls.startTime)
      if (clsDate.getFullYear() === year && clsDate.getMonth() === month) {
        const dateKey = clsDate.toISOString().split('T')[0]
        if (!summary[dateKey]) {
          summary[dateKey] = { total: 0, team: 0, open: 0, hasWaitlist: false }
        }
        summary[dateKey].total++
        if (cls.type === 'team') summary[dateKey].team++
        else summary[dateKey].open++
        if (cls.waitlistCount > 0) summary[dateKey].hasWaitlist = true
      }
    })

    return summary
  }

  // 확정 참가자
  const confirmedParticipants = computed(() =>
    participants.value.filter(p => p.status === 'confirmed')
  )

  // 대기자
  const waitlistParticipants = computed(() =>
    participants.value.filter(p => p.status === 'waitlist')
  )

  return {
    classes: readonly(classes),
    participants: readonly(participants),
    selectedClass: readonly(selectedClass),
    isLoading: readonly(isLoading),
    confirmedParticipants,
    waitlistParticipants,
    loadClasses,
    loadParticipants,
    getClassById,
    selectClass,
    getFilteredClasses,
    getClassesByDate,
    getMonthSummary,
  }
}
