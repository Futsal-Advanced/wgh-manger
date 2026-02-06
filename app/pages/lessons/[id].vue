<script setup lang="ts">
import type { Lesson, LessonType, LessonStatus, LessonCreateRequest } from '~/types'

const route = useRoute()
const router = useRouter()
const lessonId = Number(route.params.id)

const { isStaff } = useAuth()
const { findLessonById, updateLesson, deleteLesson } = useLessons()
const { teams, loadTeams, getBranchName } = useBranches()

const lesson = ref<Lesson | null>(null)
const isLoading = ref(true)
const isEditing = ref(false)
const editForm = ref<Partial<LessonCreateRequest>>({})

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isStaff.value) {
    await navigateTo('/dashboard')
    return
  }

  try {
    await loadTeams()

    // 로컬 캐시에서 수업 정보 찾기 (API 호출 없음)
    lesson.value = findLessonById(lessonId)

    // 캐시에 없으면 목록 페이지로 리다이렉트
    if (!lesson.value) {
      console.warn('Lesson not found in cache, redirecting to list')
      await router.push('/classes')
      return
    }

    // 수정 폼 초기화
    editForm.value = {
      type: lesson.value.type,
      title: lesson.value.title,
      startAt: lesson.value.startAt,
      endAt: lesson.value.endAt,
      status: lesson.value.status,
      teamId: lesson.value.teamId,
      capacity: lesson.value.capacity,
      openAt: lesson.value.openAt || undefined,
    }
  } catch (error) {
    console.error('Failed to load lesson:', error)
  } finally {
    isLoading.value = false
  }
})

// 수업 타입 라벨
const lessonTypeLabels: Record<LessonType, string> = {
  TEAM_LESSON: '팀 수업',
  OPEN_LESSON: '오픈 수업',
}

// 수업 상태 라벨
const lessonStatusLabels: Record<LessonStatus, string> = {
  OPEN: '모집중',
  CLOSED: '마감',
  CANCELLED: '취소됨',
}

// 팀 이름 가져오기 (지점-팀 형식)
const getTeamDisplayName = (teamId: number | undefined) => {
  if (!teamId) return '-'
  const team = teams.value.find(t => t.id === teamId)
  return team ? `${getBranchName(team.branchId || 0)} - ${team.name}` : '-'
}

// 수정 모드 토글
const toggleEdit = () => {
  if (isEditing.value && lesson.value) {
    // 취소 시 원래 값으로 복원
    editForm.value = {
      type: lesson.value.type,
      title: lesson.value.title,
      startAt: lesson.value.startAt,
      endAt: lesson.value.endAt,
      status: lesson.value.status,
      teamId: lesson.value.teamId,
      capacity: lesson.value.capacity,
      openAt: lesson.value.openAt || undefined,
    }
  }
  isEditing.value = !isEditing.value
}

// 수업 정보 저장
const isSaving = ref(false)
const handleSave = async () => {
  if (!lesson.value || isSaving.value) return

  try {
    isSaving.value = true
    const updateData: Partial<LessonCreateRequest> = {}

    // 변경된 필드만 전송
    if (editForm.value.title && editForm.value.title !== lesson.value.title) {
      updateData.title = editForm.value.title
    }
    if (editForm.value.startAt && editForm.value.startAt !== lesson.value.startAt) {
      updateData.startAt = editForm.value.startAt
    }
    if (editForm.value.endAt && editForm.value.endAt !== lesson.value.endAt) {
      updateData.endAt = editForm.value.endAt
    }
    if (editForm.value.status && editForm.value.status !== lesson.value.status) {
      updateData.status = editForm.value.status
    }
    if (editForm.value.teamId !== lesson.value.teamId) {
      updateData.teamId = editForm.value.teamId
    }
    if (editForm.value.capacity !== lesson.value.capacity) {
      updateData.capacity = editForm.value.capacity
    }
    if (editForm.value.openAt !== lesson.value.openAt) {
      updateData.openAt = editForm.value.openAt
    }

    const updated = await updateLesson(lesson.value.id, updateData)
    lesson.value = updated
    isEditing.value = false
    alert('수업 정보가 수정되었습니다.')
  } catch (error) {
    console.error('Failed to update lesson:', error)
    alert('수정 중 오류가 발생했습니다.')
  } finally {
    isSaving.value = false
  }
}

// 수업 삭제
const handleDelete = async () => {
  if (!lesson.value) return
  if (!confirm(`${lesson.value.title}을(를) 삭제하시겠습니까?`)) return

  try {
    await deleteLesson(lesson.value.id)
    alert('수업이 삭제되었습니다.')
    await router.push('/classes')
  } catch (error) {
    console.error('Failed to delete lesson:', error)
    alert('삭제 중 오류가 발생했습니다.')
  }
}

// 날짜/시간 포맷
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

const formatTime = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formatDateTime = (dateStr: string) => {
  return `${formatDate(dateStr)} ${formatTime(dateStr)}`
}

// datetime-local input을 위한 변환
const toDateTimeLocal = (dateStr: string) => {
  const date = new Date(dateStr)
  const offset = date.getTimezoneOffset()
  const localDate = new Date(date.getTime() - offset * 60 * 1000)
  return localDate.toISOString().slice(0, 16)
}

