<script setup lang="ts">
import type { Position, User, MakeupTicketGrantRequest, MakeupTicketItem, MakeupTicketUpdateRequest, PageInfo } from '~/types';
import { isApiErrorHandled } from '~/composables/useApi';

const route = useRoute();
const router = useRouter();
const memberId = Number(route.params.id);

const { isAdmin } = useAuth();
const { getMemberById, updateMember, assignToTeam, grantMakeupTickets, getMemberTickets, updateTicket, deleteTicket, updateTeamUserStatus, activateUser, deactivateUser } = useMembers();
const { teams, branches, loadTeams, loadBranches, getBranchName } = useBranches();

const member = ref<User | null>(null);
const isLoading = ref(true);
const isEditing = ref(false);
const editForm = ref({
  phone: '',
  uniformNumber: 0,
  position: '' as Position | '',
  createdAt: '',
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

// 보강권 수정 모달
const showTicketEditModal = ref(false);
const ticketEditForm = ref<MakeupTicketUpdateRequest>({
  id: 0,
  userId: memberId,
  count: 1,
  expiredAt: '',
  source: 'ADMIN',
});
const isUpdatingTicket = ref(false);
const isDeletingTicket = ref(false);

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
      phone: member.value.phone || '',
      uniformNumber: member.value.uniformNumber || 0,
      position: member.value.position || '',
      createdAt: member.value.createdAt ? member.value.createdAt.slice(0, 10) : '',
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

const isUserCodeCopied = ref(false);
const copiedTeamCode = ref<string | null>(null);

const copyUserCode = async (userCode?: string) => {
  const code = userCode?.trim();
  if (!code) return;

  try {
    await navigator.clipboard.writeText(code);
    isUserCodeCopied.value = true;
    setTimeout(() => {
      isUserCodeCopied.value = false;
    }, 1200);
  } catch (error) {
    console.error('Failed to copy userCode:', error);
    alert('userCode 복사에 실패했습니다.');
  }
};

const copyTeamCode = async (teamCode?: string) => {
  const code = teamCode?.trim();
  if (!code) return;

  try {
    await navigator.clipboard.writeText(code);
    copiedTeamCode.value = code;
    setTimeout(() => {
      if (copiedTeamCode.value === code) {
        copiedTeamCode.value = null;
      }
    }, 1200);
  } catch (error) {
    console.error('Failed to copy teamCode:', error);
    alert('teamCode 복사에 실패했습니다.');
  }
};

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  FIXO: '픽소',
  ALA: '알라',
  PIVO: '피보',
};

// 포지션 옵션
const positionOptions = [
  { value: '', label: '선택 안 함' },
  { value: 'FIXO', label: '픽소' },
  { value: 'ALA', label: '알라' },
  { value: 'PIVO', label: '피보' },
];

// 팀 상태 옵션
const teamStatusOptions = [
  { value: 'PENDING', label: '대기' },
  { value: 'APPROVED', label: '승인' },
  { value: 'REJECTED', label: '거절' },
  { value: 'CANCELED', label: '취소' },
];

// 팀 옵션
const teamOptions = computed(() => [
  { value: 0, label: '팀을 선택하세요' },
  ...teams.value.map((t) => ({
    value: t.id,
    label: `${t.branchId ? getBranchName(t.branchId) : '지점 미정'} - ${t.name}`,
  })),
]);

// 가입일 기준 정렬된 팀 사용자
const sortedTeamUsers = computed(() => {
  if (!member.value?.teamUsers) return [];
  return [...member.value.teamUsers].sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime());
});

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
      phone: member.value.phone || '',
      uniformNumber: member.value.uniformNumber || 0,
      position: member.value.position || '',
      createdAt: member.value.createdAt ? member.value.createdAt.slice(0, 10) : '',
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
    const trimmedPhone = editForm.value.phone.trim();
    const currentPhone = member.value.phone?.trim() || '';

    if (!trimmedPhone) {
      alert('전화번호를 입력해주세요.');
      return;
    }

    if (trimmedPhone !== currentPhone) {
      updateData.phone = trimmedPhone;
    }

    if (editForm.value.uniformNumber !== member.value.uniformNumber) {
      updateData.uniformNumber = editForm.value.uniformNumber || undefined;
    }
    if (editForm.value.position && editForm.value.position !== member.value.position) {
      updateData.position = editForm.value.position;
    }
    // 가입일 변경 체크
    const currentCreatedAt = member.value.createdAt ? member.value.createdAt.slice(0, 10) : '';
    if (editForm.value.createdAt && editForm.value.createdAt !== currentCreatedAt) {
      updateData.createdAt = editForm.value.createdAt + 'T00:00:00';
    }

    await updateMember(member.value.id, updateData);
    isEditing.value = false;

    // 최신 정보 자동 새로고침
    await refreshMemberData();

    alert('회원 정보가 수정되었습니다.');
  } catch (error) {
    console.error('Failed to update member:', error);
    if (!isApiErrorHandled(error)) alert('수정 중 오류가 발생했습니다.');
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
    if (!isApiErrorHandled(error)) alert('팀 배정 중 오류가 발생했습니다.');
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
    if (!isApiErrorHandled(error)) alert('보강권 지급 중 오류가 발생했습니다.');
  } finally {
    isGranting.value = false;
  }
};

