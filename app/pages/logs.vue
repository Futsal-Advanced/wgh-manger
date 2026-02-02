<script setup lang="ts">
import type { AuditLogType } from '~/types'

const { isAdmin } = useAuth()
const { logs, loadLogs, getFilteredLogs, getLogTypeLabel } = useAuditLogs()

// 권한 체크
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await loadLogs()
})

// 필터 상태
const filterType = ref<AuditLogType | null>(null)
const filterTargetType = ref<'class' | 'member' | 'staff' | 'team' | null>(null)
const filterDateFrom = ref<string>('')
const filterDateTo = ref<string>('')

// 필터링된 로그
const filteredLogs = computed(() => {
  return getFilteredLogs({
    type: filterType.value,
    targetType: filterTargetType.value,
    dateFrom: filterDateFrom.value || null,
    dateTo: filterDateTo.value || null,
  })
})

// 로그 타입 옵션
const logTypes: { value: AuditLogType; label: string }[] = [
  { value: 'class_cancelled', label: '수업 취소' },
  { value: 'capacity_changed', label: '정원 변경' },
  { value: 'team_assignment', label: '팀 배정' },
  { value: 'credit_changed', label: '수강권 변경' },
  { value: 'permission_changed', label: '권한 변경' },
]

// 대상 타입 옵션
const targetTypes: { value: 'class' | 'member' | 'staff' | 'team'; label: string }[] = [
  { value: 'class', label: '수업' },
  { value: 'member', label: '회원' },
  { value: 'staff', label: '스텝' },
  { value: 'team', label: '팀' },
]

// 필터 초기화
const resetFilters = () => {
  filterType.value = null
  filterTargetType.value = null
  filterDateFrom.value = ''
  filterDateTo.value = ''
}

// 날짜/시간 포맷
const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 로그 타입별 색상
const getLogTypeColor = (type: AuditLogType): string => {
  const colors: Record<AuditLogType, string> = {
    class_cancelled: 'bg-red-100 text-red-700',
    capacity_changed: 'bg-blue-100 text-blue-700',
    team_assignment: 'bg-green-100 text-green-700',
    credit_changed: 'bg-yellow-100 text-yellow-700',
    permission_changed: 'bg-purple-100 text-purple-700',
  }
  return colors[type] ?? 'bg-gray-100 text-gray-700'
}
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900">감사 로그</h1>
      <p class="text-sm text-gray-500">
        총 {{ filteredLogs.length }}건
      </p>
    </div>

    <!-- 필터 -->
    <div class="card p-4">
      <div class="flex flex-wrap gap-3">
        <select
          v-model="filterType"
          class="text-sm border border-gray-300 rounded-lg px-3 py-2"
        >
          <option :value="null">전체 작업</option>
          <option v-for="t in logTypes" :key="t.value" :value="t.value">
            {{ t.label }}
          </option>
        </select>

        <select
          v-model="filterTargetType"
          class="text-sm border border-gray-300 rounded-lg px-3 py-2"
        >
          <option :value="null">전체 대상</option>
          <option v-for="t in targetTypes" :key="t.value" :value="t.value">
            {{ t.label }}
          </option>
        </select>

        <div class="flex items-center gap-2">
          <input
            v-model="filterDateFrom"
            type="date"
            class="text-sm border border-gray-300 rounded-lg px-3 py-2"
          />
          <span class="text-gray-400">~</span>
          <input
            v-model="filterDateTo"
            type="date"
            class="text-sm border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>

        <button
          class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
          @click="resetFilters"
        >
          초기화
        </button>
      </div>
    </div>

    <!-- 로그 목록 -->
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">시간</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">작업</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">작업자</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">대상</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden lg:table-cell">변경 내용</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">설명</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="log in filteredLogs"
              :key="log.id"
              class="hover:bg-gray-50"
            >
              <td class="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                {{ formatDateTime(log.createdAt) }}
              </td>
              <td class="px-4 py-3">
                <span
                  class="badge"
                  :class="getLogTypeColor(log.type)"
                >
                  {{ getLogTypeLabel(log.type) }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-gray-900">
                {{ log.actorName }}
              </td>
              <td class="px-4 py-3 text-sm">
                <span class="text-gray-500">{{ log.targetType }}</span>
                <span class="text-gray-900 ml-1">{{ log.targetName }}</span>
              </td>
              <td class="px-4 py-3 text-sm text-gray-600 hidden lg:table-cell">
                <span v-if="log.oldValue || log.newValue">
                  <span class="text-red-600 line-through">{{ log.oldValue || '-' }}</span>
                  <span class="mx-1">→</span>
                  <span class="text-green-600">{{ log.newValue || '-' }}</span>
                </span>
                <span v-else>-</span>
              </td>
              <td class="px-4 py-3 text-sm text-gray-600 hidden md:table-cell max-w-xs truncate">
                {{ log.description }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="filteredLogs.length === 0" class="p-8 text-center text-gray-500">
        로그가 없습니다
      </div>
    </div>
  </div>
</template>
