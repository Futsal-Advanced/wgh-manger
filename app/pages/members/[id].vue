<script setup lang="ts">
import type { Position, User, MakeupTicketGrantRequest, MakeupTicketItem, PageInfo } from '~/types';

const route = useRoute();
const router = useRouter();
const memberId = Number(route.params.id);

const { isAdmin } = useAuth();
const { getMemberById, updateMember, assignToTeam, grantMakeupTickets, getMemberTickets, updateTeamUserStatus, activateUser, deactivateUser } = useMembers();
const { teams, branches, loadTeams, loadBranches, getBranchName } = useBranches();

const member = ref<User | null>(null);
const isLoading = ref(true);
const isEditing = ref(false);
const editForm = ref({
  uniformNumber: 0,
  position: '' as Position | '',
});

// 팀 배정 모달
const showTeamAssignModal = ref(false);
const teamAssignForm = ref({
  teamId: 0,
});

// 보강권 지급 모달
const showTicketGrantModal = ref(false);
const ticketGrantForm = ref<MakeupTicketGrantRequest>({
  userId: memberId,
  count: 1,
  expiredAt: '',
  source: 'ADMIN',
  memo: '',
});

// 보강권 목록
const tickets = ref<MakeupTicketItem[]>([]);
const ticketsPageInfo = ref<PageInfo>({ page: 0, size: 20, hasNext: false });
const isLoadingTickets = ref(false);

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }

  try {
    await Promise.all([loadTeams(), loadBranches()]);

    // API에서 회원 정보 가져오기
    member.value = await getMemberById(memberId);

    // 회원 정보가 없으면 목록 페이지로 리다이렉트
    if (!member.value) {
      console.warn('Member not found, redirecting to list');
      await router.push('/members');
      return;
    }

    // 수정 폼 초기화
    editForm.value = {
      uniformNumber: member.value.uniformNumber || 0,
      position: member.value.position || '',
    };

    // 보강권 만료일 기본값 (1개월 후)
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    ticketGrantForm.value.expiredAt = nextMonth.toISOString().slice(0, 16);

    // 보강권 목록 로드
    await loadTickets();
  } catch (error) {
    console.error('Failed to load member:', error);
  } finally {
    isLoading.value = false;
  }
});

// 보강권 목록 로드
const loadTickets = async (page = 0) => {
  try {
    isLoadingTickets.value = true;
    const response = await getMemberTickets(memberId, { page, size: 20 });
    tickets.value = response.items;
    ticketsPageInfo.value = response.pageInfo;
  } catch (error) {
    console.error('Failed to load tickets:', error);
  } finally {
    isLoadingTickets.value = false;
  }
};

// 최신 정보 새로고침
const refreshMemberData = async () => {
  try {
    const updated = await getMemberById(memberId);
    member.value = updated;
  } catch (error) {
    console.error('Failed to refresh member data:', error);
  }
};

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  FIXO: '픽소',
  ALA: '알라',
  PIVO: '피보',
};

// 보강권 상태 라벨
const ticketStatusLabels = {
  AVAILABLE: '사용 가능',
  USED: '사용 완료',
  EXPIRED: '만료',
};

// 수정 모드 토글
const toggleEdit = () => {
  if (isEditing.value && member.value) {
    editForm.value = {
      uniformNumber: member.value.uniformNumber || 0,
      position: member.value.position || '',
    };
  }
  isEditing.value = !isEditing.value;
};

