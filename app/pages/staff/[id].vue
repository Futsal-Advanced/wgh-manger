<script setup lang="ts">
import type { UserRole, User } from '~/types';

const route = useRoute();
const router = useRouter();
const staffId = Number(route.params.id);

const { isAdmin } = useAuth();
const { getStaffById, updateStaffRole, assignCoachToTeam, removeCoachFromTeam, activateStaff, deactivateStaff } = useStaff();
const { teams, loadTeams, getBranchName } = useBranches();

const staffMember = ref<User | null>(null);
const isLoading = ref(true);
const isSaving = ref(false);

// 편집 모드
const isEditRoleMode = ref(false);
const isEditTeamMode = ref(false);
const editForm = ref({
  role: '' as UserRole,
  teamIds: [] as number[],
});

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }

  try {
    await loadTeams();

    // GET /api/v1/users API로 스텝 정보 조회
    staffMember.value = await getStaffById(staffId);

    // 편집 폼 초기화 (teamUsers 사용)
    editForm.value.role = staffMember.value.role;
    editForm.value.teamIds = staffMember.value.teamUsers?.map((t) => t.teamId) || [];
  } catch (error) {
    console.error('Failed to load staff:', error);
    alert('스텝 정보를 불러오는데 실패했습니다.');
    await router.push('/staff');
  } finally {
    isLoading.value = false;
  }
});

// 날짜 포맷
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Role 텍스트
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

// 역할 편집 모드 토글
const toggleEditRoleMode = () => {
  if (!staffMember.value) return;

  if (isEditRoleMode.value) {
    // 취소 시 폼 초기화
    editForm.value.role = staffMember.value.role;
  }
  isEditRoleMode.value = !isEditRoleMode.value;
};

// 팀 편집 모드 토글
const toggleEditTeamMode = () => {
  if (!staffMember.value) return;

  if (isEditTeamMode.value) {
    // 취소 시 폼 초기화
    editForm.value.teamIds = staffMember.value.teamUsers?.map((t) => t.teamId) || [];
  }
  isEditTeamMode.value = !isEditTeamMode.value;
};

// 팀 선택 토글
const toggleTeam = (teamId: number) => {
  const index = editForm.value.teamIds.indexOf(teamId);
  if (index > -1) {
    editForm.value.teamIds.splice(index, 1);
  } else {
    editForm.value.teamIds.push(teamId);
  }
};

