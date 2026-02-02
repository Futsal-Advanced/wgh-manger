<script setup lang="ts">
import type { Class, ClassType, ClassStatus } from '~/types'

const { selectedBranchId } = useBranches()
const {
  classes,
  selectedClass,
  confirmedParticipants,
  waitlistParticipants,
  loadClasses,
  selectClass,
  getMonthSummary,
  getClassesByDate,
} = useClasses()

// 현재 날짜
const today = new Date()
const currentDate = ref(new Date(today.getFullYear(), today.getMonth(), 1))
const selectedDate = ref<Date>(today)

// 캘린더 뷰 모드
const viewMode = ref<'month' | 'week'>('month')

// 필터
const filterType = ref<ClassType | null>(null)
const filterStatus = ref<ClassStatus | null>(null)

// 드로어 상태
const isDrawerOpen = ref(false)
const activeTab = ref<'info' | 'participants' | 'waitlist'>('info')

onMounted(() => {
  loadClasses()
})

// 월별 요약
const monthSummary = computed(() =>
  getMonthSummary(currentDate.value.getFullYear(), currentDate.value.getMonth())
)

// 선택한 날짜의 수업 목록
const dateClasses = computed(() => {
  let list = getClassesByDate(selectedDate.value)

  // 지점 필터
  if (selectedBranchId.value) {
    list = list.filter(c => c.branchId === selectedBranchId.value)
  }

  // 타입 필터
  if (filterType.value) {
    list = list.filter(c => c.type === filterType.value)
  }

  // 상태 필터
  if (filterStatus.value) {
    list = list.filter(c => c.status === filterStatus.value)
  }

  // 시간순 정렬
  return list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
})

// 캘린더 날짜 생성
const calendarDays = computed(() => {
  const year = currentDate.value.getFullYear()
  const month = currentDate.value.getMonth()

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  const days: { date: Date; isCurrentMonth: boolean; dateKey: string }[] = []

  // 이전 달의 날짜들
  const startDayOfWeek = firstDay.getDay()
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const date = new Date(year, month, -i)
    days.push({
      date,
      isCurrentMonth: false,
      dateKey: date.toISOString().split('T')[0],
    })
  }

  // 이번 달의 날짜들
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const date = new Date(year, month, i)
    days.push({
      date,
      isCurrentMonth: true,
      dateKey: date.toISOString().split('T')[0],
    })
  }

  // 다음 달의 날짜들 (6주 채우기)
  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    const date = new Date(year, month + 1, i)
    days.push({
      date,
      isCurrentMonth: false,
      dateKey: date.toISOString().split('T')[0],
    })
  }

  return days
})

// 월 네비게이션
const prevMonth = () => {
  currentDate.value = new Date(
    currentDate.value.getFullYear(),
    currentDate.value.getMonth() - 1,
    1
  )
}

const nextMonth = () => {
  currentDate.value = new Date(
    currentDate.value.getFullYear(),
    currentDate.value.getMonth() + 1,
    1
  )
}

const goToToday = () => {
  currentDate.value = new Date(today.getFullYear(), today.getMonth(), 1)
  selectedDate.value = today
}

// 날짜 선택
const handleDateClick = (date: Date) => {
  selectedDate.value = date
}

// 수업 선택
const handleClassClick = (cls: Class) => {
  selectClass(cls)
  isDrawerOpen.value = true
  activeTab.value = 'info'
}

// 드로어 닫기
const closeDrawer = () => {
  isDrawerOpen.value = false
  selectClass(null)
}

// 포맷 함수들
const formatTime = (iso: string) => {
  return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

const formatDate = (date: Date) => {
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
}

const formatMonthYear = (date: Date) => {
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })
}

// 오늘인지 체크
const isToday = (date: Date) => {
  return date.toDateString() === today.toDateString()
}

// 선택된 날짜인지 체크
const isSelected = (date: Date) => {
  return date.toDateString() === selectedDate.value.toDateString()
}