// 보강권 수정 모달 열기
const openTicketEditModal = (ticket: MakeupTicketItem) => {
  ticketEditForm.value = {
    id: ticket.id,
    userId: memberId,
    count: ticket.totalCount,
    expiredAt: ticket.expiredAt.slice(0, 16),
    source: 'ADMIN',
  };
  showTicketEditModal.value = true;
};

// 보강권 수정 처리
const handleUpdateTicket = async () => {
  if (isUpdatingTicket.value) return;

  if (ticketEditForm.value.count < 1) {
    alert('보강권 개수는 1개 이상이어야 합니다.');
    return;
  }

  try {
    isUpdatingTicket.value = true;
    await updateTicket(ticketEditForm.value.id, ticketEditForm.value);
    showTicketEditModal.value = false;

    // 목록 새로고침
    await loadTickets();

    alert('보강권이 수정되었습니다.');
  } catch (error) {
    console.error('Failed to update ticket:', error);
    if (!isApiErrorHandled(error)) alert('보강권 수정 중 오류가 발생했습니다.');
  } finally {
    isUpdatingTicket.value = false;
  }
};

// 보강권 삭제 처리
const handleDeleteTicket = async (ticketId: number) => {
  if (isDeletingTicket.value) return;
  if (!confirm('정말로 이 보강권을 삭제하시겠습니까?')) return;

  try {
    isDeletingTicket.value = true;
    await deleteTicket(ticketId);

    // 목록 새로고침
    await loadTickets();

    alert('보강권이 삭제되었습니다.');
  } catch (error) {
    console.error('Failed to delete ticket:', error);
    if (!isApiErrorHandled(error)) alert('보강권 삭제 중 오류가 발생했습니다.');
  } finally {
    isDeletingTicket.value = false;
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
    if (!isApiErrorHandled(error)) alert('팀 상태 변경 중 오류가 발생했습니다.');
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
    if (!isApiErrorHandled(error)) alert(`${action} 처리 중 오류가 발생했습니다.`);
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
              <div class="mt-1 flex items-center gap-2 flex-wrap">
                <button
                  v-if="member.userCode"
                  type="button"
                  class="text-gray-500 cursor-pointer hover:text-primary-700 hover:underline"
                  @click="copyUserCode(member.userCode)"
                >
                  {{ member.userCode }}
                </button>
                <p v-else class="text-gray-500">-</p>
                <span v-if="isUserCodeCopied" class="text-xs text-primary-600">복사됨</span>
              </div>
            </div>
            <button class="btn btn-outline flex items-center" @click="toggleEdit">
              <IconBase :name="isEditing ? 'x' : 'edit'" class="w-4 h-4 mr-1" />
              {{ isEditing ? '취소' : '수정' }}
            </button>
          </div>

          <!-- 읽기 모드 -->
          <div v-if="!isEditing" class="grid sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div>
              <p class="text-sm text-gray-500">전화번호</p>
              <p class="font-medium text-gray-900 mt-1">{{ member.phone || '-' }}</p>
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
              <p class="text-sm text-gray-500">가입일</p>
              <p class="font-medium text-gray-900 mt-1">{{ member.createdAt ? formatDate(member.createdAt) : '-' }}</p>
            </div>
          </div>

          <!-- 수정 모드 -->
          <div v-else class="space-y-4 mt-6 pt-6 border-t border-gray-100">
            <div class="grid sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">전화번호</label>
                <input
                  v-model="editForm.phone"
                  type="text"
                  class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="010-1234-5678"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">등번호</label>
                <input
                  v-model.number="editForm.uniformNumber"
                  type="number"
                  min="0"
                  max="99"
                  class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="등번호"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">포지션</label>
                <UiSelectDropdown v-model="editForm.position" :options="positionOptions" placeholder="선택 안 함" min-width="100%" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">가입일</label>
              <input
                v-model="editForm.createdAt"
                type="date"
                class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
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
          <div v-if="sortedTeamUsers.length > 0" class="divide-y divide-gray-100">
            <div v-for="teamUser in sortedTeamUsers" :key="teamUser.id" class="p-4">
              <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div class="flex-1">
                  <div class="flex items-center gap-2 flex-wrap">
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
                  <div class="mt-1 flex items-center gap-2 flex-wrap">
                    <button
                      v-if="teamUser.teamCode"
                      type="button"
                      class="text-xs text-gray-500 cursor-pointer hover:text-primary-700 hover:underline"
                      @click="copyTeamCode(teamUser.teamCode)"
                    >
                      {{ teamUser.teamCode }}
                    </button>
                    <span v-else class="text-xs text-gray-500">-</span>
                    <span v-if="copiedTeamCode === teamUser.teamCode" class="text-xs text-primary-600">복사됨</span>
                  </div>
                  <p class="text-xs text-gray-400 mt-1">가입일: {{ formatDate(teamUser.joinedAt) }}</p>
                </div>
                <div class="w-full sm:w-auto">
                  <UiSelectDropdown
                    :model-value="teamUser.status"
                    :options="teamStatusOptions"
                    min-width="100px"
                    @update:model-value="(val) => handleUpdateTeamUserStatus(teamUser.id, val)"
                  />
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
                <div class="flex gap-2">
                  <button
                    class="btn btn-outline btn-sm"
                    :disabled="isUpdatingTicket || isDeletingTicket"
                    @click="openTicketEditModal(ticket)"
                  >
                    <IconBase name="edit" class="w-4 h-4" />
                  </button>
                  <button
                    class="btn btn-outline btn-sm text-red-600 border-red-300 hover:bg-red-50"
                    :disabled="isUpdatingTicket || isDeletingTicket"
                    @click="handleDeleteTicket(ticket.id)"
                  >
                    <IconBase name="trash" class="w-4 h-4" />
                  </button>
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
            <UiSelectDropdown v-model="teamAssignForm.teamId" :options="teamOptions" placeholder="팀을 선택하세요" min-width="100%" />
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
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="1"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 만료일 <span class="text-red-500">*</span> </label>
            <input
              v-model="ticketGrantForm.expiredAt"
              type="datetime-local"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">메모</label>
            <textarea
              v-model="ticketGrantForm.memo"
              rows="3"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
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

    <!-- 보강권 수정 모달 -->
    <div
      v-if="showTicketEditModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      @click.self="showTicketEditModal = false"
    >
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">보강권 수정</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 개수 <span class="text-red-500">*</span> </label>
            <input
              v-model.number="ticketEditForm.count"
              type="number"
              min="1"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="1"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 만료일 <span class="text-red-500">*</span> </label>
            <input
              v-model="ticketEditForm.expiredAt"
              type="datetime-local"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button
            class="btn btn-primary flex-1"
            :disabled="!ticketEditForm.count || !ticketEditForm.expiredAt || isUpdatingTicket"
            @click="handleUpdateTicket"
          >
            {{ isUpdatingTicket ? '수정 중...' : '수정' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isUpdatingTicket" @click="showTicketEditModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
