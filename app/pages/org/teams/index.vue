<script setup lang="ts">
import type { Team, PaginatedResponse } from '~/types';
import { isApiErrorHandled } from '~/composables/useApi';

const { isAdmin } = useAuth();
const { api } = useApi();
const { branches, loadBranches, getBranchName, createTeam, updateTeam, deleteTeam } = useBranches();

const PAGE_SIZE = 20;

const isInitialLoading = ref(true);
const isLoadingMore = ref(false);
const isSaving = ref(false);
const loadError = ref('');

const searchKeyword = ref('');
const selectedBranchId = ref<number | null>(null);
const teamItems = ref<Team[]>([]);

const currentPage = ref(0);
const hasNext = ref(true);
const loadMoreTrigger = ref<HTMLElement | null>(null);
let loadMoreObserver: IntersectionObserver | null = null;

const showTeamModal = ref(false);
const editingTeam = ref<Team | null>(null);

const createInitialTeamForm = (branchId = 0) => ({
  name: '',
  branchId,
  defaultDOW: null as number | null,
  defaultStartAt: '',
  defaultEndAt: '',
});

const teamForm = ref(createInitialTeamForm());

const dowLabels: Record<number, string> = {
  0: '일요일',
  1: '월요일',
  2: '화요일',
  3: '수요일',
  4: '목요일',
  5: '금요일',
  6: '토요일',
};

const branchFilterOptions = computed(() => [
  { value: null, label: '전체 지점' },
  ...branches.value.map((branch) => ({ value: branch.id, label: branch.name })),
]);

const editBranchOptions = computed(() => [
  { value: 0, label: '지점을 선택하세요' },
  ...branches.value.map((branch) => ({ value: branch.id, label: branch.name })),
]);

const dowOptions = [
  { value: null, label: '선택 안 함' },
  { value: 1, label: '월요일' },
  { value: 2, label: '화요일' },
  { value: 3, label: '수요일' },
  { value: 4, label: '목요일' },
  { value: 5, label: '금요일' },
  { value: 6, label: '토요일' },
  { value: 0, label: '일요일' },
];

const filteredTeams = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase();

  return [...teamItems.value]
    .filter((team) => {
      if (selectedBranchId.value !== null && team.branchId !== selectedBranchId.value) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return team.name.toLowerCase().includes(keyword);
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
});

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const toTimeInputValue = (time?: string) => {
  if (!time) return '';
  const [hour, minute] = time.split(':');
  if (!hour || !minute) return '';
  return `${hour}:${minute}`;
};

const toApiTimeValue = (time: string) => {
  if (!time) return undefined;
  if (/^\d{2}:\d{2}$/.test(time)) return `${time}:00`;
  return time;
};

const formatTime = (time?: string) => {
  if (!time) return '-';
  const [hour, minute] = time.split(':');
  if (!hour || !minute) return '-';
  return `${hour}:${minute}`;
};

const getDowText = (dow?: number) => {
  if (dow === undefined || dow === null) return '-';
  return dowLabels[dow] ?? '-';
};

const fetchTeams = async (page: number) => {
  const { data } = await api.get<PaginatedResponse<Team>>('/api/manager/teams', {
    params: {
      page,
      size: PAGE_SIZE,
    },
  });
  return data;
};

const appendTeams = (items: Team[]) => {
  if (items.length === 0) return;
  const existingIds = new Set(teamItems.value.map((team) => team.id));
  const newItems = items.filter((team) => !existingIds.has(team.id));
  teamItems.value = [...teamItems.value, ...newItems];
};

const loadNextPage = async () => {
  if (isLoadingMore.value || !hasNext.value) return;

  try {
    isLoadingMore.value = true;
    loadError.value = '';

    const response = await fetchTeams(currentPage.value);
    appendTeams(response.items);
    hasNext.value = response.pageInfo.hasNext;
    currentPage.value = response.pageInfo.page + 1;
  } catch (error) {
    console.error('Failed to load teams:', error);
    loadError.value = '팀 목록 조회 중 오류가 발생했습니다.';
  } finally {
    isLoadingMore.value = false;
  }
};

