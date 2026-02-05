<script setup lang="ts">
import type { Position, User } from '~/types'

const route = useRoute()
const router = useRouter()
const memberId = Number(route.params.id)

const { isAdmin } = useAuth()
const { getMemberById, updateMember } = useMembers()
const { teams, getTeamName, loadTeams } = useBranches()

const member = ref<User | null>(null)
const isLoading = ref(true)
const isEditing = ref(false)
const editForm = ref({
  teamId: 0,
  uniformNumber: 0,
  position: '' as Position | '',
})

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }

  try {
    await loadTeams()
    member.value = await getMemberById(memberId)

    // 수정 폼 초기화
    editForm.value = {
      teamId: member.value.teamId || 0,
      uniformNumber: member.value.uniformNumber || 0,
      position: member.value.position || '',
    }
  } catch (error) {
    console.error('Failed to load member:', error)
  } finally {
    isLoading.value = false
  }
})

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  FIXO: '픽소',
  ALA: '알라',
  PIVO: '피보',
}

// 수정 모드 토글
const toggleEdit = () => {
  if (isEditing.value && member.value) {
    // 취소 시 원래 값으로 복원
    editForm.value = {
      teamId: member.value.teamId || 0,
      uniformNumber: member.value.uniformNumber || 0,
      position: member.value.position || '',
    }
  }
  isEditing.value = !isEditing.value
}

// 회원 정보 저장
const isSaving = ref(false)
const handleSave = async () => {
  if (!member.value || isSaving.value) return

  try {
    isSaving.value = true
    const updateData: Partial<User> = {}

    if (editForm.value.teamId && editForm.value.teamId !== member.value.teamId) {
      updateData.teamId = editForm.value.teamId
    }
    if (editForm.value.uniformNumber !== member.value.uniformNumber) {
      updateData.uniformNumber = editForm.value.uniformNumber || undefined
    }
    if (editForm.value.position && editForm.value.position !== member.value.position) {
      updateData.position = editForm.value.position
    }

    const updated = await updateMember(member.value.id, updateData)
    member.value = updated
    isEditing.value = false
    alert('회원 정보가 수정되었습니다.')
  } catch (error) {
    console.error('Failed to update member:', error)
    alert('수정 중 오류가 발생했습니다.')
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink
      to="/members"
      class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700"
    >
      <IconBase name="chevron-left" class="w-5 h-5" />
      회원 목록
    </NuxtLink>

    <!-- 로딩 -->
    <div v-if="isLoading" class="card p-8 text-center">
      <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
      <p class="text-gray-500 mt-4">로딩 중...</p>
    </div>

    <div v-else-if="member" class="grid lg:grid-cols-3 gap-6">
      <!-- 기본 정보 -->
      <div class="lg:col-span-2 space-y-6">
        <div class="card p-6">
          <div class="flex items-start gap-4">
            <div class="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <span class="text-primary-700 font-bold text-2xl">
                {{ member.name.charAt(0) }}
              </span>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <h1 class="text-2xl font-bold text-gray-900">{{ member.name }}</h1>
                <span class="badge badge-blue">회원</span>
              </div>
              <p class="text-gray-500 mt-1">ID: {{ member.id }}</p>
            </div>
            <button class="btn btn-outline" @click="toggleEdit">
              <IconBase :name="isEditing ? 'x' : 'edit'" class="w-4 h-4 mr-1" />
              {{ isEditing ? '취소' : '수정' }}
            </button>
          </div>

          <!-- 읽기 모드 -->
          <div v-if="!isEditing" class="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div>
              <p class="text-sm text-gray-500">팀</p>
              <p class="font-medium text-gray-900 mt-1">
                {{ member.teamId ? getTeamName(member.teamId) : '미배정' }}
              </p>
            </div>
            <div>
              <p class="text-sm text-gray-500">등번호</p>
              <p class="font-medium text-gray-900 mt-1">{{ member.uniformNumber ?? '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">포지션</p>
              <p class="font-medium text-gray-900 mt-1">
                {{ member.position ? positionLabels[member.position] : '-' }}
              </p>
            </div>
            <div>
              <p class="text-sm text-gray-500">프로필</p>
              <p class="font-medium text-gray-900 mt-1">
                <span
                  class="badge"
                  :class="member.profileCompleted ? 'badge-green' : 'badge-yellow'"
                >
                  {{ member.profileCompleted ? '완료' : '미완료' }}
                </span>
              </p>
            </div>
          </div>

          <!-- 수정 모드 -->
          <div v-else class="space-y-4 mt-6 pt-6 border-t border-gray-100">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">팀</label>
              <select
                v-model="editForm.teamId"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option :value="0">미배정</option>
                <option v-for="team in teams" :key="team.id" :value="team.id">
                  {{ team.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">등번호</label>
              <input
                v-model.number="editForm.uniformNumber"
                type="number"
                min="0"
                max="99"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="등번호"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">포지션</label>
              <select
                v-model="editForm.position"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">선택 안 함</option>
                <option v-for="(label, key) in positionLabels" :key="key" :value="key">
                  {{ label }}
                </option>
              </select>
            </div>
            <button
              class="btn btn-primary w-full"
              :disabled="isSaving"
              @click="handleSave"
            >
              {{ isSaving ? '저장 중...' : '저장' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 사이드 정보 -->
      <div class="space-y-6">
        <!-- 회원 정보 요약 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">회원 정보</h2>
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-gray-600">역할</span>
              <span class="badge badge-blue">{{ member.role }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-600">카카오 ID</span>
              <span class="text-gray-900">{{ member.kakaoId }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-600">프로필 완료</span>
              <span
                class="badge"
                :class="member.profileCompleted ? 'badge-green' : 'badge-yellow'"
              >
                {{ member.profileCompleted ? '완료' : '미완료' }}
              </span>
            </div>
          </div>
        </div>

        <!-- 빠른 액션 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">빠른 액션</h2>
          <div class="space-y-2">
            <button
              class="btn btn-outline w-full justify-start"
              @click="isEditing = true"
            >
              <IconBase name="edit" class="w-4 h-4 mr-2" />
              정보 수정
            </button>
            <button class="btn btn-outline w-full justify-start">
              <IconBase name="calendar" class="w-4 h-4 mr-2" />
              수업 이력 보기
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 회원 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">회원 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/members" class="btn btn-primary mt-4">
        회원 목록으로
      </NuxtLink>
    </div>
  </div>
</template>