// 수정 폼 watch로 datetime-local 포맷 처리
watch(() => lesson.value, (newLesson) => {
  if (newLesson && isEditing.value) {
    editForm.value.startAt = toDateTimeLocal(newLesson.startAt)
    editForm.value.endAt = toDateTimeLocal(newLesson.endAt)
    if (newLesson.openAt) {
      editForm.value.openAt = toDateTimeLocal(newLesson.openAt)
    }
  }
}, { immediate: true })
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink
      to="/classes"
      class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700"
    >
      <IconBase name="chevron-left" class="w-5 h-5" />
      수업 목록
    </NuxtLink>

    <!-- 로딩 -->
    <div v-if="isLoading" class="card p-8 text-center">
      <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
      <p class="text-gray-500 mt-4">로딩 중...</p>
    </div>

    <!-- 수업 정보 -->
    <div v-else-if="lesson" class="space-y-6">
      <!-- 헤더 -->
      <div class="card p-6">
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-4">
            <div
              class="w-16 h-16 rounded-xl flex items-center justify-center"
              :class="lesson.type === 'TEAM_LESSON' ? 'bg-blue-100' : 'bg-green-100'"
            >
              <IconBase
                :name="lesson.type === 'TEAM_LESSON' ? 'users' : 'calendar'"
                class="w-8 h-8"
                :class="lesson.type === 'TEAM_LESSON' ? 'text-blue-600' : 'text-green-600'"
              />
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h1 class="text-2xl font-bold text-gray-900">{{ lesson.title }}</h1>
                <span
                  class="badge"
                  :class="lesson.type === 'TEAM_LESSON' ? 'badge-blue' : 'badge-green'"
                >
                  {{ lessonTypeLabels[lesson.type] }}
                </span>
                <span
                  class="badge"
                  :class="{
                    'badge-green': lesson.status === 'OPEN',
                    'badge-gray': lesson.status === 'CLOSED',
                    'badge-red': lesson.status === 'CANCELLED',
                  }"
                >
                  {{ lessonStatusLabels[lesson.status] }}
                </span>
              </div>
              <p v-if="lesson.teamId" class="text-gray-500 mt-1">
                {{ getTeamDisplayName(lesson.teamId) }}
              </p>
            </div>
          </div>
          <div class="flex gap-2">
            <button class="btn btn-outline" @click="toggleEdit">
              <IconBase :name="isEditing ? 'x' : 'edit'" class="w-4 h-4 mr-1" />
              {{ isEditing ? '취소' : '수정' }}
            </button>
            <button
              class="btn btn-outline text-red-600 border-red-300 hover:bg-red-50"
              @click="handleDelete"
            >
              <IconBase name="trash" class="w-4 h-4 mr-1" />
              삭제
            </button>
          </div>
        </div>

        <!-- 읽기 모드 -->
        <div v-if="!isEditing" class="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
          <div>
            <p class="text-sm text-gray-500">시작 시간</p>
            <p class="font-medium text-gray-900 mt-1">{{ formatDateTime(lesson.startAt) }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-500">종료 시간</p>
            <p class="font-medium text-gray-900 mt-1">{{ formatDateTime(lesson.endAt) }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-500">정원</p>
            <p class="font-medium text-gray-900 mt-1">{{ lesson.capacity }}명</p>
          </div>
          <div>
            <p class="text-sm text-gray-500">신청 인원</p>
            <p class="font-medium text-gray-900 mt-1">{{ lesson.enrolledCount }}명</p>
          </div>
          <div v-if="lesson.openAt">
            <p class="text-sm text-gray-500">모집 시작 시간</p>
            <p class="font-medium text-gray-900 mt-1">{{ formatDateTime(lesson.openAt) }}</p>
          </div>
        </div>

        <!-- 수정 모드 -->
        <div v-else class="space-y-4 mt-6 pt-6 border-t border-gray-100">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">수업명</label>
            <input
              v-model="editForm.title"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div v-if="lesson.type === 'TEAM_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1">팀</label>
            <select
              v-model="editForm.teamId"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option :value="undefined">팀을 선택하세요</option>
              <option v-for="team in teams" :key="team.id" :value="team.id">
                {{ getBranchName(team.branchId || 0) }} - {{ team.name }}
              </option>
            </select>
          </div>

          <div v-if="lesson.type === 'OPEN_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1">정원</label>
            <input
              v-model.number="editForm.capacity"
              type="number"
              min="1"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">시작 시간</label>
              <input
                v-model="editForm.startAt"
                type="datetime-local"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">종료 시간</label>
              <input
                v-model="editForm.endAt"
                type="datetime-local"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          <div v-if="lesson.type === 'OPEN_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1">모집 시작 시간</label>
            <input
              v-model="editForm.openAt"
              type="datetime-local"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">상태</label>
            <select
              v-model="editForm.status"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="OPEN">모집중</option>
              <option value="CLOSED">마감</option>
              <option value="CANCELLED">취소됨</option>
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

      <!-- 참가자 목록 -->
      <div class="card">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">참가자 목록</h2>
          <span class="text-sm text-gray-500">{{ lesson.enrolledCount }}명</span>
        </div>
        <div class="p-8 text-center text-gray-500">
          참가자 목록 API 연동 예정
        </div>
      </div>
    </div>

    <!-- 수업 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">수업 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/classes" class="btn btn-primary mt-4">
        수업 목록으로
      </NuxtLink>
    </div>
  </div>
</template>