// 역할 저장
const handleSaveRole = async () => {
  if (!staffMember.value || isSaving.value) return;

  try {
    isSaving.value = true;

    // Role 변경
    if (editForm.value.role !== staffMember.value.role) {
      await updateStaffRole(staffId, editForm.value.role);

      // 스태프 정보 새로고침 (GET /api/v1/users API로 조회)
      staffMember.value = await getStaffById(staffId);
    }

    isEditRoleMode.value = false;
    alert('역할이 저장되었습니다.');
  } catch (error) {
    alert('역할 저장 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 팀 배정 저장
const handleSaveTeams = async () => {
  if (!staffMember.value || isSaving.value) return;

  try {
    isSaving.value = true;

    // 현재 배정된 팀 ID 목록
    const currentTeamIds = staffMember.value.teamUsers?.map((t) => t.teamId) || [];
    const newTeamIds = editForm.value.teamIds;

    // 추가할 팀 (새로 선택된 팀)
    const teamsToAdd = newTeamIds.filter((id) => !currentTeamIds.includes(id));

    // 제거할 팀 (체크 해제된 팀)
    const teamsToRemove = currentTeamIds.filter((id) => !newTeamIds.includes(id));

    // 변경사항 확인
    if (teamsToAdd.length === 0 && teamsToRemove.length === 0) {
      alert('변경된 내용이 없습니다.');
      isEditTeamMode.value = false;
      return;
    }

    // 팀 추가 (각 팀마다 개별 API 호출)
    for (const teamId of teamsToAdd) {
      try {
        await assignCoachToTeam(staffId, teamId);
      } catch (error) {
        console.error(`Failed to assign team ${teamId}:`, error);
        alert(`팀 배정 중 오류가 발생했습니다. (팀 ID: ${teamId})`);
        return;
      }
    }

    // 팀 제거 (각 팀마다 개별 API 호출)
    for (const teamId of teamsToRemove) {
      try {
        await removeCoachFromTeam(staffId, teamId);
      } catch (error) {
        console.error(`Failed to remove team ${teamId}:`, error);
        alert(`팀 제거 중 오류가 발생했습니다. (팀 ID: ${teamId})`);
        return;
      }
    }

    // 스태프 정보 새로고침 (GET /api/v1/users API로 조회)
    staffMember.value = await getStaffById(staffId);

    // 편집 폼도 업데이트
    editForm.value.teamIds = staffMember.value.teamUsers?.map((t) => t.teamId) || [];

    isEditTeamMode.value = false;
    alert('팀 배정이 저장되었습니다.');
  } catch (error) {
    console.error('팀 배정 저장 실패:', error);
    alert('팀 배정 저장 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 활성화/비활성화
const handleToggleStatus = async () => {
  if (!staffMember.value || isSaving.value) return;

  const action = staffMember.value.isActive ? '비활성화' : '활성화';
  if (!confirm(`${staffMember.value.name}님을 ${action}하시겠습니까?`)) return;

  try {
    isSaving.value = true;
    if (staffMember.value.isActive) {
      await deactivateStaff(staffId);
    } else {
      await activateStaff(staffId);
    }

    // 스태프 정보 새로고침 (GET /api/v1/users API로 조회)
    staffMember.value = await getStaffById(staffId);
    alert(`${action}되었습니다.`);
  } catch (error) {
    alert(`${action} 처리 중 오류가 발생했습니다.`);
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink to="/staff" class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700">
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
                  <span class="badge" :class="staffMember.isActive ? 'badge-green' : 'badge-gray'">
                    {{ staffMember.isActive ? '활성' : '비활성' }}
                  </span>
                </div>
                <p class="text-sm text-gray-500 mt-1">카카오 ID: {{ staffMember.kakaoId }}</p>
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
            <button v-if="!isEditTeamMode" class="text-sm text-primary-600 hover:text-primary-700" @click="toggleEditTeamMode">수정</button>
          </div>

          <div v-if="!isEditTeamMode">
            <div v-if="staffMember.teamUsers && staffMember.teamUsers.length > 0" class="flex flex-wrap gap-2">
              <span v-for="team in staffMember.teamUsers" :key="team.id" class="badge badge-blue"> {{ team.branchName }} - {{ team.teamName }} </span>
            </div>
            <p v-else class="text-gray-500">팀 미배정</p>
          </div>

          <div v-else>
            <div class="space-y-2 mb-4">
              <label
                v-for="team in teams"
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
                <span class="ml-3 font-medium text-gray-900">{{ getBranchName(team.branchId) }} - {{ team.name }}</span>
                <span class="ml-auto text-sm text-gray-500">{{ team.memberCount }}명</span>
              </label>
            </div>

            <div class="flex gap-2 pt-4 border-t border-gray-100">
              <button class="btn btn-primary flex-1" :disabled="isSaving" @click="handleSaveTeams">
                {{ isSaving ? '저장 중...' : '팀 배정 저장' }}
              </button>
              <button class="btn btn-outline flex-1" :disabled="isSaving" @click="toggleEditTeamMode">취소</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 권한 관리 -->
      <div class="space-y-6">
        <!-- Role 수정 -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-gray-900">역할 권한</h2>
            <button v-if="!isEditRoleMode" class="text-sm text-primary-600 hover:text-primary-700" @click="toggleEditRoleMode">수정</button>
          </div>

          <div v-if="!isEditRoleMode" class="space-y-2">
            <p class="text-sm text-gray-600">현재 역할</p>
            <span class="badge inline-flex" :class="getRoleBadgeClass(staffMember.role)">
              {{ getRoleText(staffMember.role) }}
            </span>
          </div>

          <div v-else>
            <div class="space-y-2 mb-4">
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
                * ADMIN: 모든 관리 기능 접근<br />
                * COACH: 코칭 기능 접근<br />
                * PENDING: 승인 대기 상태
              </p>
            </div>

            <div class="flex gap-2 pt-4 border-t border-gray-100">
              <button class="btn btn-primary flex-1" :disabled="isSaving" @click="handleSaveRole">
                {{ isSaving ? '저장 중...' : '역할 저장' }}
              </button>
              <button class="btn btn-outline flex-1" :disabled="isSaving" @click="toggleEditRoleMode">취소</button>
            </div>
          </div>
        </div>

        <!-- 상태 관리 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">상태 관리</h2>
          <button
            class="btn w-full"
            :class="staffMember.isActive ? 'btn-outline text-red-600 border-red-300 hover:bg-red-50' : 'btn-primary'"
            :disabled="isSaving"
            @click="handleToggleStatus"
          >
            {{ staffMember.isActive ? '비활성화' : '활성화' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 스텝 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">스텝 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/staff" class="btn btn-primary mt-4"> 스텝 목록으로 </NuxtLink>
    </div>
  </div>
</template>
