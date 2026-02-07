<script setup lang="ts">
const { user, isAdmin } = useAuth();
const { activeBranches, activeTeams, loadBranches, loadTeams } = useBranches();
const { lessons, loadLessons, todayLessons, isLoading: lessonsLoading } = useLessons();
const { members, noTeamMembers, loadMembers } = useMembers();
const { loadStaff, pendingStaff, coachStaff } = useStaff();

onMounted(async () => {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  await Promise.all([loadBranches(), loadTeams(), loadLessons({ yearMonth }), loadMembers(), isAdmin.value ? loadStaff() : Promise.resolve()]);
});

// 통계 카드 데이터
const stats = computed(() => {
  const baseStats = [
    {
      label: '오늘 수업',
      value: todayLessons.value.length,
      icon: 'calendar',
      color: 'blue',
    },
    {
      label: '전체 회원',
      value: members.value.length,
      icon: 'users',
      color: 'green',
    },
  ];

  if (isAdmin.value) {
    baseStats.push(
      {
        label: '코칭스텝',
        value: coachStaff.value.length,
        icon: 'award',
        color: 'yellow',
      },
      {
        label: '팀 미배정 회원',
        value: noTeamMembers.value.length,
        icon: 'alert-circle',
        color: 'red',
      },
    );
  }

  return baseStats;
});

const colorClasses: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-green-600',
  yellow: 'bg-yellow-50 text-yellow-600',
  red: 'bg-red-50 text-red-600',
};

// 시간 포맷
const formatTime = (iso: string) => {
  const date = new Date(iso);
  return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
};

// 지점별 회원 수
const getMemberCountByBranch = (branchId: number) => {
  return members.value.filter((m) => m.teamUsers?.some((tu) => activeTeams.value.find((t) => t.id === tu.teamId)?.branchId === branchId)).length;
};

// 지점별 오늘 수업 수
const getTodayLessonCountByBranch = (branchId: number) => {
  return todayLessons.value.filter((lesson) => {
    const team = activeTeams.value.find((t) => t.id === lesson.teamId);
    return team?.branchId === branchId;
  }).length;
};
</script>

<template>
  <div class="space-y-6">
    <!-- 환영 메시지 -->
    <div>
      <h1 class="text-2xl font-bold text-gray-900">안녕하세요, {{ user?.name }}님</h1>
      <p class="text-gray-500 mt-1">{{ isAdmin ? '관리자' : '코치' }}로 로그인되어 있습니다</p>
    </div>

    <!-- 통계 카드 -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="stat in stats" :key="stat.label" class="card p-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg flex items-center justify-center" :class="colorClasses[stat.color]">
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
          <NuxtLink to="/lessons" class="text-sm text-primary-600 hover:text-primary-700"> 전체보기 </NuxtLink>
        </div>
        <div class="divide-y divide-gray-100">
          <div v-for="lesson in todayLessons.slice(0, 5)" :key="lesson.id" class="p-4 hover:bg-gray-50">
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-gray-900">{{ lesson.title }}</p>
                <p class="text-sm text-gray-500 mt-0.5">{{ formatTime(lesson.startAt) }} - {{ formatTime(lesson.endAt) }}</p>
              </div>
              <div class="text-right">
                <span class="badge" :class="lesson.type === 'TEAM_LESSON' ? 'badge-blue' : 'badge-green'">
                  {{ lesson.type === 'TEAM_LESSON' ? '팀수업' : '전체수업' }}
                </span>
                <p class="text-sm text-gray-500 mt-1">{{ lesson.enrolledCount }}/{{ lesson.capacity }}명</p>
              </div>
            </div>
          </div>
          <div v-if="todayLessons.length === 0" class="p-8 text-center text-gray-500">오늘 예정된 수업이 없습니다</div>
        </div>
      </div>

      <!-- Admin 전용: 승인 대기 스텝 알림 -->
      <div v-if="isAdmin && pendingStaff.length > 0" class="card border-l-4 border-yellow-400">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">승인 대기 스텝</h2>
          <NuxtLink to="/staff" class="text-sm text-primary-600 hover:text-primary-700"> 관리하기 </NuxtLink>
        </div>
        <div class="p-4">
          <div class="flex items-center gap-3 text-yellow-700 bg-yellow-50 p-3 rounded-lg">
            <IconBase name="alert-triangle" class="w-5 h-5" />
            <p class="text-sm">{{ pendingStaff.length }}명의 스텝이 승인을 기다리고 있습니다</p>
          </div>
          <div class="mt-3 space-y-2">
            <div v-for="staff in pendingStaff.slice(0, 3)" :key="staff.id" class="flex items-center justify-between text-sm">
              <span class="text-gray-700">{{ staff.name }}</span>
              <span class="badge badge-yellow">대기중</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Admin 전용: 팀 미배정 회원 알림 -->
      <div v-if="isAdmin && noTeamMembers.length > 0" class="card border-l-4 border-red-400">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">팀 미배정 회원</h2>
          <NuxtLink to="/members" class="text-sm text-primary-600 hover:text-primary-700"> 관리하기 </NuxtLink>
        </div>
        <div class="p-4">
          <div class="flex items-center gap-3 text-red-700 bg-red-50 p-3 rounded-lg">
            <IconBase name="alert-circle" class="w-5 h-5" />
            <p class="text-sm">{{ noTeamMembers.length }}명의 회원이 팀에 배정되지 않았습니다</p>
          </div>
          <div class="mt-3 space-y-2">
            <div v-for="member in noTeamMembers.slice(0, 3)" :key="member.id" class="flex items-center justify-between text-sm">
              <span class="text-gray-700">{{ member.name }}</span>
              <span class="badge badge-red">미배정</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Coach 전용: 담당 팀 정보 -->
      <div v-if="!isAdmin && user?.teamUsers && user.teamUsers.length > 0" class="card">
        <div class="p-4 border-b border-gray-100">
          <h2 class="font-semibold text-gray-900">담당 팀</h2>
        </div>
        <div class="divide-y divide-gray-100">
          <div v-for="teamUser in user.teamUsers" :key="teamUser.id" class="p-4 hover:bg-gray-50">
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-gray-900">{{ teamUser.teamName }}</p>
                <p class="text-sm text-gray-500 mt-0.5">{{ teamUser.branchName }}</p>
              </div>
              <span class="badge" :class="teamUser.isActive ? 'badge-green' : 'badge-gray'">
                {{ teamUser.isActive ? '활성' : '비활성' }}
              </span>
            </div>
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
          <div v-for="branch in activeBranches" :key="branch.id" class="p-4 bg-gray-50 rounded-lg">
            <h3 class="font-medium text-gray-900">{{ branch.name }}</h3>
            <div class="mt-2 space-y-1 text-sm text-gray-600">
              <p>팀: {{ activeTeams.filter((t) => t.branchId === branch.id).length }}개</p>
              <p>회원: {{ getMemberCountByBranch(branch.id) }}명</p>
              <p>오늘 수업: {{ getTodayLessonCountByBranch(branch.id) }}개</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
