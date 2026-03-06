<script setup lang="ts">
import type { Branch, Team, AddressData } from '~/types';
import { isApiErrorHandled } from '~/composables/useApi';

const { isAdmin } = useAuth();
const { branches, getTeamsByBranch, loadBranches, loadTeams, createBranch, updateBranch, deleteBranch, createTeam, updateTeam, deleteTeam } =
  useBranches();

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard');
    return;
  }
  await Promise.all([loadBranches(), loadTeams()]);
});

// 확장된 지점 ID들
const expandedBranchIds = ref<Set<number>>(new Set());

// 지점 확장/축소 토글
const toggleBranch = (branchId: number) => {
  if (expandedBranchIds.value.has(branchId)) {
    expandedBranchIds.value.delete(branchId);
  } else {
    expandedBranchIds.value.add(branchId);
  }
};

// 모달 상태
const showBranchModal = ref(false);
const showTeamModal = ref(false);
const editingBranch = ref<Branch | null>(null);
const editingTeam = ref<{ team: Team | null; branchId: number | null }>({ team: null, branchId: null });

// 폼 데이터
const branchForm = ref({
  name: '',
  address: '',
  latitude: undefined as number | undefined,
  longitude: undefined as number | undefined,
});
const teamForm = ref({
  name: '',
  branchId: 0,
  defaultStartAt: '',
  defaultEndAt: '',
  defaultDOW: 1,
});

// 지점 생성/수정 모달 열기
const openBranchModal = (branch?: Branch) => {
  if (branch) {
    editingBranch.value = branch;
    branchForm.value = {
      name: branch.name,
      address: branch.address || '',
      latitude: branch.latitude,
      longitude: branch.longitude,
    };
  } else {
    editingBranch.value = null;
    branchForm.value = {
      name: '',
      address: '',
      latitude: undefined,
      longitude: undefined,
    };
  }
  showBranchModal.value = true;
};

// 팀 생성/수정 모달 열기
const openTeamModal = (branchId: number, team?: Team) => {
  if (team) {
    editingTeam.value = { team, branchId };
    teamForm.value = {
      name: team.name,
      branchId: team.branchId || branchId,
      defaultStartAt: team.defaultStartAt || '',
      defaultEndAt: team.defaultEndAt || '',
      defaultDOW: team.defaultDOW || 1,
    };
  } else {
    editingTeam.value = { team: null, branchId };
    teamForm.value = {
      name: '',
      branchId,
      defaultStartAt: '',
      defaultEndAt: '',
      defaultDOW: 1,
    };
  }
  showTeamModal.value = true;
};

