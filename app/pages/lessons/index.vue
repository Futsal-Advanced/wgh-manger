<script setup lang="ts">
import type { Lesson, LessonType, LessonStatus, LessonCreateRequest, AttendanceStatus } from '~/types';
import { isApiErrorHandled } from '~/composables/useApi';

const route = useRoute();
const { isStaff } = useAuth();
const { lessons, loadLessons, createLesson, updateLesson, deleteLesson, isLoading, getLessonById } = useLessons();
const { teams, loadTeams, getBranchName } = useBranches();
const { useAttendancesQuery, updateAttendance, isUpdating } = useAttendances();

// 뷰 모드
const viewMode = ref<'table' | 'calendar'>('calendar');

// 필터 상태
const selectedDate = ref('');
const selectedYearMonth = ref('');
const filterType = ref<LessonType | ''>('');
const filterStatus = ref<LessonStatus | ''>('');
const filterTeamId = ref<number | null>(null);

// 캘린더 선택 날짜
const calendarSelectedDate = ref<Date>(new Date());

// 모달 상태
const showCreateModal = ref(false);
const showEditModal = ref(false);
const selectedLesson = ref<Lesson | null>(null);

// 드로어 상태
const isDrawerOpen = ref(false);
const drawerTab = ref<'info' | 'attendance'>('info'); // 드로어 탭

// 폼 데이터
const lessonForm = ref<LessonCreateRequest>({
  type: 'TEAM_LESSON',
  title: '',
  startAt: '',
  endAt: '',
  status: 'OPEN',
});

// 반복 생성 옵션
const repeatEnabled = ref(false);
const repeatDOW = ref<number>(0); // 0: 일요일, 1: 월요일, ... 6: 토요일

// 요일 라벨
const dowLabels: Record<number, string> = {
  0: '일요일',
  1: '월요일',
  2: '화요일',
  3: '수요일',
  4: '목요일',
  5: '금요일',
  6: '토요일',
};

// 선택된 팀 정보
const selectedTeam = computed(() => {
  if (!lessonForm.value.teamId) return null;
  return teams.value.find((t) => t.id === lessonForm.value.teamId) || null;
});

// 팀 선택 시 기본 시간 및 요일 설정
watch(
  () => lessonForm.value.teamId,
  (teamId) => {
    if (!teamId || lessonForm.value.type !== 'TEAM_LESSON') return;

    const team = teams.value.find((t) => t.id === teamId);
    if (!team) return;

    // 기본 시간 설정
    if (team.defaultStartAt && team.defaultEndAt) {
      // 현재 선택된 날짜 또는 오늘 날짜 사용
      const baseDate = lessonForm.value.startAt ? lessonForm.value.startAt.split('T')[0] : new Date().toISOString().split('T')[0];
      lessonForm.value.startAt = `${baseDate}T${team.defaultStartAt}`;
      lessonForm.value.endAt = `${baseDate}T${team.defaultEndAt}`;
    }

    // 기본 요일 설정 및 반복 활성화
    if (team.defaultDOW !== undefined && team.defaultDOW !== null) {
      repeatDOW.value = team.defaultDOW;
      repeatEnabled.value = true;
    } else {
      repeatEnabled.value = false;
    }
  },
);

// 수업 타입 변경 시 반복 옵션 초기화
watch(
  () => lessonForm.value.type,
  (type) => {
    if (type === 'TEAM_LESSON') {
      // 팀 수업: 팀이 선택되어 있으면 반복 활성화
      if (selectedTeam.value?.defaultDOW !== undefined) {
        repeatEnabled.value = true;
        repeatDOW.value = selectedTeam.value.defaultDOW;
      }
    } else {
      // 오픈 수업: 기본 비활성화
      repeatEnabled.value = false;
      repeatDOW.value = 0;
    }
  },
);

// 현재 월의 특정 요일에 해당하는 모든 날짜 구하기
const getDatesForDOWInMonth = (year: number, month: number, dow: number): Date[] => {
  const dates: Date[] = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  // 첫 번째 해당 요일 찾기
  let current = new Date(firstDay);
  while (current.getDay() !== dow) {
    current.setDate(current.getDate() + 1);
  }

  // 해당 월의 모든 해당 요일 수집
  while (current <= lastDay) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 7);
  }

  return dates;
};

