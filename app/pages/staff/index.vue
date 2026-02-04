<script setup lang="ts">
import type { UserRole, Staff } from '~/types'

const { isAdmin } = useAuth()
const { staffList, activeStaff, inactiveStaff, pendingStaff, loadStaff, activateStaff, deactivateStaff } = useStaff()
const { activeTeams, loadTeams } = useBranches()

// 권한 체크
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await Promise.all([loadStaff(), loadTeams()])
})

// 탭 상태
const activeTab = ref<'active' | 'inactive' | 'pending'>('pending')

const displayedStaff = computed(() => {
  if (activeTab.value === 'active') return activeStaff.value
  if (activeTab.value === 'inactive') return inactiveStaff.value
  return pendingStaff.value
})

// 날짜 포맷
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// Role 표시 텍스트
const getRoleText = (role: UserRole) => {
  const roleMap: Record<UserRole, string> = {
    ADMIN: '관리자',
    COACH: '코치',
    MEMBER: '회원',
    PENDING: '승인 대기',
  }
  return roleMap[role] || role
}

// Role 배지 클래스
const getRoleBadgeClass = (role: UserRole) => {
  const classMap: Record<UserRole, string> = {
    ADMIN: 'badge-red',
    COACH: 'badge-blue',
    MEMBER: 'badge-gray',
    PENDING: 'badge-yellow',
  }
  return classMap[role] || 'badge-gray'
}

// 팀 이름 가져오기
const getTeamNames = (teams: Staff['teams']) => {
  if (!teams || teams.length === 0) return '팀 미배정'
  return teams.map(t => t.name).join(', ')
}

// 활성화/비활성화 처리
const isProcessing = ref(false)
const handleToggleStatus = async (staff: Staff) => {
  if (isProcessing.value) return

  const action = staff.isActive ? '비활성화' : '활성화'
  if (!confirm(`${staff.name}님을 ${action}하시겠습니까?`)) return

  try {
    isProcessing.value = true
    if (staff.isActive) {
      await deactivateStaff(staff.id)
    } else {
      await activateStaff(staff.id)
    }
    await loadStaff()
  } catch (error) {
    alert(`${action} 처리 중 오류가 발생했습니다.`)
  } finally {
    isProcessing.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">코칭스텝 관리</h1>
        <p class="text-sm text-gray-500 mt-1">코칭스텝의 권한과 팀 배정을 관리합니다</p>
      </div>
    </div>

    <!-- 탭 -->
    <div class="card">
      <div class="flex border-b border-gray-200 overflow-x-auto">
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
          :class="activeTab === 'pending'
            ? 'border-yellow-600 text-yellow-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'pending'"
        >
          승인 대기 ({{ pendingStaff.length }})
        </button>
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
          :class="activeTab === 'active'
            ? 'border-primary-600 text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'active'"
        >
          활성 ({{ activeStaff.length }})
        </button>
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
          :class="activeTab === 'inactive'
            ? 'border-primary-600 text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'inactive'"
        >
          비활성 ({{ inactiveStaff.length }})
        </button>
      </div>

      <!-- 스텝 목록 -->
      <div class="divide-y divide-gray-100">
        <div
          v-for="s in displayedStaff"
          :key="s.id"
          class="p-4 hover:bg-gray-50 transition-colors"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span class="text-primary-700 font-bold text-lg">
                  {{ s.name.charAt(0) }}
                </span>
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <p class="font-medium text-gray-900">{{ s.name }}</p>
                  <span class="badge" :class="getRoleBadgeClass(s.role)">
                    {{ getRoleText(s.role) }}
                  </span>
                  <span
                    class="badge"
                    :class="s.isActive ? 'badge-green' : 'badge-gray'"
                  >
                    {{ s.isActive ? '활성' : '비활성' }}
                  </span>
                </div>
                <p class="text-sm text-gray-500 mt-1">
                  팀: {{ getTeamNames(s.teams) }}
                </p>
              </div>
            </div>

            <div class="text-right text-sm text-gray-500 flex-shrink-0">
              <p>가입: {{ formatDate(s.createdAt) }}</p>
            </div>
          </div>

          <div class="flex gap-2 mt-3 pt-3 border-t border-gray-100">
            <NuxtLink
              :to="`/staff/${s.id}`"
              class="btn btn-outline text-sm"
            >
              상세 및 권한 수정
            </NuxtLink>
            <button
              class="btn text-sm"
              :class="s.isActive ? 'btn-outline text-red-600 border-red-300 hover:bg-red-50' : 'btn-primary'"
              :disabled="isProcessing"
              @click="handleToggleStatus(s)"
            >
              {{ s.isActive ? '비활성화' : '활성화' }}
            </button>
          </div>
        </div>

        <div v-if="displayedStaff.length === 0" class="p-8 text-center text-gray-500">
          <p v-if="activeTab === 'pending'">승인 대기 중인 스텝이 없습니다</p>
          <p v-else-if="activeTab === 'active'">활성 스텝이 없습니다</p>
          <p v-else>비활성 스텝이 없습니다</p>
        </div>
      </div>
    </div>
  </div>
</template>