const resetAndLoadTeams = async () => {
  currentPage.value = 0;
  hasNext.value = true;
  teamItems.value = [];
  loadError.value = '';

  try {
    isInitialLoading.value = true;
    await loadNextPage();
  } finally {
    isInitialLoading.value = false;
  }
};

onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }
  await loadBranches();
  await resetAndLoadTeams();

  loadMoreObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        loadNextPage();
      }
    },
    { root: null, rootMargin: '200px 0px', threshold: 0 },
  );

  if (loadMoreTrigger.value) {
    loadMoreObserver.observe(loadMoreTrigger.value);
  }
});

onUnmounted(() => {
  loadMoreObserver?.disconnect();
  loadMoreObserver = null;
});

const openCreateModal = () => {
  editingTeam.value = null;
  const defaultBranchId = selectedBranchId.value ?? branches.value[0]?.id ?? 0;
  teamForm.value = createInitialTeamForm(defaultBranchId);
  showTeamModal.value = true;
};

const openEditModal = (team: Team) => {
  editingTeam.value = team;
  teamForm.value = {
    name: team.name,
    branchId: team.branchId,
    defaultDOW: team.defaultDOW ?? null,
    defaultStartAt: toTimeInputValue(team.defaultStartAt),
    defaultEndAt: toTimeInputValue(team.defaultEndAt),
  };
  showTeamModal.value = true;
};

const closeTeamModal = () => {
  showTeamModal.value = false;
  editingTeam.value = null;
  teamForm.value = createInitialTeamForm();
};

const handleSaveTeam = async () => {
  if (isSaving.value) return;
  if (!teamForm.value.name.trim() || !teamForm.value.branchId) return;

  const isEditMode = !!editingTeam.value;
  const payload = {
    name: teamForm.value.name.trim(),
    branchId: teamForm.value.branchId,
    defaultDOW: teamForm.value.defaultDOW ?? undefined,
    defaultStartAt: toApiTimeValue(teamForm.value.defaultStartAt),
    defaultEndAt: toApiTimeValue(teamForm.value.defaultEndAt),
  };

  try {
    isSaving.value = true;
    if (editingTeam.value) {
      await updateTeam(editingTeam.value.id, payload);
    } else {
      await createTeam(payload);
    }
    await resetAndLoadTeams();
    closeTeamModal();
    alert(isEditMode ? '팀 정보가 수정되었습니다.' : '팀이 등록되었습니다.');
  } catch (error) {
    console.error('Failed to save team:', error);
    if (!isApiErrorHandled(error)) {
      alert(isEditMode ? '팀 수정 중 오류가 발생했습니다.' : '팀 등록 중 오류가 발생했습니다.');
    }
  } finally {
    isSaving.value = false;
  }
};

