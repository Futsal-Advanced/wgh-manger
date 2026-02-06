<script setup lang="ts">
import type { Team } from '~/types';

const route = useRoute();
const teamId = Number(route.params.id);

const { isAdmin } = useAuth();
const { branches, loadBranches, getTeamCoaches, assignCoachToTeam, teams, loadTeams, getBranchName } = useBranches();
const { staffList, coachStaff, loadStaff } = useStaff();

const team = ref<Team | null>(null);
const coaches = ref<any[]>([]);
const isLoading = ref(true);

// 모달 상태
const showAssignCoachModal = ref(false);
const selectedCoachId = ref<number | null>(null);
const isAssigning = ref(false);

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }

  try {
    await loadBranches();
    await loadTeams();
    await loadStaff({ size: 100 }); // 코치 목록 로드
    // 팀 정보 찾기
    team.value = teams.value.find((t) => t.id === teamId) || null;

    // 코치 목록 조회
    coaches.value = await getTeamCoaches(teamId);
  } catch (error) {
    console.error('Failed to load team:', error);
  } finally {
    isLoading.value = false;
  }
});

// 소속 지점 정보
const branch = computed(() => {
  if (!team.value?.branchId) return null;
  return branches.find((b) => b.id === team.value!.branchId);
});

// 배정되지 않은 코치 목록
const availableCoaches = computed(() => {
  const assignedCoachIds = coaches.value.map((c) => c.userId);
  return coachStaff.value.filter((coach) => !assignedCoachIds.includes(coach.id));
});

// 코치 배정 모달 열기
const openAssignCoachModal = () => {
  selectedCoachId.value = null;
  showAssignCoachModal.value = true;
};

// 코치 배정
const handleAssignCoach = async () => {
  if (!selectedCoachId.value) {
    alert('코치를 선택해주세요.');
    return;
  }

  if (isAssigning.value) return;

  try {
    isAssigning.value = true;
    await assignCoachToTeam(selectedCoachId.value, teamId);

    // 코치 목록 새로고침
    coaches.value = await getTeamCoaches(teamId);

    showAssignCoachModal.value = false;
    alert('코치가 배정되었습니다.');
  } catch (error) {
    console.error('Failed to assign coach:', error);
    alert('코치 배정 중 오류가 발생했습니다.');
  } finally {
    isAssigning.value = false;
  }
};

// 날짜 포맷
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Role 텍스트
const getRoleText = (role: string) => {
  const roleMap: Record<string, string> = {
    ADMIN: '관리자',
    COACH: '코치',
    MEMBER: '회원',
  };
  return roleMap[role] || role;
};

