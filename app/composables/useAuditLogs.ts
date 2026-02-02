import type { AuditLog, AuditLogType } from '~/types'
import { mockAuditLogs } from './mock-data'

const logs = ref<AuditLog[]>([])
const isLoading = ref(false)

export interface AuditLogFilter {
  type?: AuditLogType | null
  actorId?: string | null
  targetType?: 'class' | 'member' | 'staff' | 'team' | null
  dateFrom?: string | null
  dateTo?: string | null
}

export function useAuditLogs() {
  // 로그 목록 로드
  const loadLogs = async () => {
    isLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 300))
    logs.value = [...mockAuditLogs].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    isLoading.value = false
  }

  // 필터링된 로그 목록
  const getFilteredLogs = (filter: AuditLogFilter) => {
    return logs.value.filter(log => {
      if (filter.type && log.type !== filter.type) return false
      if (filter.actorId && log.actorId !== filter.actorId) return false
      if (filter.targetType && log.targetType !== filter.targetType) return false
      if (filter.dateFrom) {
        const from = new Date(filter.dateFrom)
        const created = new Date(log.createdAt)
        if (created < from) return false
      }
      if (filter.dateTo) {
        const to = new Date(filter.dateTo)
        to.setHours(23, 59, 59, 999)
        const created = new Date(log.createdAt)
        if (created > to) return false
      }
      return true
    })
  }

  // 로그 타입 라벨
  const getLogTypeLabel = (type: AuditLogType): string => {
    const labels: Record<AuditLogType, string> = {
      class_cancelled: '수업 취소',
      capacity_changed: '정원 변경',
      team_assignment: '팀 배정',
      credit_changed: '수강권 변경',
      permission_changed: '권한 변경',
    }
    return labels[type] ?? type
  }

  return {
    logs: readonly(logs),
    isLoading: readonly(isLoading),
    loadLogs,
    getFilteredLogs,
    getLogTypeLabel,
  }
}
