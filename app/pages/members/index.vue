<script setup lang="ts">
import type { Position } from '~/types';
import { isApiErrorHandled } from '~/composables/useApi';

const { isAdmin } = useAuth();
const { teams, loadTeams, getTeamName, getBranchName } = useBranches();
const { members, loadMembers, pageInfo, isLoading, createMember } = useMembers();

// 필터 상태
const searchQuery = ref('');
const searchUserCode = ref('');
const filterTeamId = ref<number | null>(null);
const filterPosition = ref<Position | null>(null);
const filterNoTeam = ref(false);

// 팀 옵션
const teamOptions = computed(() => [
  { value: null, label: '전체 팀' },
  ...teams.value.map((t) => ({ value: t.id, label: `${getBranchName(t.branchId || 0)} - ${t.name}` })),
]);

// 포지션 옵션
const positionOptions = computed(() => [
  { value: null, label: '전체 포지션' },
  { value: 'FIXO', label: '픽소' },
  { value: 'ALA', label: '알라' },
  { value: 'PIVO', label: '피보' },
]);

// 모달용 포지션 옵션
const positionOptionsForModal = [
  { value: null, label: '선택 안 함' },
  { value: 'FIXO', label: '픽소' },
  { value: 'ALA', label: '알라' },
  { value: 'PIVO', label: '피보' },
];

// 페이지네이션
const currentPage = ref(0);
const pageSize = ref(20);

// 모달 상태
const showCreateModal = ref(false);
const isSaving = ref(false);

// 폼 데이터
const memberForm = ref({
  name: '',
  phone: '',
  uniformNumber: undefined as number | undefined,
  position: null as Position | null,
});

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }
  await loadTeams();
  await loadMembersWithFilters();
});

// 필터 적용하여 회원 로드
const loadMembersWithFilters = async () => {
  await loadMembers({
    keyword: searchQuery.value || undefined,
    userCode: searchUserCode.value || undefined,
    teamId: filterTeamId.value || undefined,
    page: currentPage.value,
    size: pageSize.value,
  });
};

// 필터 변경 시 재로드
watch([searchQuery, searchUserCode, filterTeamId], () => {
  currentPage.value = 0;
  loadMembersWithFilters();
});

// 필터링된 회원 목록 (클라이언트 사이드 필터링)
const filteredMembers = computed(() => {
  let result = [...members.value];
  const keyword = searchQuery.value.trim().toLowerCase();
  const userCodeKeyword = searchUserCode.value.trim().toLowerCase();

  if (keyword) {
    result = result.filter((m) => m.name.toLowerCase().includes(keyword));
  }

  if (userCodeKeyword) {
    result = result.filter((m) => (m.userCode || '').toLowerCase().includes(userCodeKeyword));
  }

  // 포지션 필터
  if (filterPosition.value) {
    result = result.filter((m) => m.position === filterPosition.value);
  }

  // 팀 미배정 필터
  if (filterNoTeam.value) {
    result = result.filter((m) => !m.teamUsers || m.teamUsers.length === 0);
  }

  return result;
});

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  FIXO: '픽소',
  ALA: '알라',
  PIVO: '피보',
};

// 필터 초기화
const resetFilters = () => {
  searchQuery.value = '';
  searchUserCode.value = '';
  filterTeamId.value = null;
  filterPosition.value = null;
  filterNoTeam.value = false;
  currentPage.value = 0;
  loadMembersWithFilters();
};

// 회원 생성 모달 열기
const openCreateModal = () => {
  memberForm.value = {
    name: '',
    phone: '',
    uniformNumber: undefined,
    position: null,
  };
  showCreateModal.value = true;
};