// 포지션 텍스트
const getPositionText = (position?: string) => {
  if (!position) return '-';
  const positionMap: Record<string, string> = {
    FIXO: '픽소',
    ALA: '알라',
    PIVO: '피보',
  };
  return positionMap[position] || position;
};
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink to="/org" class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700">
      <IconBase name="chevron-left" class="w-5 h-5" />
      지점 관리
    </NuxtLink>

    <!-- 로딩 -->
    <div v-if="isLoading" class="card p-8 text-center">
      <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
      <p class="text-gray-500 mt-4">로딩 중...</p>
    </div>

    <!-- 팀 정보 -->
    <div v-else-if="team" class="space-y-6">
      <!-- 헤더 -->
      <div class="card p-6">
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center">
              <IconBase name="users" class="w-8 h-8 text-green-600" />
            </div>
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ team.name }}</h1>
              <p class="text-gray-500 mt-1">{{ getBranchName(team.branchId || 0) }}</p>
              <p class="text-sm text-gray-400 mt-1">생성일: {{ formatDate(team.createdAt) }}</p>
            </div>
          </div>
          <button class="btn btn-outline">팀 정보 수정</button>
        </div>

        <!-- 통계 -->
        <div class="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">{{ coaches.length }}</p>
            <p class="text-sm text-gray-500 mt-1">담당 코치</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">{{ team.memberCount || 0 }}</p>
            <p class="text-sm text-gray-500 mt-1">팀 회원</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">0</p>
            <p class="text-sm text-gray-500 mt-1">예정 수업</p>
          </div>
        </div>
      </div>

      <!-- 담당 코치 -->
      <div class="card">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">담당 코치</h2>
          <button class="btn btn-primary flex items-center gap-2" @click="openAssignCoachModal">
            <IconBase name="plus" class="w-4 h-4" />
            코치 배정
          </button>
        </div>
        <div class="divide-y divide-gray-100">
          <div v-for="coach in coaches" :key="coach.id" class="p-4 hover:bg-gray-50">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span class="text-blue-700 font-medium">
                    {{ coach.userName?.charAt(0) || 'C' }}
                  </span>
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="font-medium text-gray-900">{{ coach.userName }}</p>
                    <span class="badge badge-blue">{{ getRoleText(coach.role) }}</span>
                  </div>
                  <p class="text-sm text-gray-500">{{ getPositionText(coach.position) }} · 등번호 {{ coach.uniformNumber || '-' }}</p>
                </div>
              </div>
              <div class="text-right text-sm text-gray-500">
                <p>{{ coach.status === 'APPROVED' ? '승인됨' : coach.status }}</p>
                <p class="text-xs">{{ formatDate(coach.joinedAt) }}</p>
              </div>
            </div>
          </div>

          <div v-if="coaches.length === 0" class="p-8 text-center text-gray-500">배정된 코치가 없습니다</div>
        </div>
      </div>

      <!-- 팀 회원 -->
      <div class="card">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">팀 회원</h2>
          <button class="btn btn-primary flex items-center gap-2">
            <IconBase name="plus" class="w-4 h-4" />
            회원 추가
          </button>
        </div>
        <div class="p-8 text-center text-gray-500">회원 목록 API 연동 예정</div>
      </div>

      <!-- 수업 일정 -->
      <div class="card">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 class="font-semibold text-gray-900">수업 일정</h2>
          <button class="btn btn-primary flex items-center gap-2">
            <IconBase name="plus" class="w-4 h-4" />
            수업 생성
          </button>
        </div>
        <div class="p-8 text-center text-gray-500">수업 일정 API 연동 예정</div>
      </div>
    </div>

    <!-- 팀 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">팀 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/org" class="btn btn-primary mt-4"> 지점 관리로 </NuxtLink>
    </div>

    <!-- 코치 배정 모달 -->
    <div
      v-if="showAssignCoachModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showAssignCoachModal = false"
    >
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">코치 배정</h3>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2"> 배정할 코치를 선택하세요 </label>

            <!-- 코치 목록 -->
            <div class="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-2">
              <button
                v-for="coach in availableCoaches"
                :key="coach.id"
                class="w-full p-3 text-left rounded-lg transition-colors border-2"
                :class="selectedCoachId === coach.id ? 'border-primary-500 bg-primary-50' : 'border-transparent hover:bg-gray-50'"
                @click="selectedCoachId = coach.id"
              >
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span class="text-blue-700 font-medium">
                      {{ coach.name?.charAt(0) || 'C' }}
                    </span>
                  </div>
                  <div>
                    <p class="font-medium text-gray-900">{{ coach.name }}</p>
                    <p class="text-sm text-gray-500">{{ getRoleText(coach.role) }}</p>
                  </div>
                </div>
              </button>

              <div v-if="availableCoaches.length === 0" class="p-4 text-center text-gray-500">배정 가능한 코치가 없습니다</div>
            </div>
          </div>

          <div class="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
            <p>💡 코치를 배정하면 자동으로 승인(APPROVED) 상태로 팀에 추가됩니다.</p>
          </div>
        </div>

        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!selectedCoachId || isAssigning" @click="handleAssignCoach">
            {{ isAssigning ? '배정 중...' : '배정' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isAssigning" @click="showAssignCoachModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