// 회원 정보 저장
const isSaving = ref(false);
const handleSave = async () => {
  if (!member.value || isSaving.value) return;

  try {
    isSaving.value = true;
    const updateData: Partial<User> = {};

    if (editForm.value.uniformNumber !== member.value.uniformNumber) {
      updateData.uniformNumber = editForm.value.uniformNumber || undefined;
    }
    if (editForm.value.position && editForm.value.position !== member.value.position) {
      updateData.position = editForm.value.position;
    }

    await updateMember(member.value.id, updateData);
    isEditing.value = false;

    // 최신 정보 자동 새로고침
    await refreshMemberData();

    alert('회원 정보가 수정되었습니다.');
  } catch (error) {
    console.error('Failed to update member:', error);
    alert('수정 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 팀 배정 처리
const isAssigning = ref(false);
const handleAssignTeam = async () => {
  if (!member.value || isAssigning.value || !teamAssignForm.value.teamId) return;

  try {
    isAssigning.value = true;
    await assignToTeam(member.value.id, teamAssignForm.value.teamId);
    showTeamAssignModal.value = false;

    // 폼 초기화
    teamAssignForm.value.teamId = 0;

    alert('팀 배정이 완료되었습니다.');

    await refreshMemberData();
  } catch (error) {
    console.error('Failed to assign team:', error);
    alert('팀 배정 중 오류가 발생했습니다.');
  } finally {
    isAssigning.value = false;
  }
};

// 보강권 지급 처리
const isGranting = ref(false);
const handleGrantTickets = async () => {
  if (!member.value || isGranting.value) return;

  if (ticketGrantForm.value.count < 1) {
    alert('지급 개수는 1개 이상이어야 합니다.');
    return;
  }

  try {
    isGranting.value = true;
    await grantMakeupTickets(ticketGrantForm.value);
    showTicketGrantModal.value = false;

    // 최신 정보 자동 새로고침
    await Promise.all([refreshMemberData(), loadTickets()]);

    // 폼 초기화
    ticketGrantForm.value.count = 1;
    ticketGrantForm.value.memo = '';

    alert('보강권 지급이 완료되었습니다.');
  } catch (error) {
    console.error('Failed to grant tickets:', error);
    alert('보강권 지급 중 오류가 발생했습니다.');
  } finally {
    isGranting.value = false;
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

const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// 팀 회원 상태 라벨
const teamUserStatusLabels: Record<string, string> = {
  PENDING: '대기',
  APPROVED: '승인',
  REJECTED: '거절',
  CANCELED: '취소',
};

// 팀 회원 상태 변경
const isUpdatingTeamStatus = ref(false);
const handleUpdateTeamUserStatus = async (teamUserId: number, status: string) => {
  if (isUpdatingTeamStatus.value) return;

  const statusLabel = teamUserStatusLabels[status] || status;
  if (!confirm(`팀 상태를 '${statusLabel}'(으)로 변경하시겠습니까?`)) return;

  try {
    isUpdatingTeamStatus.value = true;
    await updateTeamUserStatus(teamUserId, status);
    await refreshMemberData();
    alert('팀 상태가 변경되었습니다.');
  } catch (error) {
    console.error('Failed to update team user status:', error);
    alert('팀 상태 변경 중 오류가 발생했습니다.');
  } finally {
    isUpdatingTeamStatus.value = false;
  }
};

// 계정 활성화/비활성화
const isUpdatingActiveStatus = ref(false);
const handleToggleActiveStatus = async () => {
  if (!member.value || isUpdatingActiveStatus.value) return;

  const action = member.value.isActive ? '비활성화' : '활성화';
  if (!confirm(`${member.value.name}님의 계정을 ${action}하시겠습니까?`)) return;

  try {
    isUpdatingActiveStatus.value = true;
    if (member.value.isActive) {
      await deactivateUser(member.value.id);
    } else {
      await activateUser(member.value.id);
    }
    await refreshMemberData();
    alert(`계정이 ${action}되었습니다.`);
  } catch (error) {
    console.error('Failed to toggle active status:', error);
    alert(`${action} 처리 중 오류가 발생했습니다.`);
  } finally {
    isUpdatingActiveStatus.value = false;
  }
};
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink to="/members" class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700">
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
                {{ member.name }}
              </span>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <h1 class="text-2xl font-bold text-gray-900">{{ member.name }}</h1>
                <span class="badge badge-blue">회원</span>
              </div>
              <p class="text-gray-500 mt-1">ID: {{ member.id }}</p>
            </div>
            <button class="btn btn-outline flex items-center" @click="toggleEdit">
              <IconBase :name="isEditing ? 'x' : 'edit'" class="w-4 h-4 mr-1" />
              {{ isEditing ? '취소' : '수정' }}
            </button>
          </div>

          <!-- 읽기 모드 -->
          <div v-if="!isEditing" class="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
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
          </div>

          <!-- 수정 모드 -->
          <div v-else class="space-y-4 mt-6 pt-6 border-t border-gray-100">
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
            <button class="btn btn-primary w-full" :disabled="isSaving" @click="handleSave">
              {{ isSaving ? '저장 중...' : '저장' }}
            </button>
          </div>
        </div>

        <!-- 팀 정보 -->
        <div class="card">
          <div class="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 class="font-semibold text-gray-900">팀 정보</h2>
            <button class="btn btn-primary flex items-center gap-2" @click="showTeamAssignModal = true">팀 배정</button>
          </div>
          <div v-if="member.teamUsers && member.teamUsers.length > 0" class="divide-y divide-gray-100">
            <div v-for="teamUser in member.teamUsers" :key="teamUser.id" class="p-4">
              <div class="flex items-center justify-between">
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <p class="font-medium text-gray-900">{{ teamUser.teamName }}</p>
                    <span class="text-sm text-gray-500">{{ teamUser.branchName }}</span>
                    <span
                      class="badge"
                      :class="{
                        'badge-green': teamUser.status === 'APPROVED',
                        'badge-yellow': teamUser.status === 'PENDING',
                        'badge-red': teamUser.status === 'REJECTED' || teamUser.status === 'CANCELED',
                      }"
                    >
                      {{ teamUserStatusLabels[teamUser.status] || teamUser.status }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-500 mt-1">
                    등번호 {{ teamUser.uniformNumber ?? '-' }} · {{ teamUser.position ? positionLabels[teamUser.position] : '-' }}
                  </p>
                  <p class="text-xs text-gray-400 mt-1">가입일: {{ formatDate(teamUser.joinedAt) }}</p>
                </div>
                <div class="flex gap-1 ml-4">
                  <select
                    :value="teamUser.status"
                    :disabled="isUpdatingTeamStatus"
                    class="text-sm px-2 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    @change="handleUpdateTeamUserStatus(teamUser.id, ($event.target as HTMLSelectElement).value)"
                  >
                    <option value="PENDING">대기</option>
                    <option value="APPROVED">승인</option>
                    <option value="REJECTED">거절</option>
                    <option value="CANCELED">취소</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="p-8 text-center text-gray-500">배정된 팀이 없습니다</div>
        </div>

        <!-- 보강권 정보 -->
        <div class="card">
          <div class="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 class="font-semibold text-gray-900">보강권</h2>
            <button class="btn btn-primary flex items-center gap-2" @click="showTicketGrantModal = true">보강권 지급</button>
          </div>
          <div class="p-4 bg-gray-50">
            <div class="text-center">
              <p class="text-3xl font-bold text-primary-600">{{ tickets.length || 0 }}</p>
              <p class="text-sm text-gray-500 mt-1">보유 보강권</p>
            </div>
          </div>
          <!-- 로딩 -->
          <div v-if="isLoadingTickets" class="p-8 text-center">
            <div class="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
          </div>
          <div v-else-if="tickets.length > 0" class="divide-y divide-gray-100">
            <div v-for="ticket in tickets" :key="ticket.id" class="p-4">
              <div class="flex items-center justify-between">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-medium text-gray-900">{{ ticket.issuedYearMonth }}</span>
                    <span class="badge badge-blue">{{ ticket.remainingCount }} / {{ ticket.totalCount }}</span>
                  </div>
                  <p class="text-sm text-gray-500 mt-1">발급: {{ formatDateTime(ticket.createdAt) }}</p>
                  <p class="text-sm text-gray-500">만료: {{ formatDateTime(ticket.expiredAt) }}</p>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="p-8 text-center text-gray-500">보강권 내역이 없습니다</div>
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
              <span class="text-gray-600">계정 상태</span>
              <span class="badge" :class="member.isActive ? 'badge-green' : 'badge-gray'">
                {{ member.isActive ? '활성' : '비활성' }}
              </span>
            </div>
          </div>
        </div>

        <!-- 계정 상태 관리 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">계정 상태 관리</h2>
          <button
            class="btn w-full"
            :class="member.isActive ? 'btn-outline text-red-600 border-red-300 hover:bg-red-50' : 'btn-primary'"
            :disabled="isUpdatingActiveStatus"
            @click="handleToggleActiveStatus"
          >
            {{ isUpdatingActiveStatus ? '처리 중...' : (member.isActive ? '비활성화' : '활성화') }}
          </button>
          <p class="text-xs text-gray-500 mt-2">
            계정을 비활성화하면 로그인이 제한됩니다.
          </p>
        </div>

        <!-- 빠른 액션 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">빠른 액션</h2>
          <div class="space-y-2">
            <button class="btn btn-outline w-full flex items-center justify-start" @click="isEditing = true">
              <IconBase name="edit" class="w-4 h-4 mr-2" />
              정보 수정
            </button>
            <button class="btn btn-outline w-full flex items-center justify-start" @click="showTeamAssignModal = true">
              <IconBase name="users" class="w-4 h-4 mr-2" />
              팀 배정
            </button>
            <button class="btn btn-outline w-full flex items-center justify-start" @click="showTicketGrantModal = true">
              <IconBase name="calendar" class="w-4 h-4 mr-2" />
              보강권 지급
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 회원 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">회원 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/members" class="btn btn-primary mt-4"> 회원 목록으로 </NuxtLink>
    </div>

    <!-- 팀 배정 모달 -->
    <div
      v-if="showTeamAssignModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showTeamAssignModal = false"
    >
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">팀 배정</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 팀 선택 <span class="text-red-500">*</span> </label>
            <select
              v-model="teamAssignForm.teamId"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option :value="0">팀을 선택하세요</option>
              <option v-for="team in teams" :key="team.id" :value="team.id">
                {{ team.branchId ? getBranchName(team.branchId) : '지점 미정' }} - {{ team.name }}
              </option>
            </select>
            <p class="text-xs text-gray-500 mt-1">팀에 배정되면 자동으로 승인 상태가 됩니다</p>
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!teamAssignForm.teamId || isAssigning" @click="handleAssignTeam">
            {{ isAssigning ? '배정 중...' : '배정' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isAssigning" @click="showTeamAssignModal = false">취소</button>
        </div>
      </div>
    </div>

    <!-- 보강권 지급 모달 -->
    <div
      v-if="showTicketGrantModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showTicketGrantModal = false"
    >
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">보강권 지급</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 지급 개수 <span class="text-red-500">*</span> </label>
            <input
              v-model.number="ticketGrantForm.count"
              type="number"
              min="1"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="1"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 만료일 <span class="text-red-500">*</span> </label>
            <input
              v-model="ticketGrantForm.expiredAt"
              type="datetime-local"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">메모</label>
            <textarea
              v-model="ticketGrantForm.memo"
              rows="3"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="지급 사유 등을 입력하세요"
            ></textarea>
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button
            class="btn btn-primary flex-1"
            :disabled="!ticketGrantForm.count || !ticketGrantForm.expiredAt || isGranting"
            @click="handleGrantTickets"
          >
            {{ isGranting ? '지급 중...' : '지급' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isGranting" @click="showTicketGrantModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
