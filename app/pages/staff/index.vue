<script setup lang="ts">
import type { UserRole, Staff } from '~/types'

const { isAdmin } = useAuth()
const { staffList, activeStaff, inactiveStaff, pendingStaff, loadStaff, activateStaff, deactivateStaff, totalPages, currentPage } = useStaff()
const { activeTeams, loadTeams } = useBranches()

// 검색 필터
const searchKeyword = ref('')
const searchTeamId = ref<number | null>(null)

// 권한 체크 및 초기 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await loadTeams()
  await handleSearch()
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

// 검색 실행
const handleSearch = async (page = 0) => {
  // 탭별 role 필터
  let roleFilter: UserRole | undefined
  if (activeTab.value === 'pending') {
    roleFilter = 'PENDING'
  } else if (activeTab.value === 'active' || activeTab.value === 'inactive') {
    // COACH와 ADMIN을 조회하고, 클라이언트에서 isActive로 필터링
    // API가 단일 role만 지원하므로, 두 번 호출하거나 전체 조회 필요
    // 일단 role 필터 없이 전체 조회
    roleFilter = undefined
  }

  await loadStaff({
    keyword: searchKeyword.value || undefined,
    teamId: searchTeamId.value || undefined,
    role: roleFilter,
    page,
  })
}

// 탭 변경 시 검색
watch(activeTab, () => {
  handleSearch()
})

// 페이지 변경
const handlePageChange = (page: number) => {
  handleSearch(page)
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
    await handleSearch(currentPage.value)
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
    <div class="space-y-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">코칭스텝 관리</h1>
        <p class="text-sm text-gray-500 mt-1">코칭스텝의 권한과 팀 배정을 관리합니다</p>
      </div>

      <!-- 검색 필터 -->
      <div class="card p-4">
        <div class="flex flex-col sm:flex-row gap-3">
          <div class="flex-1">
            <input
              v-model="searchKeyword"
              type="text"
              placeholder="이름으로 검색..."
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              @keyup.enter="handleSearch()"
            />
          </div>
          <div class="sm:w-48">
            <select
              v-model="searchTeamId"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option :value="null">전체 팀</option>
              <option v-for="team in activeTeams" :key="team.id" :value="team.id">
                {{ team.name }}
              </option>
            </select>
          </div>
          <button
            class="btn btn-primary whitespace-nowrap"
            @click="handleSearch()"
          >
            검색
          </button>
        </div>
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

      <!-- 페이지네이션 -->
      <div v-if="totalPages > 1" class="p-4 border-t border-gray-100">
        <div class="flex items-center justify-center gap-2">
          <button
            class="btn btn-outline text-sm"
            :disabled="currentPage === 0"
            @click="handlePageChange(currentPage - 1)"
          >
            이전
          </button>
          <span class="text-sm text-gray-600">
            {{ currentPage + 1 }} / {{ totalPages }}
          </span>
          <button
            class="btn btn-outline text-sm"
            :disabled="currentPage >= totalPages - 1"
            @click="handlePageChange(currentPage + 1)"
          >
            다음
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