// 권한 체크 및 데이터 로드
onMounted(async () => {
  if (!isStaff.value) {
    await navigateTo('/dashboard');
    return;
  }
  // 현재 월로 초기화
  const now = new Date();
  selectedYearMonth.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  await loadTeams();
  await loadLessonsWithFilters();

  // URL에 lessonId가 있으면 해당 수업 상세 열기
  const lessonId = route.query.lessonId;
  if (lessonId) {
    try {
      const lesson = await getLessonById(Number(lessonId));
      if (lesson) {
        selectedLesson.value = lesson;
        drawerTab.value = 'info';
        isDrawerOpen.value = true;
      }
    } catch (error) {
      console.error('Failed to load lesson:', error);
    }
  }
});

// 필터 적용하여 수업 로드
const loadLessonsWithFilters = async () => {
  await loadLessons({
    yearMonth: selectedYearMonth.value || undefined,
    date: selectedDate.value || undefined,
  });
};

// 필터 변경 시 재로드
watch([selectedYearMonth, selectedDate], () => {
  loadLessonsWithFilters();
});

// 필터링된 수업 목록 (클라이언트 사이드)
const filteredLessons = computed(() => {
  let result = [...lessons.value];

  if (filterType.value) {
    result = result.filter((l) => l.type === filterType.value);
  }

  if (filterStatus.value) {
    result = result.filter((l) => l.status === filterStatus.value);
  }

  if (filterTeamId.value) {
    result = result.filter((l) => l.teamId === filterTeamId.value);
  }

  // 시작 시간 기준 정렬
  return result.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
});

// 월 변경 핸들러 (캘린더용)
const handleMonthChange = async (year: number, month: number) => {
  const yearMonth = `${year}-${String(month + 1).padStart(2, '0')}`;
  await loadLessons({ yearMonth });
};

// 수업 클릭 핸들러
const handleLessonClick = (lesson: Lesson) => {
  selectedLesson.value = lesson;
  drawerTab.value = 'info'; // 기본은 정보 탭
  isDrawerOpen.value = true;
};

// 드로어 닫기
const closeDrawer = () => {
  isDrawerOpen.value = false;
  selectedLesson.value = null;
  drawerTab.value = 'info';
};

// 출석 관리 (Vue Query)
const selectedLessonId = computed(() => selectedLesson.value?.id || 0);
const {
  attendances,
  isLoading: isLoadingAttendances,
  isFetching: isFetchingAttendances,
  refetch: refetchAttendances,
  formattedLastUpdated: attendancesLastUpdated,
} = useAttendancesQuery(selectedLessonId);

// 출석 상태 라벨
const attendanceStatusLabels: Record<AttendanceStatus, string> = {
  PENDING: '대기',
  ATTENDED: '출석',
  ABSENT: '결석',
};

// 출석 상태 배지 클래스
const getAttendanceStatusBadgeClass = (status: AttendanceStatus) => {
  const classMap: Record<AttendanceStatus, string> = {
    PENDING: 'badge-yellow',
    ATTENDED: 'badge-green',
    ABSENT: 'badge-red',
  };
  return classMap[status] || 'badge-gray';
};

// 출석 체크 핸들러
const handleAttendanceCheck = async (userId: number | undefined, status: AttendanceStatus) => {
  if (!selectedLesson.value) return;
  if (userId === undefined) return;

  try {
    await updateAttendance(selectedLesson.value.id, userId, status);
  } catch (error) {
    console.error('Failed to update attendance:', error);
    if (!isApiErrorHandled(error)) alert('출석 체크 중 오류가 발생했습니다.');
  }
};

// 출석 새로고침
const handleRefreshAttendances = async () => {
  await refetchAttendances();
};

