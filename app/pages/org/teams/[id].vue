<script setup lang="ts">
import type { Team, Position } from '~/types';

const route = useRoute();
const teamId = Number(route.params.id);

const { isAdmin } = useAuth();
const { branches, loadBranches, getTeamCoaches, teams, loadTeams, getBranchName, updateTeam } = useBranches();
const { staffList, coachStaff, loadStaff, assignCoachToTeam } = useStaff();
const { members, loadMembers, createMember, assignMemberToTeam } = useMembers();

const team = ref<Team | null>(null);
const coaches = ref<any[]>([]);
const teamMembers = ref<any[]>([]);
const isLoading = ref(true);

// 모달 상태
const showAssignCoachModal = ref(false);
const selectedCoachId = ref<number | null>(null);
const isAssigning = ref(false);

// 팀 수정 모달
const showEditTeamModal = ref(false);
const isSavingTeam = ref(false);
const teamForm = ref({
  name: '',
  branchId: 0,
  defaultStartAt: '',
  defaultEndAt: '',
  defaultDOW: 1,
});

// 회원 추가 모달
const showAddMemberModal = ref(false);
const addMemberMode = ref<'existing' | 'new'>('existing');
const selectedMemberId = ref<number | null>(null);
const isSavingMember = ref(false);

// 새 회원 폼
const newMemberForm = ref({
  name: '',
  uniformNumber: undefined as number | undefined,
  position: null as Position | null,
});

// 팀 회원 목록 로드
const loadTeamMembers = async () => {
  try {
    const { api } = useApi();
    const { data } = await api.get('/api/team/member', {
      params: {
        teamId,
        status: 'APPROVED', // 승인된 회원만 조회
      },
    });
    teamMembers.value = data.items;
  } catch (error) {
    console.error('Failed to load team members:', error);
    throw error;
  }
};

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
    await loadMembers({ size: 100 }); // 회원 목록 로드
    // 팀 정보 찾기
    team.value = teams.value.find((t) => t.id === teamId) || null;

    // 코치 목록 조회
    coaches.value = await getTeamCoaches(teamId);

    // 팀 회원 목록 조회
    await loadTeamMembers();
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
    await assignCoachToTeam(selectedCoachId.value, [teamId]);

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

// 팀 수정 모달 열기
const openEditTeamModal = () => {
  if (!team.value) return;

  teamForm.value = {
    name: team.value.name,
    branchId: team.value.branchId,
    defaultStartAt: team.value.defaultStartAt || '',
    defaultEndAt: team.value.defaultEndAt || '',
    defaultDOW: team.value.defaultDOW || 1,
  };
  showEditTeamModal.value = true;
};

// 팀 정보 저장
const handleSaveTeam = async () => {
  if (!team.value || isSavingTeam.value) return;

  try {
    isSavingTeam.value = true;
    await updateTeam(team.value.id, teamForm.value);

    // 팀 목록 새로고침
    await loadTeams();

    // 로컬 팀 정보 업데이트
    team.value = teams.value.find((t) => t.id === teamId) || null;

    showEditTeamModal.value = false;
    alert('팀 정보가 수정되었습니다.');
  } catch (error) {
    console.error('Failed to update team:', error);
    alert('팀 정보 수정 중 오류가 발생했습니다.');
  } finally {
    isSavingTeam.value = false;
  }
};

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  FIXO: '픽소',
  ALA: '알라',
  PIVO: '피보',
};

// 팀에 미배정된 회원 목록 (기존 회원 배정용)
const availableMembers = computed(() => {
  // 현재 팀에 이미 배정된 회원 ID 목록
  const assignedMemberIds = teamMembers.value.map((m) => m.userId);
  // 배정되지 않은 회원만 필터링
  return members.value.filter((member) => !assignedMemberIds.includes(member.id));
});

// 회원 추가 모달 열기
const openAddMemberModal = () => {
  addMemberMode.value = 'existing';
  selectedMemberId.value = null;
  newMemberForm.value = {
    name: '',
    uniformNumber: undefined,
    position: null,
  };
  showAddMemberModal.value = true;
};