const handleDeleteTeam = async (team: Team) => {
  if (!confirm(`${team.name}을(를) 삭제하시겠습니까?`)) return;

  try {
    await deleteTeam(team.id);
    await resetAndLoadTeams();
    alert('팀이 삭제되었습니다.');
  } catch (error) {
    console.error('Failed to delete team:', error);
    alert('팀 삭제 중 오류가 발생했습니다.');
  }
};
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">팀 관리</h1>
        <p class="text-sm text-gray-500 mt-1">팀을 검색하고 추가/수정/삭제합니다</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/org" class="btn btn-outline">지점 관리</NuxtLink>
        <button class="btn btn-primary flex items-center gap-2" :disabled="isSaving" @click="openCreateModal">
          <IconBase name="plus" class="w-4 h-4" />
          팀 추가
        </button>
        <button class="btn btn-outline flex items-center gap-2" :disabled="isInitialLoading || isLoadingMore" @click="resetAndLoadTeams">
          <IconBase name="clock" class="w-4 h-4" />
          새로고침
        </button>
      </div>
    </div>

    <div class="card p-4">
      <div class="flex flex-col lg:flex-row gap-3">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="팀명 검색..."
          class="w-full lg:flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        <UiSelectDropdown v-model="selectedBranchId" :options="branchFilterOptions" placeholder="전체 지점" min-width="180px" />
      </div>
      <p class="text-xs text-gray-500 mt-3">로드된 {{ teamItems.length }}개 팀 / 검색 결과 {{ filteredTeams.length }}개</p>
    </div>

    <div class="card overflow-hidden">
      <div v-if="isInitialLoading" class="p-8 text-center text-gray-500">팀 목록을 불러오는 중입니다...</div>

      <div v-else-if="filteredTeams.length === 0" class="p-8 text-center text-gray-500">조건에 맞는 팀이 없습니다</div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[840px]">
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">팀명</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">지점</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">기본 요일</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">기본 시간</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">회원</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">코치</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">생성일</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-gray-600">관리</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="team in filteredTeams" :key="team.id" class="border-b border-gray-100 hover:bg-gray-50">
              <td class="px-4 py-3 text-sm font-medium text-gray-900">{{ team.name }}</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ getBranchName(team.branchId) }}</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ getDowText(team.defaultDOW) }}</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ formatTime(team.defaultStartAt) }} ~ {{ formatTime(team.defaultEndAt) }}</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ team.memberCount ?? 0 }}명</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ team.coachCount ?? 0 }}명</td>
              <td class="px-4 py-3 text-sm text-gray-700">{{ formatDate(team.createdAt) }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <NuxtLink :to="`/org/teams/${team.id}`" class="btn btn-sm btn-outline">상세</NuxtLink>
                  <button class="btn btn-sm btn-outline" @click="openEditModal(team)">수정</button>
                  <button class="btn btn-sm btn-outline text-red-600 border-red-300 hover:bg-red-50" @click="handleDeleteTeam(team)">삭제</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="loadError" class="px-4 py-3 text-sm text-red-600 border-t border-gray-100 bg-red-50">{{ loadError }}</div>
      <div v-else-if="isLoadingMore" class="px-4 py-3 text-sm text-gray-500 border-t border-gray-100 bg-gray-50">다음 팀 목록을 불러오는 중입니다...</div>
      <div v-else-if="!hasNext && teamItems.length > 0" class="px-4 py-3 text-sm text-gray-500 border-t border-gray-100 bg-gray-50">
        모든 팀을 불러왔습니다.
      </div>
      <div ref="loadMoreTrigger" class="h-px" />
    </div>

    <div v-if="showTeamModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" @click.self="closeTeamModal">
      <div class="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">
          {{ editingTeam ? '팀 수정' : '팀 추가' }}
        </h3>

        <div class="space-y-4">
          <div>
            <label class="label">팀명 <span class="text-red-500">*</span></label>
            <input
              v-model="teamForm.name"
              type="text"
              class="input"
              placeholder="팀명을 입력하세요"
            />
          </div>

          <div>
            <label class="label">소속 지점 <span class="text-red-500">*</span></label>
            <UiSelectDropdown v-model="teamForm.branchId" :options="editBranchOptions" placeholder="지점을 선택하세요" min-width="100%" />
          </div>

          <div class="pt-4 border-t border-gray-200 space-y-3">
            <h4 class="text-sm font-medium text-gray-700">기본 수업 설정</h4>

            <div>
              <label class="label">기본 요일</label>
              <UiSelectDropdown v-model="teamForm.defaultDOW" :options="dowOptions" placeholder="선택 안 함" min-width="100%" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label">시작 시간</label>
                <input v-model="teamForm.defaultStartAt" type="time" class="input" />
              </div>
              <div>
                <label class="label">종료 시간</label>
                <input v-model="teamForm.defaultEndAt" type="time" class="input" />
              </div>
            </div>
          </div>
        </div>

        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!teamForm.name.trim() || !teamForm.branchId || isSaving" @click="handleSaveTeam">
            {{ isSaving ? '저장 중...' : '저장' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSaving" @click="closeTeamModal">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
