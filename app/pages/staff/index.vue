<script setup lang="ts">
import type { UserRole, Staff } from '~/types';

const { isAdmin } = useAuth();
const { staffList, coachStaff, pendingStaff, loadStaff, pageInfo } = useStaff();
const { branches, teams, loadTeams, getBranchName } = useBranches();

// 로컬 페이지 상태
const currentPage = ref(0);

// 검색 필터
const searchKeyword = ref('');
const searchTeamId = ref<number | null>(null);

// 권한 체크 및 초기 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }
  await loadTeams();
  // COACH와 PENDING을 한 번에 가져오기 (role 필터 없이 전체 조회)
  await loadStaff({
    keyword: searchKeyword.value || undefined,
    teamId: searchTeamId.value || undefined,
    page: 0,
  });
});

// 탭 상태 (코치가 먼저)
const activeTab = ref<'coach' | 'pending'>('coach');

const displayedStaff = computed(() => {
  if (activeTab.value === 'coach') return coachStaff.value;
  return pendingStaff.value;
});

// 날짜 포맷
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// Role 표시 텍스트
const getRoleText = (role: UserRole) => {
  const roleMap: Record<UserRole, string> = {
    ADMIN: '관리자',
    COACH: '코치',
    MEMBER: '회원',
    PENDING: '승인 대기',
  };
  return roleMap[role] || role;
};

// Role 배지 클래스
const getRoleBadgeClass = (role: UserRole) => {
  const classMap: Record<UserRole, string> = {
    ADMIN: 'badge-red',
    COACH: 'badge-blue',
    MEMBER: 'badge-gray',
    PENDING: 'badge-yellow',
  };
  return classMap[role] || 'badge-gray';
};

// 팀 이름 가져오기 (지점-팀 형식)
const getTeamNames = (teamList: Staff['teams']) => {
  if (!teamList || teamList.length === 0) return '팀 미배정';
  return teamList.map((t) => `${getBranchName(t.branchId || 0)} - ${t.name}`).join(', ');
};

// 검색 실행 (COACH와 PENDING을 모두 가져옴)
const handleSearch = async (page = 0) => {
  await loadStaff({
    keyword: searchKeyword.value || undefined,
    teamId: searchTeamId.value || undefined,
    page,
  });
};

// 페이지 변경
const handlePageChange = (page: number) => {
  currentPage.value = page;
  handleSearch(page);
};
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="space-y-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">코칭스텝 관리</h1>
        <p class="text-sm text-gray-500 mt-1">코칭스텝의 권한과 팀 배정을 관리합니다</p>
      </div>

      <!-- 검색 필터 -->
      <div class="card p-4">
        <div class="flex flex-col sm:flex-row gap-3">
          <div class="flex-1">
            <input
              v-model="searchKeyword"
              type="text"
              placeholder="이름으로 검색..."
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              @keyup.enter="handleSearch()"
            />
          </div>
          <div class="sm:w-48">
            <select
              v-model="searchTeamId"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option :value="null">전체 팀</option>
              <option v-for="team in teams" :key="team.id" :value="team.id">
                {{ getBranchName(team.branchId || 0) }} - {{ team.name }}
              </option>
            </select>
          </div>
          <button class="btn btn-primary whitespace-nowrap" @click="handleSearch()">검색</button>
        </div>
      </div>
    </div>

    <!-- 탭 -->
    <div class="card">
      <div class="flex border-b border-gray-200 overflow-x-auto">
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
          :class="activeTab === 'coach' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'coach'"
        >
          코치 ({{ coachStaff.length }})
        </button>
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
          :class="activeTab === 'pending' ? 'border-yellow-600 text-yellow-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'pending'"
        >
          승인 대기 ({{ pendingStaff.length }})
        </button>
      </div>

      <!-- 스텝 목록 -->
      <div class="divide-y divide-gray-100">
        <div v-for="s in displayedStaff" :key="s.id" class="p-4 hover:bg-gray-50 transition-colors">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-4 flex-1">
              <div class="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span class="text-primary-700 font-bold text-lg">
                  {{ s.name.charAt(0) }}
                </span>
              </div>
              <div class="flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <p class="font-medium text-gray-900">{{ s.name }}</p>
                  <span class="badge" :class="getRoleBadgeClass(s.role)">
                    {{ getRoleText(s.role) }}
                  </span>
                </div>
                <p class="text-sm text-gray-500 mt-1">팀: {{ getTeamNames(s.teams) }}</p>
              </div>
            </div>

            <div class="flex items-center gap-3 flex-shrink-0">
              <div class="text-right text-sm text-gray-500">
                <p>가입: {{ formatDate(s.createdAt) }}</p>
              </div>
              <NuxtLink :to="`/staff/${s.id}`" class="btn btn-outline text-sm"> 상세 </NuxtLink>
            </div>
          </div>
        </div>

        <div v-if="displayedStaff.length === 0" class="p-8 text-center text-gray-500">
          <p v-if="activeTab === 'pending'">승인 대기 중인 스텝이 없습니다</p>
          <p v-else>코치가 없습니다</p>
        </div>
      </div>

      <!-- 페이지네이션 -->
      <div v-if="currentPage > 0 || pageInfo.hasNext" class="p-4 border-t border-gray-100">
        <div class="flex items-center justify-center gap-2">
          <button class="btn btn-outline text-sm" :disabled="currentPage === 0" @click="handlePageChange(currentPage - 1)">이전</button>
          <span class="text-sm text-gray-600"> 페이지 {{ currentPage + 1 }} </span>
          <button class="btn btn-outline text-sm" :disabled="!pageInfo.hasNext" @click="handlePageChange(currentPage + 1)">다음</button>
        </div>
      </div>
    </div>
  </div>
</template>