const { getBranchName, getTeamName } = useBranches()
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900">수업 관리</h1>
      <button class="btn btn-primary flex items-center gap-2">
        <IconBase name="plus" class="w-5 h-5" />
        수업 등록
      </button>
    </div>

    <div class="grid lg:grid-cols-3 gap-6">
      <!-- 캘린더 영역 -->
      <div class="lg:col-span-2 card">
        <!-- 캘린더 헤더 -->
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <button class="p-2 hover:bg-gray-100 rounded-lg" @click="prevMonth">
              <IconBase name="chevron-left" class="w-5 h-5" />
            </button>
            <h2 class="text-lg font-semibold text-gray-900 min-w-[140px] text-center">
              {{ formatMonthYear(currentDate) }}
            </h2>
            <button class="p-2 hover:bg-gray-100 rounded-lg" @click="nextMonth">
              <IconBase name="chevron-right" class="w-5 h-5" />
            </button>
          </div>
          <div class="flex items-center gap-2">
            <button class="btn btn-secondary text-sm" @click="goToToday">
              오늘
            </button>
          </div>
        </div>

        <!-- 캘린더 그리드 -->
        <div class="p-4">
          <!-- 요일 헤더 -->
          <div class="grid grid-cols-7 mb-2">
            <div
              v-for="day in ['일', '월', '화', '수', '목', '금', '토']"
              :key="day"
              class="text-center text-sm font-medium text-gray-500 py-2"
              :class="{ 'text-red-500': day === '일', 'text-blue-500': day === '토' }"
            >
              {{ day }}
            </div>
          </div>

          <!-- 날짜 그리드 -->
          <div class="grid grid-cols-7 gap-1">
            <button
              v-for="{ date, isCurrentMonth, dateKey } in calendarDays"
              :key="dateKey"
              class="aspect-square p-1 rounded-lg text-sm transition-colors relative"
              :class="[
                isCurrentMonth ? 'text-gray-900' : 'text-gray-400',
                isSelected(date) ? 'bg-primary-100 text-primary-700' : 'hover:bg-gray-100',
                isToday(date) && !isSelected(date) ? 'ring-2 ring-primary-500 ring-inset' : '',
              ]"
              @click="handleDateClick(date)"
            >
              <span class="block">{{ date.getDate() }}</span>

              <!-- 수업 인디케이터 -->
              <div
                v-if="monthSummary[dateKey]"
                class="flex justify-center gap-0.5 mt-0.5"
              >
                <span
                  v-if="monthSummary[dateKey].team > 0"
                  class="w-1.5 h-1.5 rounded-full bg-blue-500"
                />
                <span
                  v-if="monthSummary[dateKey].open > 0"
                  class="w-1.5 h-1.5 rounded-full bg-green-500"
                />
                <span
                  v-if="monthSummary[dateKey].hasWaitlist"
                  class="w-1.5 h-1.5 rounded-full bg-yellow-500"
                />
              </div>
            </button>
          </div>

          <!-- 범례 -->
          <div class="flex items-center justify-center gap-4 mt-4 text-xs text-gray-500">
            <span class="flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-blue-500" />
              팀수업
            </span>
            <span class="flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-green-500" />
              전체수업
            </span>
            <span class="flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-yellow-500" />
              대기자 있음
            </span>
          </div>
        </div>
      </div>

      <!-- 리스트 패널 -->
      <div class="card flex flex-col max-h-[600px]">
        <div class="p-4 border-b border-gray-100">
          <h3 class="font-semibold text-gray-900">
            {{ formatDate(selectedDate) }}
          </h3>
          <!-- 필터 -->
          <div class="flex gap-2 mt-3">
            <select
              v-model="filterType"
              class="text-sm border border-gray-300 rounded-lg px-2 py-1"
            >
              <option :value="null">전체 유형</option>
              <option value="team">팀수업</option>
              <option value="open">전체수업</option>
            </select>
            <select
              v-model="filterStatus"
              class="text-sm border border-gray-300 rounded-lg px-2 py-1"
            >
              <option :value="null">전체 상태</option>
              <option value="recruiting">모집중</option>
              <option value="closed">마감</option>
              <option value="cancelled">취소</option>
            </select>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto divide-y divide-gray-100">
          <button
            v-for="cls in dateClasses"
            :key="cls.id"
            class="w-full p-4 text-left hover:bg-gray-50 transition-colors"
            :class="{ 'bg-primary-50': selectedClass?.id === cls.id }"
            @click="handleClassClick(cls)"
          >
            <div class="flex items-start justify-between">
              <div>
                <p class="font-medium text-gray-900">{{ cls.title }}</p>
                <p class="text-sm text-gray-500 mt-0.5">
                  {{ formatTime(cls.startTime) }} - {{ formatTime(cls.endTime) }}
                </p>
                <p v-if="cls.location" class="text-sm text-gray-500 mt-0.5">
                  {{ cls.location }}
                </p>
              </div>
              <div class="text-right">
                <span
                  class="badge"
                  :class="cls.type === 'team' ? 'badge-blue' : 'badge-green'"
                >
                  {{ cls.type === 'team' ? '팀' : '전체' }}
                </span>
                <div class="mt-1 text-sm">
                  <span
                    :class="[
                      cls.currentCount >= cls.maxCapacity ? 'text-red-600' : 'text-gray-600'
                    ]"
                  >
                    {{ cls.currentCount }}/{{ cls.maxCapacity }}
                  </span>
                  <span v-if="cls.waitlistCount > 0" class="text-yellow-600 ml-1">
                    (+{{ cls.waitlistCount }})
                  </span>
                </div>
                <span
                  class="text-xs"
                  :class="{
                    'text-green-600': cls.status === 'recruiting',
                    'text-gray-500': cls.status === 'closed',
                    'text-red-600': cls.status === 'cancelled',
                  }"
                >
                  {{ cls.status === 'recruiting' ? '모집중' : cls.status === 'closed' ? '마감' : '취소' }}
                </span>
              </div>
            </div>
          </button>

          <div v-if="dateClasses.length === 0" class="p-8 text-center text-gray-500">
            이 날짜에 수업이 없습니다
          </div>
        </div>
      </div>
    </div>

    <!-- 수업 상세 드로어 -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition ease-out duration-300"
        enter-from-class="translate-x-full"
        enter-to-class="translate-x-0"
        leave-active-class="transition ease-in duration-200"
        leave-from-class="translate-x-0"
        leave-to-class="translate-x-full"
      >
        <div
          v-if="isDrawerOpen && selectedClass"
          class="fixed inset-y-0 right-0 w-full sm:w-96 bg-white shadow-xl z-50 flex flex-col"
        >
          <!-- 드로어 헤더 -->
          <div class="p-4 border-b border-gray-200 flex items-center justify-between">
            <h2 class="text-lg font-semibold text-gray-900">수업 상세</h2>
            <button
              class="p-2 hover:bg-gray-100 rounded-lg"
              @click="closeDrawer"
            >
              <IconBase name="x" class="w-5 h-5" />
            </button>
          </div>

          <!-- 탭 -->
          <div class="flex border-b border-gray-200">
            <button
              class="flex-1 py-3 text-sm font-medium border-b-2 transition-colors"
              :class="activeTab === 'info'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'"
              @click="activeTab = 'info'"
            >
              정보
            </button>
            <button
              class="flex-1 py-3 text-sm font-medium border-b-2 transition-colors"
              :class="activeTab === 'participants'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'"
              @click="activeTab = 'participants'"
            >
              참가자 ({{ confirmedParticipants.length }})
            </button>
            <button
              class="flex-1 py-3 text-sm font-medium border-b-2 transition-colors"
              :class="activeTab === 'waitlist'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'"
              @click="activeTab = 'waitlist'"
            >
              대기 ({{ waitlistParticipants.length }})
            </button>
          </div>

          <!-- 탭 컨텐츠 -->
          <div class="flex-1 overflow-y-auto p-4">
            <!-- 정보 탭 -->
            <div v-if="activeTab === 'info'" class="space-y-4">
              <div>
                <h3 class="text-xl font-bold text-gray-900">
                  {{ selectedClass.title }}
                </h3>
                <span
                  class="badge mt-2"
                  :class="selectedClass.type === 'team' ? 'badge-blue' : 'badge-green'"
                >
                  {{ selectedClass.type === 'team' ? '팀수업' : '전체수업' }}
                </span>
              </div>

              <div class="space-y-3 text-sm">
                <div class="flex items-start gap-3">
                  <IconBase name="clock" class="w-5 h-5 text-gray-400 shrink-0" />
                  <div>
                    <p class="text-gray-900">
                      {{ formatDate(new Date(selectedClass.startTime)) }}
                    </p>
                    <p class="text-gray-500">
                      {{ formatTime(selectedClass.startTime) }} - {{ formatTime(selectedClass.endTime) }}
                    </p>
                  </div>
                </div>

                <div v-if="selectedClass.location" class="flex items-start gap-3">
                  <IconBase name="map-pin" class="w-5 h-5 text-gray-400 shrink-0" />
                  <p class="text-gray-900">{{ selectedClass.location }}</p>
                </div>

                <div v-if="selectedClass.branchId" class="flex items-start gap-3">
                  <IconBase name="building" class="w-5 h-5 text-gray-400 shrink-0" />
                  <p class="text-gray-900">
                    {{ getBranchName(selectedClass.branchId) }}
                    <span v-if="selectedClass.teamId" class="text-gray-500">
                      / {{ getTeamName(selectedClass.teamId) }}
                    </span>
                  </p>
                </div>

                <div class="flex items-start gap-3">
                  <IconBase name="users" class="w-5 h-5 text-gray-400 shrink-0" />
                  <div>
                    <p class="text-gray-900">
                      {{ selectedClass.currentCount }} / {{ selectedClass.maxCapacity }}명
                    </p>
                    <p v-if="selectedClass.waitlistCount > 0" class="text-yellow-600">
                      대기 {{ selectedClass.waitlistCount }}명
                    </p>
                  </div>
                </div>

                <div v-if="selectedClass.coachName" class="flex items-start gap-3">
                  <IconBase name="user" class="w-5 h-5 text-gray-400 shrink-0" />
                  <p class="text-gray-900">{{ selectedClass.coachName }}</p>
                </div>
              </div>

              <div class="pt-4 border-t border-gray-200 flex gap-2">
                <button class="btn btn-primary flex-1">
                  <IconBase name="edit" class="w-4 h-4 mr-1" />
                  수정
                </button>
                <button class="btn btn-danger">
                  <IconBase name="x" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- 참가자 탭 -->
            <div v-if="activeTab === 'participants'" class="space-y-2">
              <div
                v-for="p in confirmedParticipants"
                :key="p.id"
                class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                    <span class="text-sm font-medium text-gray-600">
                      {{ p.memberName.charAt(0) }}
                    </span>
                  </div>
                  <span class="font-medium text-gray-900">{{ p.memberName }}</span>
                </div>
                <button class="text-sm text-red-600 hover:text-red-700">
                  취소
                </button>
              </div>
              <div v-if="confirmedParticipants.length === 0" class="text-center text-gray-500 py-8">
                참가자가 없습니다
              </div>
            </div>

            <!-- 대기자 탭 -->
            <div v-if="activeTab === 'waitlist'" class="space-y-2">
              <div
                v-for="p in waitlistParticipants"
                :key="p.id"
                class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                    <span class="text-sm font-medium text-yellow-700">
                      {{ p.memberName.charAt(0) }}
                    </span>
                  </div>
                  <span class="font-medium text-gray-900">{{ p.memberName }}</span>
                </div>
                <div class="flex gap-2">
                  <button class="text-sm text-primary-600 hover:text-primary-700">
                    승격
                  </button>
                  <button class="text-sm text-red-600 hover:text-red-700">
                    제거
                  </button>
                </div>
              </div>
              <div v-if="waitlistParticipants.length === 0" class="text-center text-gray-500 py-8">
                대기자가 없습니다
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- 드로어 오버레이 -->
      <Transition
        enter-active-class="transition ease-out duration-300"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition ease-in duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="isDrawerOpen"
          class="fixed inset-0 bg-black/50 z-40"
          @click="closeDrawer"
        />
      </Transition>
    </Teleport>
  </div>
</template>
