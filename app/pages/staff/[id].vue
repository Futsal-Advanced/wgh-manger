<script setup lang="ts">
import type { UserRole, Staff } from '~/types'

const route = useRoute()
const staffId = Number(route.params.id)

const { isAdmin } = useAuth()
const { getStaffById, updateStaffRole, updateStaffTeams, activateStaff, deactivateStaff } = useStaff()
const { activeTeams, loadTeams } = useBranches()

const staffMember = ref<Staff | null>(null)
const isLoading = ref(true)
const isSaving = ref(false)

// 편집 모드
const isEditMode = ref(false)
const editForm = ref({
  role: '' as UserRole,
  teamIds: [] as number[],
})

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }

  try {
    await loadTeams()
    staffMember.value = await getStaffById(staffId)

    // 편집 폼 초기화
    editForm.value.role = staffMember.value.role
    editForm.value.teamIds = staffMember.value.teams?.map(t => t.id) || []
  } catch (error) {
    console.error('Failed to load staff:', error)
  } finally {
    isLoading.value = false
  }
})

// 날짜 포맷
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// Role 텍스트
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

// 편집 모드 토글
const toggleEditMode = () => {
  if (!staffMember.value) return

  if (isEditMode.value) {
    // 취소 시 폼 초기화
    editForm.value.role = staffMember.value.role
    editForm.value.teamIds = staffMember.value.teams?.map(t => t.id) || []
  }
  isEditMode.value = !isEditMode.value
}

// 팀 선택 토글
const toggleTeam = (teamId: number) => {
  const index = editForm.value.teamIds.indexOf(teamId)
  if (index > -1) {
    editForm.value.teamIds.splice(index, 1)
  } else {
    editForm.value.teamIds.push(teamId)
  }
}

// 권한 저장
const handleSave = async () => {
  if (!staffMember.value || isSaving.value) return

  try {
    isSaving.value = true

    // Role 변경
    if (editForm.value.role !== staffMember.value.role) {
      const updated = await updateStaffRole(staffId, editForm.value.role)
      staffMember.value = updated
    }

    // 팀 배정 변경
    const currentTeamIds = staffMember.value.teams?.map(t => t.id) || []
    const hasTeamChanges = JSON.stringify([...editForm.value.teamIds].sort()) !== JSON.stringify([...currentTeamIds].sort())

    if (hasTeamChanges) {
      try {
        const updated = await updateStaffTeams(staffId, editForm.value.teamIds)
        staffMember.value = updated
      } catch (error) {
        console.error('팀 배정 실패:', error)
        alert('Role은 저장되었으나 팀 배정 중 오류가 발생했습니다. (API 확인 필요)')
      }
    }

    isEditMode.value = false
    alert('권한이 저장되었습니다.')
  } catch (error) {
    alert('권한 저장 중 오류가 발생했습니다.')
  } finally {
    isSaving.value = false
  }
}

