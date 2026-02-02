<script setup lang="ts">
import type { Position, MemberStatus } from '~/types'

const { selectedBranchId, activeBranches, selectedBranchTeams, getBranchName, getTeamName, loadBranches, loadTeams } = useBranches()
const { members, loadMembers, getFilteredMembers } = useMembers()

// 필터 상태
const searchQuery = ref('')
const filterTeamId = ref<string | null>(null)
const filterPosition = ref<Position | null>(null)
const filterRole = ref<'member' | 'trial' | null>(null)
const filterStatus = ref<MemberStatus | null>(null)
const filterNoTeam = ref(false)

onMounted(async () => {
  await Promise.all([loadBranches(), loadTeams(), loadMembers()])
})

// 필터링된 회원 목록
const filteredMembers = computed(() => {
  return getFilteredMembers({
    search: searchQuery.value || null,
    branchId: selectedBranchId.value,
    teamId: filterTeamId.value,
    position: filterPosition.value,
    role: filterRole.value,
    status: filterStatus.value,
    noTeam: filterNoTeam.value,
  })
})

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  GK: '골키퍼',
  DF: '수비수',
  MF: '미드필더',
  FW: '공격수',
  NONE: '미정',
}

// 상태 라벨
const statusLabels: Record<MemberStatus, string> = {
  active: '활성',
  inactive: '비활성',
  pending: '대기',
}

// 필터 초기화
const resetFilters = () => {
  searchQuery.value = ''
  filterTeamId.value = null
  filterPosition.value = null
  filterRole.value = null
  filterStatus.value = null
  filterNoTeam.value = false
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
              placeholder="이름, 등번호 검색..."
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
            <option v-for="team in selectedBranchTeams" :key="team.id" :value="team.id">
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

          <select
            v-model="filterRole"
            class="text-sm border border-gray-300 rounded-lg px-3 py-2"
          >
            <option :value="null">전체 구분</option>
            <option value="member">정회원</option>
            <option value="trial">체험</option>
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
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">이름</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">구분</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden sm:table-cell">지점/팀</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">등번호</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">포지션</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">수강권</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden lg:table-cell">상태</th>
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
              <td class="px-4 py-3">
                <span
                  class="badge"
                  :class="member.role === 'member' ? 'badge-blue' : 'badge-gray'"
                >
                  {{ member.role === 'member' ? '정회원' : '체험' }}
                </span>
              </td>
              <td class="px-4 py-3 hidden sm:table-cell">
                <span v-if="member.branchId" class="text-gray-900">
                  {{ getBranchName(member.branchId) }}
                </span>
                <span v-if="member.teamId" class="text-gray-500">
                  / {{ getTeamName(member.teamId) }}
                </span>
                <span v-if="!member.branchId && !member.teamId" class="text-gray-400">-</span>
              </td>
              <td class="px-4 py-3 hidden md:table-cell text-gray-900">
                {{ member.uniformNumber ?? '-' }}
              </td>
              <td class="px-4 py-3 hidden md:table-cell text-gray-900">
                {{ positionLabels[member.position] }}
              </td>
              <td class="px-4 py-3">
                <span
                  :class="[
                    member.remainingCredits === 0 ? 'text-red-600 font-medium' :
                    member.remainingCredits <= 2 ? 'text-yellow-600' : 'text-gray-900'
                  ]"
                >
                  {{ member.remainingCredits }}회
                </span>
              </td>
              <td class="px-4 py-3 hidden lg:table-cell">
                <span
                  class="badge"
                  :class="{
                    'badge-green': member.status === 'active',
                    'badge-gray': member.status === 'inactive',
                    'badge-yellow': member.status === 'pending',
                  }"
                >
                  {{ statusLabels[member.status] }}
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

      <div v-if="filteredMembers.length === 0" class="p-8 text-center text-gray-500">
        검색 결과가 없습니다
      </div>
    </div>
  </div>
</template>