// 수업 생성 모달 열기
const openCreateModal = () => {
  // 캘린더에서 선택된 날짜를 YYYY-MM-DD 형식으로 변환
  const selectedDate = calendarSelectedDate.value;
  const year = selectedDate.getFullYear();
  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const day = String(selectedDate.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;

  lessonForm.value = {
    type: 'TEAM_LESSON',
    title: '',
    startAt: `${dateStr}T20:00`,
    endAt: `${dateStr}T22:00`,
    status: 'OPEN',
  };
  repeatEnabled.value = false;
  repeatDOW.value = 0;
  showCreateModal.value = true;
};

// 수업 수정 모달 열기
const openEditModal = () => {
  if (!selectedLesson.value) return;

  lessonForm.value = {
    type: selectedLesson.value.type,
    title: selectedLesson.value.title,
    startAt: selectedLesson.value.startAt,
    endAt: selectedLesson.value.endAt,
    status: selectedLesson.value.status,
    teamId: selectedLesson.value.teamId,
    capacity: selectedLesson.value.capacity,
  };

  showEditModal.value = true;
};

// 수업 저장
const isSaving = ref(false);
const handleCreateLesson = async () => {
  if (isSaving.value) return;

  try {
    isSaving.value = true;

    // 팀 수업인 경우 teamId 필수
    if (lessonForm.value.type === 'TEAM_LESSON' && !lessonForm.value.teamId) {
      alert('팀을 선택해주세요.');
      return;
    }

    // 오픈 수업인 경우 capacity 필수
    if (lessonForm.value.type === 'OPEN_LESSON' && !lessonForm.value.capacity) {
      alert('정원을 입력해주세요.');
      return;
    }

    // 반복 생성이 활성화된 경우
    if (repeatEnabled.value && lessonForm.value.startAt) {
      const startDate = new Date(lessonForm.value.startAt);
      const year = startDate.getFullYear();
      const month = startDate.getMonth();

      // 시작 시간과 종료 시간에서 시간 부분만 추출
      const startTime = lessonForm.value.startAt.split('T')[1] || '00:00';
      const endTime = lessonForm.value.endAt.split('T')[1] || '00:00';

      // 해당 월의 모든 해당 요일 날짜 가져오기
      const dates = getDatesForDOWInMonth(year, month, repeatDOW.value);

      // 각 날짜에 대해 수업 생성
      let createdCount = 0;
      for (const date of dates) {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const lessonData: LessonCreateRequest = {
          ...lessonForm.value,
          startAt: `${dateStr}T${startTime}`,
          endAt: `${dateStr}T${endTime}`,
        };

        try {
          await createLesson(lessonData);
          createdCount++;
        } catch (error) {
          console.error(`Failed to create lesson for ${dateStr}:`, error);
        }
      }

      showCreateModal.value = false;
      await loadLessonsWithFilters();
      alert(`${createdCount}개의 수업이 생성되었습니다.`);
    } else {
      // 단일 수업 생성
      await createLesson(lessonForm.value);
      showCreateModal.value = false;
      await loadLessonsWithFilters();
      alert('수업이 생성되었습니다.');
    }
  } catch (error) {
    console.error('Failed to create lesson:', error);
    if (!isApiErrorHandled(error)) alert('수업 생성 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 수업 수정
const handleUpdateLesson = async () => {
  if (!selectedLesson.value || isSaving.value) return;

  try {
    isSaving.value = true;
    await updateLesson(selectedLesson.value.id, lessonForm.value);
    showEditModal.value = false;
    isDrawerOpen.value = false;
    await loadLessonsWithFilters();
    alert('수업이 수정되었습니다.');
  } catch (error) {
    console.error('Failed to update lesson:', error);
    if (!isApiErrorHandled(error)) alert('수업 수정 중 오류가 발생했습니다.');
  } finally {
    isSaving.value = false;
  }
};

// 수업 삭제
const handleDeleteLesson = async (lesson?: Lesson) => {
  const targetLesson = lesson || selectedLesson.value;
  if (!targetLesson) return;
  if (!confirm(`${targetLesson.title}을(를) 삭제하시겠습니까?`)) return;

  try {
    await deleteLesson(targetLesson.id);
    if (isDrawerOpen.value) {
      isDrawerOpen.value = false;
    }
    await loadLessonsWithFilters();
    alert('수업이 삭제되었습니다.');
  } catch (error) {
    console.error('Failed to delete lesson:', error);
    if (!isApiErrorHandled(error)) alert('삭제 중 오류가 발생했습니다.');
  }
};

// 날짜/시간 포맷
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const formatTime = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

// 수업 타입 라벨
const lessonTypeLabels: Record<LessonType, string> = {
  TEAM_LESSON: '팀 수업',
  OPEN_LESSON: '오픈 수업',
};

// 수업 상태 라벨
const lessonStatusLabels: Record<LessonStatus, string> = {
  OPEN: '모집중',
  CLOSED: '마감',
  CANCELLED: '취소됨',
};

// 타입 → 색상
const getTypeClass = (type: string) => {
  return type === 'TEAM_LESSON' ? 'badge-blue' : 'badge-green';
};

// 상태 → 색상
const getStatusClass = (status: string) => {
  switch (status) {
    case 'OPEN':
      return 'text-green-600';
    case 'CLOSED':
      return 'text-gray-500';
    case 'CANCELLED':
      return 'text-red-600';
    default:
      return 'text-gray-500';
  }
};

// 필터 초기화
const resetFilters = () => {
  selectedDate.value = '';
  filterType.value = '';
  filterStatus.value = '';
  filterTeamId.value = null;
};

// 수업 타입 옵션
const lessonTypeOptions = [
  { value: '', label: '전체 타입' },
  { value: 'TEAM_LESSON', label: '팀 수업' },
  { value: 'OPEN_LESSON', label: '오픈 수업' },
];

// 수업 상태 옵션
const lessonStatusOptions = [
  { value: '', label: '전체 상태' },
  { value: 'OPEN', label: '모집중' },
  { value: 'CLOSED', label: '마감' },
  { value: 'CANCELLED', label: '취소됨' },
];

// 팀 옵션
const teamOptions = computed(() => [
  { value: null, label: '전체 팀' },
  ...teams.value.map((t) => ({
    value: t.id,
    label: `${getBranchName(t.branchId || 0)} - ${t.name}`,
  })),
]);

// 모달용 수업 타입 옵션
const lessonTypeOptionsForModal = [
  { value: 'TEAM_LESSON', label: '팀 수업' },
  { value: 'OPEN_LESSON', label: '오픈 수업' },
];

// 모달용 팀 옵션
const teamOptionsForModal = computed(() => [
  { value: undefined, label: '팀을 선택하세요' },
  ...teams.value.map((t) => ({
    value: t.id,
    label: `${getBranchName(t.branchId || 0)} - ${t.name}`,
  })),
]);

// 요일 옵션
const dowOptions = [
  { value: 0, label: '일요일' },
  { value: 1, label: '월요일' },
  { value: 2, label: '화요일' },
  { value: 3, label: '수요일' },
  { value: 4, label: '목요일' },
  { value: 5, label: '금요일' },
  { value: 6, label: '토요일' },
];

// 모달용 상태 옵션
const lessonStatusOptionsForModal = [
  { value: 'OPEN', label: '모집중' },
  { value: 'CLOSED', label: '마감' },
  { value: 'CANCELLED', label: '취소됨' },
];
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div>
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">수업 관리</h1>
        <button class="hidden sm:flex btn btn-primary items-center gap-2" @click="openCreateModal">
          <IconBase name="plus" class="w-5 h-5" />
          수업 생성
        </button>
      </div>
      <div class="flex items-center justify-between mt-1">
        <p class="text-sm text-gray-500">전체 수업을 관리합니다</p>
        <button class="sm:hidden btn btn-primary btn-sm flex items-center gap-1" @click="openCreateModal">
          <IconBase name="plus" class="w-4 h-4" />
          수업 생성
        </button>
      </div>
    </div>

    <!-- 뷰 모드 탭 -->
    <div class="card">
      <div class="flex border-b border-gray-200">
        <button
          class="flex-1 sm:flex-initial px-6 py-3 text-sm font-medium border-b-2 transition-colors"
          :class="viewMode === 'calendar' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="viewMode = 'calendar'"
        >
          <div class="flex items-center justify-center gap-2">
            <IconBase name="calendar" class="w-4 h-4" />
            <span>캘린더</span>
          </div>
        </button>
        <button
          class="flex-1 sm:flex-initial px-6 py-3 text-sm font-medium border-b-2 transition-colors"
          :class="viewMode === 'table' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="viewMode = 'table'"
        >
          <div class="flex items-center justify-center gap-2">
            <IconBase name="list" class="w-4 h-4" />
            <span>목록</span>
          </div>
        </button>
      </div>
    </div>

    <!-- 캘린더 뷰 -->
    <div v-if="viewMode === 'calendar'">
      <CalendarLessonCalendar
        :lessons="lessons"
        v-model:selected-date="calendarSelectedDate"
        :show-filters="true"
        @lesson-click="handleLessonClick"
        @month-change="handleMonthChange"
      />
    </div>

    <!-- 테이블 뷰 -->
    <div v-else>
      <!-- 필터 -->
      <div class="card p-4">
        <div class="flex flex-col gap-4">
          <!-- 날짜 필터 -->
          <div class="flex flex-wrap gap-2">
            <div>
              <label class="block text-xs text-gray-600 mb-1">조회 월</label>
              <input v-model="selectedYearMonth" type="month" class="text-base border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label class="block text-xs text-gray-600 mb-1">조회 일자</label>
              <input v-model="selectedDate" type="date" class="text-base border border-gray-300 rounded-lg px-3 py-2" />
            </div>
          </div>

          <!-- 기타 필터 -->
          <div class="flex flex-wrap gap-2">
            <UiSelectDropdown v-model="filterType" :options="lessonTypeOptions" placeholder="전체 타입" min-width="120px" />
            <UiSelectDropdown v-model="filterStatus" :options="lessonStatusOptions" placeholder="전체 상태" min-width="120px" />
            <UiSelectDropdown v-model="filterTeamId" :options="teamOptions" placeholder="전체 팀" min-width="160px" />

            <button class="text-sm text-gray-500 hover:text-gray-700 px-3 py-2" @click="resetFilters">초기화</button>

            <span class="text-sm text-gray-500 px-3 py-2"> {{ filteredLessons.length }}개 수업 </span>
          </div>
        </div>
      </div>

      <!-- 수업 목록 -->
      <div class="card">
        <div v-if="isLoading" class="p-8 text-center">
          <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
          <p class="text-gray-500 mt-4">로딩 중...</p>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">수업명</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">타입</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">팀</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">시작 시간</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">정원/신청</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">상태</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">작업</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="lesson in filteredLessons" :key="lesson.id" class="hover:bg-gray-50 cursor-pointer" @click="handleLessonClick(lesson)">
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2">
                    <div
                      class="w-8 h-8 rounded-lg flex items-center justify-center"
                      :class="lesson.type === 'TEAM_LESSON' ? 'bg-blue-100' : 'bg-green-100'"
                    >
                      <IconBase
                        :name="lesson.type === 'TEAM_LESSON' ? 'users' : 'calendar'"
                        class="w-4 h-4"
                        :class="lesson.type === 'TEAM_LESSON' ? 'text-blue-600' : 'text-green-600'"
                      />
                    </div>
                    <span class="font-medium text-gray-900">{{ lesson.title }}</span>
                  </div>
                </td>
                <td class="px-4 py-3">
                  <span class="badge" :class="lesson.type === 'TEAM_LESSON' ? 'badge-blue' : 'badge-green'">
                    {{ lessonTypeLabels[lesson.type] }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span v-if="lesson.teamName" class="text-gray-700">{{ lesson.teamName }}</span>
                  <span v-else class="text-gray-400">-</span>
                </td>
                <td class="px-4 py-3">
                  <div class="text-gray-900">{{ formatDate(lesson.startAt) }}</div>
                  <div class="text-sm text-gray-500">{{ formatTime(lesson.startAt) }} - {{ formatTime(lesson.endAt) }}</div>
                </td>
                <td class="px-4 py-3">
                  <span class="text-gray-900"> {{ lesson.enrolledCount }} / {{ lesson.capacity }}명 </span>
                </td>
                <td class="px-4 py-3">
                  <span
                    class="badge"
                    :class="{
                      'badge-green': lesson.status === 'OPEN',
                      'badge-gray': lesson.status === 'CLOSED',
                      'badge-red': lesson.status === 'CANCELLED',
                    }"
                  >
                    {{ lessonStatusLabels[lesson.status] }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right" @click.stop>
                  <div class="flex items-center justify-end gap-2">
                    <button class="btn btn-sm btn-outline text-red-600 border-red-300 hover:bg-red-50" @click="handleDeleteLesson(lesson)">
                      삭제
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <div v-if="!isLoading && filteredLessons.length === 0" class="p-8 text-center text-gray-500">
            <p v-if="selectedYearMonth || selectedDate">해당 기간에 등록된 수업이 없습니다</p>
            <p v-else>등록된 수업이 없습니다</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 수업 상세 드로어 (모바일 최적화) -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition ease-out duration-300"
        enter-from-class="translate-x-full"
        enter-to-class="translate-x-0"
        leave-active-class="transition ease-in duration-200"
        leave-from-class="translate-x-0"
        leave-to-class="translate-x-full"
      >
        <div v-if="isDrawerOpen && selectedLesson" class="fixed inset-y-0 right-0 w-full md:w-[640px] bg-white shadow-xl z-50 flex flex-col">
          <!-- 드로어 헤더 -->
          <div class="p-4 border-b border-gray-200">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-lg font-semibold text-gray-900">{{ selectedLesson.title }}</h2>
              <button class="p-2 hover:bg-gray-100 rounded-lg -mr-2" @click="closeDrawer">
                <IconBase name="x" class="w-5 h-5" />
              </button>
            </div>

            <!-- 탭 -->
            <div class="flex gap-2">
              <button
                class="flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors"
                :class="drawerTab === 'info' ? 'bg-primary-100 text-primary-700' : 'text-gray-600 hover:bg-gray-100'"
                @click="drawerTab = 'info'"
              >
                <div class="flex items-center justify-center gap-2">
                  <IconBase name="info" class="w-4 h-4" />
                  <span>수업 정보</span>
                </div>
              </button>
              <button
                class="flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors"
                :class="drawerTab === 'attendance' ? 'bg-primary-100 text-primary-700' : 'text-gray-600 hover:bg-gray-100'"
                @click="drawerTab = 'attendance'"
              >
                <div class="flex items-center justify-center gap-2">
                  <IconBase name="user-check" class="w-4 h-4" />
                  <span>출석 관리</span>
                  <span v-if="attendances.length > 0" class="text-xs bg-white px-1.5 py-0.5 rounded">
                    {{ attendances.length }}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <!-- 컨텐츠 -->
          <div class="flex-1 overflow-y-auto">
            <!-- 수업 정보 탭 -->
            <div v-if="drawerTab === 'info'" class="p-4">
              <div class="space-y-4">
                <div>
                  <span class="badge" :class="getTypeClass(selectedLesson.type)">
                    {{ lessonTypeLabels[selectedLesson.type] }}
                  </span>
                  <span
                    class="badge ml-2"
                    :class="{
                      'badge-green': selectedLesson.status === 'OPEN',
                      'badge-gray': selectedLesson.status === 'CLOSED',
                      'badge-red': selectedLesson.status === 'CANCELLED',
                    }"
                  >
                    {{ lessonStatusLabels[selectedLesson.status] }}
                  </span>
                </div>

                <div class="space-y-3">
                  <div class="flex items-start gap-3">
                    <IconBase name="clock" class="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                    <div>
                      <p class="font-medium text-gray-900">
                        {{ formatDate(selectedLesson.startAt) }}
                      </p>
                      <p class="text-sm text-gray-500">{{ formatTime(selectedLesson.startAt) }} - {{ formatTime(selectedLesson.endAt) }}</p>
                    </div>
                  </div>

                  <div v-if="selectedLesson.teamName" class="flex items-start gap-3">
                    <IconBase name="users" class="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                    <div>
                      <p class="font-medium text-gray-900">{{ selectedLesson.teamName }}</p>
                    </div>
                  </div>

                  <div class="flex items-start gap-3">
                    <IconBase name="user-check" class="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                    <div>
                      <p class="font-medium text-gray-900">{{ selectedLesson.enrolledCount }} / {{ selectedLesson.capacity }}명</p>
                      <p v-if="selectedLesson.enrolledCount >= selectedLesson.capacity" class="text-sm text-yellow-600">정원 초과</p>
                      <p v-else class="text-sm text-gray-500">{{ selectedLesson.capacity - selectedLesson.enrolledCount }}명 여유</p>
                    </div>
                  </div>
                </div>

                <div class="pt-4 border-t border-gray-200 flex gap-2">
                  <button class="btn btn-outline flex-1 flex items-center justify-center" @click="openEditModal">
                    <IconBase name="edit" class="w-4 h-4 mr-1" />
                    수정
                  </button>
                  <button
                    class="btn btn-outline flex items-center justify-center text-red-600 border-red-300 hover:bg-red-50"
                    @click="handleDeleteLesson()"
                  >
                    <IconBase name="trash" class="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <!-- 출석 관리 탭 -->
            <div v-else-if="drawerTab === 'attendance'">
              <!-- 출석 통계 및 새로고침 -->
              <div class="p-4 bg-gray-50 border-b border-gray-200">
                <div class="flex items-center justify-between mb-3">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-medium text-gray-700">총 {{ attendances.length }}명</span>
                    <span class="text-xs text-gray-400">|</span>
                    <span class="text-sm text-green-600"> 출석 {{ attendances.filter((a) => a.attendanceStatus === 'ATTENDED').length }} </span>
                    <span class="text-sm text-red-600"> 결석 {{ attendances.filter((a) => a.attendanceStatus === 'ABSENT').length }} </span>
                    <span class="text-sm text-yellow-600"> 대기 {{ attendances.filter((a) => a.attendanceStatus === 'PENDING').length }} </span>
                  </div>
                </div>
                <div class="flex items-center justify-between">
                  <span v-if="attendancesLastUpdated" class="text-xs text-gray-500"> {{ attendancesLastUpdated }} 기준 </span>
                  <button
                    class="btn btn-outline text-xs py-1 px-3 flex items-center"
                    :disabled="isFetchingAttendances"
                    @click="handleRefreshAttendances"
                  >
                    <IconBase name="refresh" class="w-3 h-3 mr-1" :class="{ 'animate-spin': isFetchingAttendances }" />
                    {{ isFetchingAttendances ? '새로고침 중...' : '새로고침' }}
                  </button>
                </div>
              </div>

              <!-- 로딩 -->
              <div v-if="isLoadingAttendances" class="p-8 text-center">
                <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
                <p class="text-gray-500 mt-4 text-sm">출석 목록 로딩 중...</p>
              </div>

              <!-- 출석 목록 -->
              <div v-else-if="attendances.length > 0" class="divide-y divide-gray-100">
                <div v-for="attendance in attendances" :key="attendance.id" class="p-4 hover:bg-gray-50 transition-colors">
                  <div class="flex items-start justify-between gap-3 mb-3">
                    <div class="flex items-center gap-3 flex-1 min-w-0">
                      <div class="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span class="text-primary-700 font-medium">
                          {{ attendance.userName.charAt(0) }}
                        </span>
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="font-medium text-gray-900 truncate">{{ attendance.userName }}</p>
                        <p v-if="attendance.checkedAt" class="text-xs text-gray-500 mt-0.5">{{ formatTime(attendance.checkedAt) }} 체크</p>
                      </div>
                    </div>
                    <span class="badge flex-shrink-0" :class="getAttendanceStatusBadgeClass(attendance.attendanceStatus)">
                      {{ attendanceStatusLabels[attendance.attendanceStatus] }}
                    </span>
                  </div>

                  <!-- 출석 체크 버튼 (모바일 최적화) -->
                  <div class="flex gap-2">
                    <button
                      v-if="attendance.attendanceStatus !== 'ATTENDED'"
                      class="btn btn-outline text-sm py-2 flex-1 flex items-center justify-center gap-1 text-green-600 border-green-300 hover:bg-green-50"
                      :disabled="isUpdating"
                      @click="handleAttendanceCheck(attendance.userId, 'ATTENDED')"
                    >
                      <IconBase name="check" class="w-4 h-4" />
                      <span class="text-xs">출석</span>
                    </button>
                    <button
                      v-if="attendance.attendanceStatus !== 'ABSENT'"
                      class="btn btn-outline text-sm py-2 flex-1 flex items-center justify-center gap-1 text-red-600 border-red-300 hover:bg-red-50"
                      :disabled="isUpdating"
                      @click="handleAttendanceCheck(attendance.userId, 'ABSENT')"
                    >
                      <IconBase name="x" class="w-4 h-4" />
                      <span class="text-xs">결석</span>
                    </button>
                    <button
                      v-if="attendance.attendanceStatus !== 'PENDING'"
                      class="btn btn-outline text-sm py-2 flex-1 flex items-center justify-center gap-1"
                      :disabled="isUpdating"
                      @click="handleAttendanceCheck(attendance.userId, 'PENDING')"
                    >
                      <IconBase name="clock" class="w-4 h-4" />
                      <span class="text-xs">대기</span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- 출석자 없음 -->
              <div v-else class="p-8 text-center text-gray-500">
                <IconBase name="users" class="w-12 h-12 mx-auto text-gray-300 mb-2" />
                <p class="text-sm">아직 신청한 회원이 없습니다</p>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- 드로어 오버레이 -->
      <Transition
        enter-active-class="transition ease-out duration-300"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition ease-in duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="isDrawerOpen" class="fixed inset-0 bg-black/50 z-40" @click="closeDrawer" />
      </Transition>
    </Teleport>

    <!-- 수업 생성 모달 -->
    <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" @click.self="showCreateModal = false">
      <div class="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">수업 생성</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 수업 타입 <span class="text-red-500">*</span> </label>
            <UiSelectDropdown v-model="lessonForm.type" :options="lessonTypeOptionsForModal" placeholder="수업 타입 선택" min-width="100%" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 수업명 <span class="text-red-500">*</span> </label>
            <input
              v-model="lessonForm.title"
              type="text"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="A팀 수업"
            />
          </div>

          <div v-if="lessonForm.type === 'TEAM_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1"> 팀 <span class="text-red-500">*</span> </label>
            <UiSelectDropdown v-model="lessonForm.teamId" :options="teamOptionsForModal" placeholder="팀을 선택하세요" min-width="100%" />
          </div>

          <div v-if="lessonForm.type === 'OPEN_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1"> 정원 <span class="text-red-500">*</span> </label>
            <input
              v-model.number="lessonForm.capacity"
              type="number"
              min="1"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="30"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 시작 시간 <span class="text-red-500">*</span> </label>
            <input
              v-model="lessonForm.startAt"
              type="datetime-local"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 종료 시간 <span class="text-red-500">*</span> </label>
            <input
              v-model="lessonForm.endAt"
              type="datetime-local"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <!-- 팀 수업: 반복 생성 옵션 -->
          <div
            v-if="lessonForm.type === 'TEAM_LESSON' && selectedTeam?.defaultDOW !== null && selectedTeam?.defaultDOW !== undefined"
            class="p-3 bg-gray-50 rounded-lg"
          >
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="repeatEnabled" type="checkbox" class="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500" />
              <span class="text-sm font-medium text-gray-700"> {{ new Date().getMonth() + 1 }}월 매주 {{ dowLabels[repeatDOW] }} 반복 생성 </span>
            </label>
            <p v-if="repeatEnabled" class="text-xs text-gray-500 mt-2">
              {{ getDatesForDOWInMonth(new Date().getFullYear(), new Date().getMonth(), repeatDOW).length }}개의 수업이 생성됩니다
            </p>
          </div>

          <!-- 오픈 수업: 반복 생성 옵션 -->
          <div v-if="lessonForm.type === 'OPEN_LESSON'" class="p-3 bg-gray-50 rounded-lg">
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="repeatEnabled" type="checkbox" class="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500" />
              <span class="text-sm font-medium text-gray-700"> {{ new Date().getMonth() + 1 }}월 매주 반복 생성 </span>
            </label>
            <div v-if="repeatEnabled" class="mt-2">
              <UiSelectDropdown v-model="repeatDOW" :options="dowOptions" placeholder="요일 선택" min-width="100%" />
              <p class="text-xs text-gray-500 mt-2">
                {{ getDatesForDOWInMonth(new Date().getFullYear(), new Date().getMonth(), repeatDOW).length }}개의 수업이 생성됩니다
              </p>
            </div>
          </div>
        </div>

        <div class="flex gap-2 mt-6">
          <button
            class="btn btn-primary flex-1"
            :disabled="!lessonForm.title || !lessonForm.startAt || !lessonForm.endAt || isSaving"
            @click="handleCreateLesson"
          >
            {{ isSaving ? '생성 중...' : repeatEnabled ? '반복 생성' : '생성' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSaving" @click="showCreateModal = false">취소</button>
        </div>
      </div>
    </div>

    <!-- 수업 수정 모달 -->
    <div v-if="showEditModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50" @click.self="showEditModal = false">
      <div class="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">수업 수정</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 수업 타입 <span class="text-red-500">*</span> </label>
            <UiSelectDropdown v-model="lessonForm.type" :options="lessonTypeOptionsForModal" placeholder="수업 타입 선택" min-width="100%" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 수업명 <span class="text-red-500">*</span> </label>
            <input
              v-model="lessonForm.title"
              type="text"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="A팀 수업"
            />
          </div>

          <div v-if="lessonForm.type === 'TEAM_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1"> 팀 <span class="text-red-500">*</span> </label>
            <UiSelectDropdown v-model="lessonForm.teamId" :options="teamOptionsForModal" placeholder="팀을 선택하세요" min-width="100%" />
          </div>

          <div v-if="lessonForm.type === 'OPEN_LESSON'">
            <label class="block text-sm font-medium text-gray-700 mb-1"> 정원 <span class="text-red-500">*</span> </label>
            <input
              v-model.number="lessonForm.capacity"
              type="number"
              min="1"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="30"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 시작 시간 <span class="text-red-500">*</span> </label>
            <input
              v-model="lessonForm.startAt"
              type="datetime-local"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 종료 시간 <span class="text-red-500">*</span> </label>
            <input
              v-model="lessonForm.endAt"
              type="datetime-local"
              class="w-full px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1"> 상태 <span class="text-red-500">*</span> </label>
            <UiSelectDropdown v-model="lessonForm.status" :options="lessonStatusOptionsForModal" placeholder="상태 선택" min-width="100%" />
          </div>
        </div>

        <div class="flex gap-2 mt-6">
          <button
            class="btn btn-primary flex-1"
            :disabled="!lessonForm.title || !lessonForm.startAt || !lessonForm.endAt || isSaving"
            @click="handleUpdateLesson"
          >
            {{ isSaving ? '수정 중...' : '수정' }}
          </button>
          <button class="btn btn-outline flex-1" :disabled="isSaving" @click="showEditModal = false">취소</button>
        </div>
      </div>
    </div>
  </div>
</template>
