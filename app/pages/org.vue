<script setup lang="ts">
const { isAdmin } = useAuth()
const {
  branches,
  teams,
  activeBranches,
  activeTeams,
  getTeamsByBranch,
  loadBranches,
  loadTeams,
} = useBranches()
const { getMemberCountByBranch, getMemberCountByTeam, loadMembers } = useMembers()

// 권한 체크
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await Promise.all([loadBranches(), loadTeams(), loadMembers()])
})

// 탭 상태
const activeTab = ref<'branches' | 'teams'>('branches')

// 선택된 지점 (팀 탭에서 사용)
const selectedBranchId = ref<string | null>(null)

// 선택된 지점의 팀들
const filteredTeams = computed(() => {
  if (!selectedBranchId.value) return activeTeams.value
  return getTeamsByBranch(selectedBranchId.value)
})

// 날짜 포맷
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900">조직 관리</h1>
      <button class="btn btn-primary flex items-center gap-2">
        <IconBase name="plus" class="w-5 h-5" />
        {{ activeTab === 'branches' ? '지점 추가' : '팀 추가' }}
      </button>
    </div>

    <!-- 탭 -->
    <div class="card">
      <div class="flex border-b border-gray-200">
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors"
          :class="activeTab === 'branches'
            ? 'border-primary-600 text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'branches'"
        >
          지점 ({{ activeBranches.length }})
        </button>
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors"
          :class="activeTab === 'teams'
            ? 'border-primary-600 text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'teams'"
        >
          팀 ({{ activeTeams.length }})
        </button>
      </div>

      <!-- 지점 목록 -->
      <div v-if="activeTab === 'branches'" class="divide-y divide-gray-100">
        <div
          v-for="branch in activeBranches"
          :key="branch.id"
          class="p-4 hover:bg-gray-50"
        >
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <IconBase name="building" class="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <p class="font-medium text-gray-900">{{ branch.name }}</p>
                  <span
                    class="badge"
                    :class="branch.isActive ? 'badge-green' : 'badge-gray'"
                  >
                    {{ branch.isActive ? '활성' : '비활성' }}
                  </span>
                </div>
                <p v-if="branch.address" class="text-sm text-gray-500 mt-0.5">
                  {{ branch.address }}
                </p>
              </div>
            </div>

            <div class="text-right">
              <p class="text-sm text-gray-500">생성: {{ formatDate(branch.createdAt) }}</p>
              <div class="flex gap-4 mt-1 text-sm">
                <span class="text-gray-600">
                  팀 {{ getTeamsByBranch(branch.id).length }}개
                </span>
                <span class="text-gray-600">
                  회원 {{ getMemberCountByBranch(branch.id) }}명
                </span>
              </div>
            </div>
          </div>

          <div class="flex gap-2 mt-3 pt-3 border-t border-gray-100">
            <button class="btn btn-outline text-sm">
              <IconBase name="edit" class="w-4 h-4 mr-1" />
              수정
            </button>
            <button class="btn btn-outline text-sm text-red-600 hover:text-red-700">
              비활성화
            </button>
          </div>
        </div>

        <div v-if="activeBranches.length === 0" class="p-8 text-center text-gray-500">
          등록된 지점이 없습니다
        </div>
      </div>

      <!-- 팀 목록 -->
      <div v-if="activeTab === 'teams'">
        <!-- 지점 필터 -->
        <div class="p-4 border-b border-gray-100">
          <select
            v-model="selectedBranchId"
            class="text-sm border border-gray-300 rounded-lg px-3 py-2"
          >
            <option :value="null">전체 지점</option>
            <option v-for="branch in activeBranches" :key="branch.id" :value="branch.id">
              {{ branch.name }}
            </option>
          </select>
        </div>

        <div class="divide-y divide-gray-100">
          <div
            v-for="team in filteredTeams"
            :key="team.id"
            class="p-4 hover:bg-gray-50"
          >
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <IconBase name="users" class="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="font-medium text-gray-900">{{ team.name }}</p>
                    <span
                      class="badge"
                      :class="team.isActive ? 'badge-green' : 'badge-gray'"
                    >
                      {{ team.isActive ? '활성' : '비활성' }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-500 mt-0.5">
                    {{ activeBranches.find(b => b.id === team.branchId)?.name }}
                  </p>
                </div>
              </div>

              <div class="text-right">
                <p class="text-sm text-gray-500">생성: {{ formatDate(team.createdAt) }}</p>
                <p class="text-sm text-gray-600 mt-1">
                  회원 {{ getMemberCountByTeam(team.id) }}명
                </p>
              </div>
            </div>

            <div class="flex gap-2 mt-3 pt-3 border-t border-gray-100">
              <button class="btn btn-outline text-sm">
                <IconBase name="edit" class="w-4 h-4 mr-1" />
                수정
              </button>
              <button class="btn btn-outline text-sm">
                회원 보기
              </button>
              <button class="btn btn-outline text-sm text-red-600 hover:text-red-700">
                삭제
              </button>
            </div>
          </div>

          <div v-if="filteredTeams.length === 0" class="p-8 text-center text-gray-500">
            등록된 팀이 없습니다
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