// 기존 회원 배정
const handleAssignExistingMember = async () => {
  if (!selectedMemberId.value) {
    alert('회원을 선택해주세요.');
    return;
  }

  if (isSavingMember.value) return;

  try {
    isSavingMember.value = true;
    await assignMemberToTeam(selectedMemberId.value, teamId);
    showAddMemberModal.value = false;

    // 팀 회원 목록 새로고침
    await loadTeamMembers();

    alert('회원이 배정되었습니다.');
  } catch (error) {
    console.error('Failed to assign member:', error);
    alert('회원 배정 중 오류가 발생했습니다.');
  } finally {
    isSavingMember.value = false;
  }
};

// 새 회원 생성 및 배정
const handleCreateAndAssignMember = async () => {
  if (!newMemberForm.value.name.trim()) {
    alert('이름을 입력해주세요.');
    return;
  }

  if (isSavingMember.value) return;

  try {
    isSavingMember.value = true;

    // 1. 회원 생성
    const newMember = await createMember({
      name: newMemberForm.value.name,
      uniformNumber: newMemberForm.value.uniformNumber,
      position: newMemberForm.value.position || undefined,
    });

    // 2. 팀에 배정
    await assignMemberToTeam(newMember.id, teamId);

    showAddMemberModal.value = false;

    // 팀 회원 목록 새로고침
    await loadTeamMembers();

    alert('회원이 생성되고 팀에 배정되었습니다.');
  } catch (error) {
    console.error('Failed to create and assign member:', error);
    alert('회원 생성 및 배정 중 오류가 발생했습니다.');
  } finally {
    isSavingMember.value = false;
  }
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
          <button class="btn btn-outline" @click="openEditTeamModal">팀 정보 수정</button>
        </div>

        <!-- 통계 -->
        <div class="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">{{ coaches.length }}</p>
            <p class="text-sm text-gray-500 mt-1">담당 코치</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">{{ teamMembers.length }}</p>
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
          <button class="btn btn-primary flex items-center gap-2" @click="openAddMemberModal">
            <IconBase name="plus" class="w-4 h-4" />
            회원 추가
          </button>
        </div>
        <div class="divide-y divide-gray-100">
          <div v-for="member in teamMembers" :key="member.id" class="p-4 hover:bg-gray-50">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <span class="text-gray-700 font-medium">
                    {{ member.userName?.charAt(0) || 'M' }}
                  </span>
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="font-medium text-gray-900">{{ member.userName }}</p>
                    <span v-if="member.uniformNumber" class="text-sm text-gray-500">
                      #{{ member.uniformNumber }}
                    </span>
                    <span v-if="member.position" class="badge badge-gray text-xs">
                      {{ getPositionText(member.position) }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-500">{{ formatDate(member.joinedAt) }} 가입</p>
                </div>
              </div>
              <div class="text-right">
                <NuxtLink
                  :to="`/members/${member.userId}`"
                  class="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  상세
                </NuxtLink>
              </div>
            </div>
          </div>

          <div v-if="teamMembers.length === 0" class="p-8 text-center text-gray-500">배정된 회원이 없습니다</div>
        </div>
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

    <!-- 회원 추가 모달 -->
    <div
      v-if="showAddMemberModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showAddMemberModal = false"
    >
      <div class="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">회원 추가</h3>

        <!-- 모드 선택 탭 -->
        <div class="flex gap-2 mb-4 p-1 bg-gray-100 rounded-lg">
          <button
            class="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors"
            :class="addMemberMode === 'existing' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'"
            @click="addMemberMode = 'existing'"
          >
            기존 회원 배정
          </button>
          <button
            class="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors"
            :class="addMemberMode === 'new' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'"
            @click="addMemberMode = 'new'"
          >
            새 회원 생성
          </button>
        </div>

        <!-- 기존 회원 배정 -->
        <div v-if="addMemberMode === 'existing'" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2"> 배정할 회원을 선택하세요 </label>

            <!-- 회원 목록 -->
            <div class="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-2">
              <button
                v-for="member in availableMembers"
                :key="member.id"
                class="w-full p-3 text-left rounded-lg transition-colors border-2"
                :class="selectedMemberId === member.id ? 'border-primary-500 bg-primary-50' : 'border-transparent hover:bg-gray-50'"
                @click="selectedMemberId = member.id"
              >
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <span class="text-gray-700 font-medium">
                      {{ member.name?.charAt(0) || 'M' }}
                    </span>
                  </div>
                  <div>
                    <p class="font-medium text-gray-900">{{ member.name }}</p>
                    <p class="text-sm text-gray-500">
                      {{ member.uniformNumber ? `등번호 ${member.uniformNumber}` : '등번호 없음' }}
                      {{ member.position ? ` · ${positionLabels[member.position]}` : '' }}
                    </p>
                  </div>
                </div>
              </button>

              <div v-if="availableMembers.length === 0" class="p-4 text-center text-gray-500">배정 가능한 회원이 없습니다</div>
            </div>
          </div>

          <div class="flex gap-2 mt-6">
            <button
              class="btn btn-primary flex-1"
              :disabled="!selectedMemberId || isSavingMember"
              @click="handleAssignExistingMember"
            >
              {{ isSavingMember ? '배정 중...' : '배정' }}
            </button>
            <button class="btn btn-outline flex-1" :disabled="isSavingMember" @click="showAddMemberModal = false">취소</button>
          </div>
        </div>

        <!-- 새 회원 생성 -->
        <div v-else class="space-y-4">
          <!-- 이름 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              이름 <span class="text-red-500">*</span>
            </label>
            <input
              v-model="newMemberForm.name"
              type="text"
              placeholder="이름을 입력하세요"
              class="input"
            />
          </div>

          <!-- 등번호 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              등번호
            </label>
            <input
              v-model.number="newMemberForm.uniformNumber"
              type="number"
              placeholder="등번호를 입력하세요"
              class="input"
            />
          </div>

          <!-- 포지션 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              포지션
            </label>
            <select v-model="newMemberForm.position" class="input">
              <option :value="null">선택 안 함</option>
              <option v-for="(label, key) in positionLabels" :key="key" :value="key">
                {{ label }}
              </option>
            </select>
          </div>

          <div class="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
            <p>💡 회원을 생성하고 자동으로 이 팀에 배정됩니다.</p>
          </div>

          <div class="flex gap-2 mt-6">
            <button
              class="btn btn-primary flex-1"
              :disabled="!newMemberForm.name.trim() || isSavingMember"
              @click="handleCreateAndAssignMember"
            >
              {{ isSavingMember ? '생성 중...' : '생성 및 배정' }}
            </button>
            <button class="btn btn-outline flex-1" :disabled="isSavingMember" @click="showAddMemberModal = false">취소</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 팀 정보 수정 모달 -->
    <div
      v-if="showEditTeamModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showEditTeamModal = false"
    >
      <div class="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">팀 정보 수정</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 팀명 <span class="text-red-500">*</span> </label>
            <input
              v-model="teamForm.name"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="A팀"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 소속 지점 </label>
            <input
              :value="getBranchName(teamForm.branchId)"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
              disabled
            />
            <p class="text-xs text-gray-500 mt-1">지점은 변경할 수 없습니다.</p>
          </div>

          <!-- 기본 수업 정보 -->
          <div class="pt-4 border-t border-gray-200">
            <h4 class="text-sm font-medium text-gray-700 mb-3">기본 수업 설정</h4>

            <div class="space-y-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1"> 기본 요일 </label>
                <select
                  v-model.number="teamForm.defaultDOW"
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option :value="1">월요일</option>
                  <option :value="2">화요일</option>
                  <option :value="3">수요일</option>
                  <option :value="4">목요일</option>
                  <option :value="5">금요일</option>
                  <option :value="6">토요일</option>
                  <option :value="0">일요일</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1"> 시작 시간 </label>
                  <input
                    v-model="teamForm.defaultStartAt"
                    type="time"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1"> 종료 시간 </label>
                  <input
                    v-model="teamForm.defaultEndAt"
                    type="time"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div class="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                💡 기본 수업 정보는 새 수업 생성 시 자동으로 적용됩니다.
              </div>
            </div>
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!teamForm.name || isSavingTeam" @click="handleSaveTeam">
            {{ isSavingTeam ? '저장 중...' : '저장' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSavingTeam" @click="showEditTeamModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
