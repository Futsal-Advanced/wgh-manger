<script setup lang="ts">
import type { Position } from '~/types'

const { isAdmin } = useAuth()
const { teams, loadTeams, getTeamName } = useBranches()
const { members, loadMembers, pageInfo, isLoading } = useMembers()

// 필터 상태
const searchQuery = ref('')
const filterTeamId = ref<number | null>(null)
const filterPosition = ref<Position | null>(null)
const filterNoTeam = ref(false)

// 페이지네이션
const currentPage = ref(0)
const pageSize = ref(20)

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await loadTeams()
  await loadMembersWithFilters()
})

// 필터 적용하여 회원 로드
const loadMembersWithFilters = async () => {
  await loadMembers({
    keyword: searchQuery.value || undefined,
    teamId: filterTeamId.value || undefined,
    page: currentPage.value,
    size: pageSize.value,
  })
}

// 필터 변경 시 재로드
watch([searchQuery, filterTeamId], () => {
  currentPage.value = 0
  loadMembersWithFilters()
})

// 필터링된 회원 목록 (클라이언트 사이드 필터링)
const filteredMembers = computed(() => {
  let result = [...members.value]

  // 포지션 필터
  if (filterPosition.value) {
    result = result.filter(m => m.position === filterPosition.value)
  }

  // 팀 미배정 필터
  if (filterNoTeam.value) {
    result = result.filter(m => !m.teamId)
  }

  return result
})

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  FIXO: '픽소',
  ALA: '알라',
  PIVO: '피보',
}

// 필터 초기화
const resetFilters = () => {
  searchQuery.value = ''
  filterTeamId.value = null
  filterPosition.value = null
  filterNoTeam.value = false
  currentPage.value = 0
  loadMembersWithFilters()
}
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900">회원 관리</h1>
      <div class="text-sm text-gray-500">
        총 {{ filteredMembers.length }}명
      </div>
    </div>

    <!-- 검색 및 필터 -->
    <div class="card p-4">
      <div class="flex flex-col lg:flex-row gap-4">
        <!-- 검색 -->
        <div class="flex-1">
          <div class="relative">
            <IconBase
              name="search"
              class="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="이름 검색..."
              class="input pl-10"
            />
          </div>
        </div>

        <!-- 필터들 -->
        <div class="flex flex-wrap gap-2">
          <select
            v-model="filterTeamId"
            class="text-sm border border-gray-300 rounded-lg px-3 py-2"
          >
            <option :value="null">전체 팀</option>
            <option v-for="team in teams" :key="team.id" :value="team.id">
              {{ team.name }}
            </option>
          </select>

          <select
            v-model="filterPosition"
            class="text-sm border border-gray-300 rounded-lg px-3 py-2"
          >
            <option :value="null">전체 포지션</option>
            <option v-for="(label, key) in positionLabels" :key="key" :value="key">
              {{ label }}
            </option>
          </select>

          <label class="flex items-center gap-2 text-sm text-gray-700 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
            <input
              v-model="filterNoTeam"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            팀 미배정
          </label>

          <button
            class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
            @click="resetFilters"
          >
            초기화
          </button>
        </div>
      </div>
    </div>

    <!-- 회원 목록 테이블 -->
    <div class="card overflow-hidden">
      <div v-if="isLoading" class="p-8 text-center">
        <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
        <p class="text-gray-500 mt-4">로딩 중...</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">이름</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden sm:table-cell">팀</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">등번호</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">포지션</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden lg:table-cell">프로필</th>
              <th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="member in filteredMembers"
              :key="member.id"
              class="hover:bg-gray-50"
            >
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                    <span class="text-sm font-medium text-gray-600">
                      {{ member.name.charAt(0) }}
                    </span>
                  </div>
                  <span class="font-medium text-gray-900">{{ member.name }}</span>
                </div>
              </td>
              <td class="px-4 py-3 hidden sm:table-cell">
                <div v-if="member.teamUsers && member.teamUsers.length > 0" class="space-y-1">
                  <div
                    v-for="teamUser in member.teamUsers"
                    :key="teamUser.id"
                    class="text-sm"
                  >
                    <span class="text-gray-900">{{ teamUser.branchName }}</span>
                    <span class="text-gray-500"> - </span>
                    <span class="text-gray-900">{{ teamUser.teamName }}</span>
                  </div>
                </div>
                <span v-else class="text-gray-400">미배정</span>
              </td>
              <td class="px-4 py-3 hidden md:table-cell text-gray-900">
                {{ member.uniformNumber ?? '-' }}
              </td>
              <td class="px-4 py-3 hidden md:table-cell text-gray-900">
                {{ member.position ? positionLabels[member.position] : '-' }}
              </td>
              <td class="px-4 py-3 hidden lg:table-cell">
                <span
                  class="badge"
                  :class="{
                    'badge-green': member.profileCompleted,
                    'badge-yellow': !member.profileCompleted,
                  }"
                >
                  {{ member.profileCompleted ? '완료' : '미완료' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <NuxtLink
                  :to="`/members/${member.id}`"
                  class="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  상세
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!isLoading && filteredMembers.length === 0" class="p-8 text-center text-gray-500">
        검색 결과가 없습니다
      </div>
    </div>
  </div>
</template>
