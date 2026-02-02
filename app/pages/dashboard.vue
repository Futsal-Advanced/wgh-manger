<script setup lang="ts">
const { user, isAdmin } = useAuth()
const { activeBranches, activeTeams, loadBranches, loadTeams } = useBranches()
const { classes, loadClasses } = useClasses()
const { members, lowCreditMembers, noCreditMembers, loadMembers } = useMembers()

onMounted(async () => {
  await Promise.all([
    loadBranches(),
    loadTeams(),
    loadClasses(),
    loadMembers(),
  ])
})

// 오늘 수업
const todayClasses = computed(() => {
  const today = new Date().toISOString().split('T')[0]
  return classes.value.filter(c => c.startTime.split('T')[0] === today)
})

// 통계 카드 데이터
const stats = computed(() => [
  {
    label: '오늘 수업',
    value: todayClasses.value.length,
    icon: 'calendar',
    color: 'blue',
  },
  {
    label: '전체 회원',
    value: members.value.length,
    icon: 'users',
    color: 'green',
  },
  {
    label: '수강권 부족',
    value: lowCreditMembers.value.length,
    icon: 'alert-circle',
    color: 'yellow',
  },
  {
    label: '수강권 없음',
    value: noCreditMembers.value.length,
    icon: 'alert-circle',
    color: 'red',
  },
])

const colorClasses: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-green-600',
  yellow: 'bg-yellow-50 text-yellow-600',
  red: 'bg-red-50 text-red-600',
}

// 시간 포맷
const formatTime = (iso: string) => {
  const date = new Date(iso)
  return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div class="space-y-6">
    <!-- 환영 메시지 -->
    <div>
      <h1 class="text-2xl font-bold text-gray-900">
        안녕하세요, {{ user?.name }}님
      </h1>
      <p class="text-gray-500 mt-1">
        오늘도 좋은 하루 되세요
      </p>
    </div>

    <!-- 통계 카드 -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="card p-4"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-lg flex items-center justify-center"
            :class="colorClasses[stat.color]"
          >
            <IconBase :name="stat.icon" class="w-5 h-5" />
          </div>
          <div>
            <p class="text-2xl font-bold text-gray-900">{{ stat.value }}</p>
            <p class="text-sm text-gray-500">{{ stat.label }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <!-- 오늘의 수업 -->
      <div class="card">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">오늘의 수업</h2>
          <NuxtLink to="/classes" class="text-sm text-primary-600 hover:text-primary-700">
            전체보기
          </NuxtLink>
        </div>
        <div class="divide-y divide-gray-100">
          <div
            v-for="cls in todayClasses.slice(0, 5)"
            :key="cls.id"
            class="p-4 hover:bg-gray-50"
          >
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-gray-900">{{ cls.title }}</p>
                <p class="text-sm text-gray-500 mt-0.5">
                  {{ formatTime(cls.startTime) }} - {{ formatTime(cls.endTime) }}
                </p>
              </div>
              <div class="text-right">
                <span
                  class="badge"
                  :class="cls.type === 'team' ? 'badge-blue' : 'badge-green'"
                >
                  {{ cls.type === 'team' ? '팀수업' : '전체수업' }}
                </span>
                <p class="text-sm text-gray-500 mt-1">
                  {{ cls.currentCount }}/{{ cls.maxCapacity }}명
                </p>
              </div>
            </div>
          </div>
          <div v-if="todayClasses.length === 0" class="p-8 text-center text-gray-500">
            오늘 예정된 수업이 없습니다
          </div>
        </div>
      </div>

      <!-- 수강권 부족 회원 -->
      <div class="card">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">수강권 주의 회원</h2>
          <NuxtLink to="/members" class="text-sm text-primary-600 hover:text-primary-700">
            전체보기
          </NuxtLink>
        </div>
        <div class="divide-y divide-gray-100">
          <div
            v-for="member in [...noCreditMembers, ...lowCreditMembers].slice(0, 5)"
            :key="member.id"
            class="p-4 hover:bg-gray-50"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <span class="text-gray-600 font-medium">
                    {{ member.name.charAt(0) }}
                  </span>
                </div>
                <div>
                  <p class="font-medium text-gray-900">{{ member.name }}</p>
                  <p class="text-sm text-gray-500">{{ member.teamId ? '팀 배정됨' : '팀 미배정' }}</p>
                </div>
              </div>
              <span
                class="badge"
                :class="member.remainingCredits === 0 ? 'badge-red' : 'badge-yellow'"
              >
                {{ member.remainingCredits }}회 남음
              </span>
            </div>
          </div>
          <div
            v-if="noCreditMembers.length === 0 && lowCreditMembers.length === 0"
            class="p-8 text-center text-gray-500"
          >
            수강권 주의 회원이 없습니다
          </div>
        </div>
      </div>
    </div>

    <!-- Admin 전용: 지점/팀 현황 -->
    <div v-if="isAdmin" class="card">
      <div class="p-4 border-b border-gray-100">
        <h2 class="font-semibold text-gray-900">지점별 현황</h2>
      </div>
      <div class="p-4">
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="branch in activeBranches"
            :key="branch.id"
            class="p-4 bg-gray-50 rounded-lg"
          >
            <h3 class="font-medium text-gray-900">{{ branch.name }}</h3>
            <div class="mt-2 space-y-1 text-sm text-gray-600">
              <p>팀: {{ activeTeams.filter(t => t.branchId === branch.id).length }}개</p>
              <p>회원: {{ members.filter(m => m.branchId === branch.id).length }}명</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