// 회원 생성
const handleCreateMember = async () => {
  const trimmedName = memberForm.value.name.trim();
  const trimmedPhone = memberForm.value.phone.trim();

  if (!trimmedName) {
    alert('이름을 입력해주세요.');
    return;
  }

  if (!trimmedPhone) {
    alert('전화번호를 입력해주세요.');
    return;
  }

  if (isSaving.value) return;

  try {
    isSaving.value = true;
    await createMember({
      name: trimmedName,
      phone: trimmedPhone,
      uniformNumber: memberForm.value.uniformNumber,
      position: memberForm.value.position || undefined,
    });
    showCreateModal.value = false;
    await loadMembersWithFilters();
    alert('회원이 추가되었습니다.');
  } catch (error) {
    console.error('Failed to create member:', error);
    if (!isApiErrorHandled(error)) alert('회원 추가 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900">회원 관리</h1>
      <div class="flex items-center gap-3 sm:gap-4">
        <span class="text-sm text-gray-500"> 총 {{ filteredMembers.length }}명 </span>
        <button class="btn btn-primary btn-sm sm:btn-md flex items-center gap-1 sm:gap-2" @click="openCreateModal">
          <IconBase name="plus" class="w-4 h-4" />
          <span class="hidden sm:inline">회원 추가</span>
          <span class="sm:hidden">추가</span>
        </button>
      </div>
    </div>

    <!-- 검색 및 필터 -->
    <div class="card p-4">
      <div class="flex flex-col lg:flex-row gap-4">
        <!-- 검색 -->
        <div class="flex-1 grid sm:grid-cols-2 gap-2">
          <div class="relative">
            <IconBase name="search" class="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input v-model="searchQuery" type="text" placeholder="이름 검색..." class="input pl-10" />
          </div>
          <div class="relative">
            <IconBase name="search" class="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input v-model="searchUserCode" type="text" placeholder="userCode 검색..." class="input pl-10" />
          </div>
        </div>

        <!-- 필터들 -->
        <div class="flex flex-wrap gap-2">
          <UiSelectDropdown v-model="filterTeamId" :options="teamOptions" placeholder="전체 팀" min-width="180px" />
          <UiSelectDropdown v-model="filterPosition" :options="positionOptions" placeholder="전체 포지션" min-width="130px" />

          <label class="flex items-center gap-2 text-sm text-gray-700 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
            <input v-model="filterNoTeam" type="checkbox" class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
            팀 미배정
          </label>

          <button class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2" @click="resetFilters">초기화</button>
        </div>
      </div>
    </div>

    <!-- 회원 목록 테이블 -->
    <div class="card overflow-hidden">
      <div v-if="isLoading" class="p-8 text-center">
        <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
        <p class="text-gray-500 mt-4">로딩 중...</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">이름</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden sm:table-cell">팀</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">등번호</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden md:table-cell">포지션</th>
              <!-- <th class="px-4 py-3 text-left text-sm font-medium text-gray-600 hidden lg:table-cell">프로필</th> -->
              <th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="member in filteredMembers" :key="member.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                    <span class="text-sm font-medium text-gray-600">
                      {{ member.name.charAt(0) }}
                    </span>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-medium text-gray-900">{{ member.name }}</span>
                      <span v-if="!member.isActive" class="badge badge-gray">비활성</span>
                    </div>
                    <p class="text-xs text-gray-500 mt-0.5">
                      {{ member.phone || '전화번호 없음' }} · userCode {{ member.userCode || '-' }}
                    </p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 hidden sm:table-cell">
                <div v-if="member.teamUsers && member.teamUsers.length > 0" class="flex flex-wrap gap-1">
                  <span v-for="teamUser in member.teamUsers" :key="teamUser.id" class="badge badge-gray text-xs">
                    {{ teamUser.branchName }} - {{ teamUser.teamName }}
                  </span>
                </div>
                <span v-else class="badge badge-gray text-xs">미배정</span>
              </td>
              <td class="px-4 py-3 hidden md:table-cell text-gray-900">
                {{ member.uniformNumber ?? '-' }}
              </td>
              <td class="px-4 py-3 hidden md:table-cell text-gray-900">
                {{ member.position ? positionLabels[member.position] : '-' }}
              </td>
              <!-- <td class="px-4 py-3 hidden lg:table-cell">
                <span
                  class="badge"
                  :class="{
                    'badge-green': member.profileCompleted,
                    'badge-yellow': !member.profileCompleted,
                  }"
                >
                  {{ member.profileCompleted ? '완료' : '미완료' }}
                </span>
              </td> -->
              <td class="px-4 py-3">
                <NuxtLink :to="`/members/${member.id}`" class="text-primary-600 hover:text-primary-700 text-sm font-medium"> 상세 </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!isLoading && filteredMembers.length === 0" class="p-8 text-center text-gray-500">검색 결과가 없습니다</div>
    </div>

    <!-- 회원 추가 모달 -->
    <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" @click.self="showCreateModal = false">
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">회원 추가</h3>

        <div class="space-y-4">
          <!-- 이름 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 이름 <span class="text-red-500">*</span> </label>
            <input v-model="memberForm.name" type="text" placeholder="이름을 입력하세요" class="input" />
          </div>

          <!-- 전화번호 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 전화번호 <span class="text-red-500">*</span> </label>
            <input v-model="memberForm.phone" type="text" placeholder="010-1234-5678" class="input" />
          </div>

          <!-- 등번호 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 등번호 </label>
            <input v-model.number="memberForm.uniformNumber" type="number" placeholder="등번호를 입력하세요" class="input" />
          </div>

          <!-- 포지션 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 포지션 </label>
            <UiSelectDropdown v-model="memberForm.position" :options="positionOptionsForModal" placeholder="선택 안 함" min-width="100%" />
          </div>

          <div class="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
            <p>💡 회원을 생성한 후 팀 배정은 별도로 진행할 수 있습니다.</p>
          </div>
        </div>

        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!memberForm.name.trim() || !memberForm.phone.trim() || isSaving" @click="handleCreateMember">
            {{ isSaving ? '추가 중...' : '회원 추가' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSaving" @click="showCreateModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