// 지점 저장
const isSaving = ref(false);
const handleSaveBranch = async () => {
  if (isSaving.value) return;

  try {
    isSaving.value = true;
    if (editingBranch.value) {
      await updateBranch(editingBranch.value.id, branchForm.value);
    } else {
      await createBranch(branchForm.value);
    }
    showBranchModal.value = false;
    await loadBranches();
  } catch (error) {
    if (!isApiErrorHandled(error)) alert('저장 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 팀 저장
const handleSaveTeam = async () => {
  if (isSaving.value) return;

  try {
    isSaving.value = true;
    if (editingTeam.value.team) {
      await updateTeam(editingTeam.value.team.id, teamForm.value);
    } else {
      await createTeam(teamForm.value);
    }
    showTeamModal.value = false;
    await loadTeams();
  } catch (error) {
    if (!isApiErrorHandled(error)) alert('저장 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 지점 삭제
const handleDeleteBranch = async (branch: Branch) => {
  const teams = getTeamsByBranch(branch.id);
  if (teams.length > 0) {
    alert(`${branch.name}에 ${teams.length}개의 팀이 있습니다. 먼저 팀을 삭제해주세요.`);
    return;
  }

  if (!confirm(`${branch.name}을(를) 삭제하시겠습니까?`)) return;

  try {
    await deleteBranch(branch.id);
    await loadBranches();
  } catch (error) {
    if (!isApiErrorHandled(error)) alert('삭제 중 오류가 발생했습니다.');
  }
};

// 팀 삭제
const handleDeleteTeam = async (team: Team) => {
  if (!confirm(`${team.name}을(를) 삭제하시겠습니까?`)) return;

  try {
    await deleteTeam(team.id);
    await loadTeams();
  } catch (error) {
    if (!isApiErrorHandled(error)) alert('삭제 중 오류가 발생했습니다.');
  }
};

// 주소 선택 핸들러
const handleAddressSelect = (addressData: AddressData) => {
  branchForm.value.address = addressData.address;
  branchForm.value.latitude = addressData.latitude;
  branchForm.value.longitude = addressData.longitude;
};

// 날짜 포맷
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// 지점 옵션
const branchOptions = computed(() => [
  { value: 0, label: '지점을 선택하세요' },
  ...branches.value.map((b) => ({ value: b.id, label: b.name })),
]);

// 요일 옵션
const dowOptions = [
  { value: '', label: '선택 안 함' },
  { value: '1', label: '월요일' },
  { value: '2', label: '화요일' },
  { value: '3', label: '수요일' },
  { value: '4', label: '목요일' },
  { value: '5', label: '금요일' },
  { value: '6', label: '토요일' },
  { value: '0', label: '일요일' },
];
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">지점 관리</h1>
        <p class="text-sm text-gray-500 mt-1">지점과 팀을 관리합니다</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/org/teams" class="btn btn-outline flex items-center gap-2">
          <IconBase name="users" class="w-4 h-4" />
          팀 관리
        </NuxtLink>
        <button class="btn btn-primary flex items-center gap-2" @click="openBranchModal()">
          <IconBase name="plus" class="w-5 h-5" />
          지점 추가
        </button>
      </div>
    </div>

    <!-- 지점 목록 -->
    <div class="space-y-4">
      <div v-for="branch in branches" :key="branch.id" class="card overflow-hidden">
        <!-- 지점 헤더 -->
        <div class="p-4 bg-white">
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-4 flex-1">
              <button
                @click="toggleBranch(branch.id)"
                class="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center hover:bg-blue-200 transition-colors flex-shrink-0"
              >
                <IconBase :name="expandedBranchIds.has(branch.id) ? 'chevron-down' : 'chevron-right'" class="w-5 h-5 text-blue-600" />
              </button>
              <div class="flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="font-semibold text-gray-900">{{ branch.name }}</h3>
                  <span class="badge badge-blue"> 팀 {{ getTeamsByBranch(branch.id).length }}개 </span>
                </div>
                <p v-if="branch.address" class="text-sm text-gray-500 mt-1">
                  {{ branch.address }}
                </p>
                <p class="text-xs text-gray-400 mt-1">생성일: {{ formatDate(branch.createdAt) }}</p>
              </div>
            </div>

            <div class="flex gap-2 flex-shrink-0">
              <button class="btn btn-outline text-sm" @click="openBranchModal(branch)">수정</button>
              <button class="btn btn-outline text-sm text-red-600 border-red-300 hover:bg-red-50" @click="handleDeleteBranch(branch)">삭제</button>
            </div>
          </div>
        </div>

        <!-- 팀 목록 (확장 시) -->
        <div v-if="expandedBranchIds.has(branch.id)" class="border-t border-gray-200 bg-gray-50">
          <div class="p-4">
            <div class="flex items-center justify-between mb-3">
              <h4 class="text-sm font-medium text-gray-700">팀 목록</h4>
              <button class="btn btn-primary flex items-center gap-2" @click="openTeamModal(branch.id)">
                <IconBase name="plus" class="w-4 h-4 mr-1" />
                팀 추가
              </button>
            </div>

            <div class="space-y-2">
              <div v-for="team in getTeamsByBranch(branch.id)" :key="team.id" class="bg-white rounded-lg p-3 hover:shadow-sm transition-shadow">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                      <IconBase name="users" class="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p class="font-medium text-gray-900">{{ team.name }}</p>
                      <p class="text-xs text-gray-500">{{ team.memberCount || 0 }}명</p>
                    </div>
                  </div>

                  <div class="flex gap-2">
                    <NuxtLink :to="`/org/teams/${team.id}`" class="btn btn-sm btn-outline"> 상세 </NuxtLink>
                    <button class="btn btn-sm btn-outline" @click="openTeamModal(branch.id, team)">수정</button>
                    <button class="btn btn-sm btn-outline text-red-600 border-red-300 hover:bg-red-50" @click="handleDeleteTeam(team)">삭제</button>
                  </div>
                </div>
              </div>

              <div v-if="getTeamsByBranch(branch.id).length === 0" class="text-center py-8 text-gray-500 text-sm">등록된 팀이 없습니다</div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="branches.length === 0" class="card p-8 text-center text-gray-500">등록된 지점이 없습니다</div>
    </div>

    <!-- 지점 생성/수정 모달 -->
    <div v-if="showBranchModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" @click.self="showBranchModal = false">
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">
          {{ editingBranch ? '지점 수정' : '지점 추가' }}
        </h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 지점명 <span class="text-red-500">*</span> </label>
            <input
              v-model="branchForm.name"
              type="text"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="강남점"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 주소 </label>
            <AddressInput v-model="branchForm.address" placeholder="주소를 검색하세요" :disabled="isSaving" @select="handleAddressSelect" />
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!branchForm.name || isSaving" @click="handleSaveBranch">
            {{ isSaving ? '저장 중...' : '저장' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSaving" @click="showBranchModal = false">취소</button>
        </div>
      </div>
    </div>

    <!-- 팀 생성/수정 모달 -->
    <div v-if="showTeamModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" @click.self="showTeamModal = false">
      <div class="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">
          {{ editingTeam.team ? '팀 수정' : '팀 추가' }}
        </h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 팀명 <span class="text-red-500">*</span> </label>
            <input
              v-model="teamForm.name"
              type="text"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="A팀"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 소속 지점 <span class="text-red-500">*</span> </label>
            <UiSelectDropdown v-model="teamForm.branchId" :options="branchOptions" placeholder="지점을 선택하세요" min-width="100%" />
          </div>

          <!-- 기본 수업 정보 -->
          <div class="pt-4 border-t border-gray-200">
            <h4 class="text-sm font-medium text-gray-700 mb-3">기본 수업 설정</h4>

            <div class="space-y-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1"> 기본 요일 </label>
                <UiSelectDropdown v-model="teamForm.defaultDOW" :options="dowOptions" placeholder="선택 안 함" min-width="100%" />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1"> 시작 시간 </label>
                  <input
                    v-model="teamForm.defaultStartAt"
                    type="time"
                    class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1"> 종료 시간 </label>
                  <input
                    v-model="teamForm.defaultEndAt"
                    type="time"
                    class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div class="text-xs text-gray-500 bg-gray-50 p-2 rounded">💡 기본 수업 정보는 새 수업 생성 시 자동으로 적용됩니다.</div>
            </div>
          </div>
        </div>
        <div class="flex gap-2 mt-6">
          <button class="btn btn-primary flex-1" :disabled="!teamForm.name || !teamForm.branchId || isSaving" @click="handleSaveTeam">
            {{ isSaving ? '저장 중...' : '저장' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSaving" @click="showTeamModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
