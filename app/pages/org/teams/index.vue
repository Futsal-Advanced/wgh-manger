<script setup lang="ts">
const { isAdmin } = useAuth()
const {
  branches,
  teams,
  loadBranches,
  loadTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  getBranchName,
} = useBranches()

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await Promise.all([loadBranches(), loadTeams()])
})

// 지점 필터
const selectedBranchId = ref<number | null>(null)

// 필터링된 팀 목록
const filteredTeams = computed(() => {
  if (!selectedBranchId.value) return teams.value
  return teams.value.filter(t => t.branchId === selectedBranchId.value)
})

// 모달 상태
const showTeamModal = ref(false)
const editingTeam = ref<any>(null)
const teamForm = ref({ name: '', branchId: 0 })

// 팀 생성/수정 모달 열기
const openTeamModal = (team?: any) => {
  if (team) {
    editingTeam.value = team
    teamForm.value = { name: team.name, branchId: team.branchId || 0 }
  } else {
    editingTeam.value = null
    teamForm.value = { name: '', branchId: selectedBranchId.value || 0 }
  }
  showTeamModal.value = true
}

// 팀 저장
const isSaving = ref(false)
const handleSaveTeam = async () => {
  if (isSaving.value) return

  try {
    isSaving.value = true
    if (editingTeam.value) {
      await updateTeam(editingTeam.value.id, teamForm.value)
    } else {
      await createTeam(teamForm.value)
    }
    showTeamModal.value = false
    await loadTeams()
  } catch (error) {
    alert('저장 중 오류가 발생했습니다.')
  } finally {
    isSaving.value = false
  }
}

// 팀 삭제
const handleDeleteTeam = async (team: any) => {
  if (!confirm(`${team.name}을(를) 삭제하시겠습니까?`)) return

  try {
    await deleteTeam(team.id)
    await loadTeams()
  } catch (error) {
    alert('삭제 중 오류가 발생했습니다.')
  }
}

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
      <div>
        <h1 class="text-2xl font-bold text-gray-900">팀 목록</h1>
        <p class="text-sm text-gray-500 mt-1">전체 팀을 관리합니다</p>
      </div>
      <button class="btn btn-primary flex items-center gap-2" @click="openTeamModal()">
        <IconBase name="plus" class="w-5 h-5" />
        팀 추가
      </button>
    </div>

    <!-- 필터 -->
    <div class="card p-4">
      <div class="flex items-center gap-3">
        <label class="text-sm font-medium text-gray-700">지점 필터:</label>
        <select
          v-model="selectedBranchId"
          class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option :value="null">전체 지점</option>
          <option v-for="branch in branches" :key="branch.id" :value="branch.id">
            {{ branch.name }}
          </option>
        </select>
        <span class="text-sm text-gray-500">
          {{ filteredTeams.length }}개 팀
        </span>
      </div>
    </div>

    <!-- 팀 목록 -->
    <div class="card">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                팀명
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                소속 지점
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                회원 수
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                생성일
              </th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                작업
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr
              v-for="team in filteredTeams"
              :key="team.id"
              class="hover:bg-gray-50"
            >
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <IconBase name="users" class="w-4 h-4 text-green-600" />
                  </div>
                  <span class="font-medium text-gray-900">{{ team.name }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <span class="text-gray-700">{{ team.branchName || getBranchName(team.branchId || 0) }}</span>
              </td>
              <td class="px-4 py-3">
                <span class="text-gray-700">{{ team.memberCount || 0 }}명</span>
              </td>
              <td class="px-4 py-3">
                <span class="text-gray-500 text-sm">{{ formatDate(team.createdAt) }}</span>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-2">
                  <NuxtLink
                    :to="`/org/teams/${team.id}`"
                    class="btn btn-sm btn-outline"
                  >
                    상세
                  </NuxtLink>
                  <button
                    class="btn btn-sm btn-outline"
                    @click="openTeamModal(team)"
                  >
                    수정
                  </button>
                  <button
                    class="btn btn-sm btn-outline text-red-600 border-red-300 hover:bg-red-50"
                    @click="handleDeleteTeam(team)"
                  >
                    삭제
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="filteredTeams.length === 0" class="p-8 text-center text-gray-500">
          <p v-if="selectedBranchId">해당 지점에 등록된 팀이 없습니다</p>
          <p v-else>등록된 팀이 없습니다</p>
        </div>
      </div>
    </div>

    <!-- 팀 생성/수정 모달 -->
    <div
      v-if="showTeamModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showTeamModal = false"
    >
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">
          {{ editingTeam ? '팀 수정' : '팀 추가' }}
        </h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              팀명 <span class="text-red-500">*</span>
            </label>
            <input
              v-model="teamForm.name"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="A팀"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              소속 지점 <span class="text-red-500">*</span>
            </label>
            <select
              v-model="teamForm.branchId"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option :value="0" disabled>지점을 선택하세요</option>
              <option v-for="branch in branches" :key="branch.id" :value="branch.id">
                {{ branch.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button
            class="btn btn-primary flex-1"
            :disabled="!teamForm.name || !teamForm.branchId || isSaving"
            @click="handleSaveTeam"
          >
            {{ isSaving ? '저장 중...' : '저장' }}
          </button>
          <button
            class="btn btn-outline flex-1"
            :disabled="isSaving"
            @click="showTeamModal = false"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