// 활성화/비활성화
const handleToggleStatus = async () => {
  if (!staffMember.value || isSaving.value) return

  const action = staffMember.value.isActive ? '비활성화' : '활성화'
  if (!confirm(`${staffMember.value.name}님을 ${action}하시겠습니까?`)) return

  try {
    isSaving.value = true
    let updated
    if (staffMember.value.isActive) {
      updated = await deactivateStaff(staffId)
    } else {
      updated = await activateStaff(staffId)
    }
    staffMember.value = updated
    alert(`${action}되었습니다.`)
  } catch (error) {
    alert(`${action} 처리 중 오류가 발생했습니다.`)
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink
      to="/staff"
      class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700"
    >
      <IconBase name="chevron-left" class="w-5 h-5" />
      스텝 목록
    </NuxtLink>

    <!-- 로딩 -->
    <div v-if="isLoading" class="card p-8 text-center">
      <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
      <p class="text-gray-500 mt-4">로딩 중...</p>
    </div>

    <!-- 스텝 정보 -->
    <div v-else-if="staffMember" class="grid lg:grid-cols-3 gap-6">
      <!-- 기본 정보 -->
      <div class="lg:col-span-2 space-y-6">
        <div class="card p-6">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-start gap-4">
              <div class="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span class="text-primary-700 font-bold text-2xl">
                  {{ staffMember.name.charAt(0) }}
                </span>
              </div>
              <div class="flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <h1 class="text-2xl font-bold text-gray-900">{{ staffMember.name }}</h1>
                  <span class="badge" :class="getRoleBadgeClass(staffMember.role)">
                    {{ getRoleText(staffMember.role) }}
                  </span>
                  <span
                    class="badge"
                    :class="staffMember.isActive ? 'badge-green' : 'badge-gray'"
                  >
                    {{ staffMember.isActive ? '활성' : '비활성' }}
                  </span>
                </div>
                <p class="text-sm text-gray-500 mt-1">
                  카카오 ID: {{ staffMember.kakaoId }}
                </p>
              </div>
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div>
              <p class="text-sm text-gray-500">가입일</p>
              <p class="font-medium text-gray-900 mt-1">{{ formatDate(staffMember.createdAt) }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">최종 수정일</p>
              <p class="font-medium text-gray-900 mt-1">{{ formatDate(staffMember.updatedAt) }}</p>
            </div>
          </div>
        </div>

        <!-- 팀 배정 -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-gray-900">팀 배정</h2>
            <button
              v-if="!isEditMode"
              class="text-sm text-primary-600 hover:text-primary-700"
              @click="toggleEditMode"
            >
              수정
            </button>
          </div>

          <div v-if="!isEditMode">
            <div v-if="staffMember.teams && staffMember.teams.length > 0" class="flex flex-wrap gap-2">
              <span
                v-for="team in staffMember.teams"
                :key="team.id"
                class="badge badge-blue"
              >
                {{ team.name }}
              </span>
            </div>
            <p v-else class="text-gray-500">팀 미배정</p>
          </div>

          <div v-else class="space-y-2">
            <label
              v-for="team in activeTeams"
              :key="team.id"
              class="flex items-center p-3 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors"
              :class="editForm.teamIds.includes(team.id) ? 'border-primary-600 bg-primary-50' : 'border-gray-200'"
            >
              <input
                type="checkbox"
                :checked="editForm.teamIds.includes(team.id)"
                @change="toggleTeam(team.id)"
                class="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
              />
              <span class="ml-3 font-medium text-gray-900">{{ team.name }}</span>
              <span class="ml-auto text-sm text-gray-500">{{ team.memberCount }}명</span>
            </label>
          </div>
        </div>
      </div>

      <!-- 권한 관리 -->
      <div class="space-y-6">
        <!-- Role 수정 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">역할 권한</h2>

          <div v-if="!isEditMode" class="space-y-2">
            <p class="text-gray-600">현재 역할</p>
            <span class="badge inline-flex" :class="getRoleBadgeClass(staffMember.role)">
              {{ getRoleText(staffMember.role) }}
            </span>
          </div>

          <div v-else class="space-y-2">
            <label class="block">
              <span class="text-sm font-medium text-gray-700 mb-2 block">역할 선택</span>
              <select
                v-model="editForm.role"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="PENDING">승인 대기</option>
                <option value="COACH">코치</option>
                <option value="ADMIN">관리자</option>
              </select>
            </label>
            <p class="text-xs text-gray-500">
              * ADMIN: 모든 관리 기능 접근<br>
              * COACH: 코칭 기능 접근<br>
              * PENDING: 승인 대기 상태
            </p>
          </div>

          <div v-if="isEditMode" class="flex gap-2 mt-4 pt-4 border-t border-gray-100">
            <button
              class="btn btn-primary flex-1"
              :disabled="isSaving"
              @click="handleSave"
            >
              {{ isSaving ? '저장 중...' : '저장' }}
            </button>
            <button
              class="btn btn-outline flex-1"
              :disabled="isSaving"
              @click="toggleEditMode"
            >
              취소
            </button>
          </div>
        </div>

        <!-- 계정 관리 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">계정 관리</h2>
          <button
            class="btn w-full"
            :class="staffMember.isActive ? 'btn-outline text-red-600 border-red-300 hover:bg-red-50' : 'btn-primary'"
            :disabled="isSaving"
            @click="handleToggleStatus"
          >
            {{ staffMember.isActive ? '비활성화' : '활성화' }}
          </button>
          <p class="text-xs text-gray-500 mt-2">
            {{ staffMember.isActive ? '비활성화 시 로그인이 차단됩니다.' : '활성화 시 로그인이 가능합니다.' }}
          </p>
        </div>
      </div>
    </div>

    <!-- 스텝 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">스텝 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/staff" class="btn btn-primary mt-4">
        스텝 목록으로
      </NuxtLink>
    </div>
  </div>
</template>
