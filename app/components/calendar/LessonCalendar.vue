<script setup lang="ts">
import type { Lesson, LessonType, LessonStatus } from '~/types';

interface Props {
  lessons: Lesson[];
  selectedDate?: Date;
  showFilters?: boolean;
  showCreateButton?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  selectedDate: () => new Date(),
  showFilters: true,
  showCreateButton: false,
});

const emit = defineEmits<{
  'update:selectedDate': [date: Date];
  'lesson-click': [lesson: Lesson];
  'create-click': [];
  'month-change': [year: number, month: number];
}>();

// 현재 날짜
const today = new Date();
const currentDate = ref(new Date(today.getFullYear(), today.getMonth(), 1));
const internalSelectedDate = ref<Date>(props.selectedDate);

// 필터
const filterType = ref<LessonType | ''>('');
const filterStatus = ref<LessonStatus | ''>('');

// props.selectedDate 변경 감지
watch(
  () => props.selectedDate,
  (newDate) => {
    if (newDate) {
      internalSelectedDate.value = newDate;
    }
  }
);

// 월별 수업 요약
const monthSummary = computed(() => {
  const summary: Record<
    string,
    {
      team: number;
      open: number;
      hasWaitlist: boolean;
    }
  > = {};

  const year = currentDate.value.getFullYear();
  const month = currentDate.value.getMonth();

  // 월의 YYYY-MM 형식 생성
  const monthStr = String(month + 1).padStart(2, '0');
  const yearMonthPrefix = `${year}-${monthStr}`;

  props.lessons.forEach((lesson) => {
    // API 응답 문자열에서 직접 날짜 추출 (타임존 문제 방지)
    const dateKey = lesson.startAt.substring(0, 10);

    // 해당 월의 수업인지 확인
    if (dateKey.startsWith(yearMonthPrefix)) {
      if (!summary[dateKey]) {
        summary[dateKey] = { team: 0, open: 0, hasWaitlist: false };
      }

      if (lesson.type === 'TEAM_LESSON') {
        summary[dateKey].team++;
      } else {
        summary[dateKey].open++;
      }

      // 대기자 있음 체크 (정원 초과 시)
      if (lesson.enrolledCount >= lesson.capacity) {
        summary[dateKey].hasWaitlist = true;
      }
    }
  });

  return summary;
});

// 특정 날짜의 수업 조회
const getLessonsByDate = (date: Date) => {
  // 로컬 날짜를 YYYY-MM-DD 형식으로 변환 (타임존 문제 방지)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;

  return props.lessons
    .filter((lesson) => lesson.startAt.startsWith(dateKey))
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
};

// 선택한 날짜의 수업 목록
const dateClasses = computed(() => {
  let list = getLessonsByDate(internalSelectedDate.value);

  // 타입 필터
  if (filterType.value) {
    list = list.filter((l) => l.type === filterType.value);
  }

  // 상태 필터
  if (filterStatus.value) {
    list = list.filter((l) => l.status === filterStatus.value);
  }

  return list;
});

// 캘린더 날짜 생성
const calendarDays = computed(() => {
  const year = currentDate.value.getFullYear();
  const month = currentDate.value.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const days: { date: Date; isCurrentMonth: boolean; dateKey: string }[] = [];

  // 날짜를 YYYY-MM-DD 형식으로 변환하는 헬퍼 함수
  const formatDateKey = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // 이전 달의 날짜들
  const startDayOfWeek = firstDay.getDay();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const date = new Date(year, month, -i);
    days.push({
      date,
      isCurrentMonth: false,
      dateKey: formatDateKey(date),
    });
  }

  // 이번 달의 날짜들
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const date = new Date(year, month, i);
    days.push({
      date,
      isCurrentMonth: true,
      dateKey: formatDateKey(date),
    });
  }

  // 다음 달의 날짜들 (6주 채우기)
  const remaining = 42 - days.length;
  for (let i = 1; i <= remaining; i++) {
    const date = new Date(year, month + 1, i);
    days.push({
      date,
      isCurrentMonth: false,
      dateKey: formatDateKey(date),
    });
  }

  return days;
});

// 월 네비게이션
const prevMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() - 1, 1);
  emit('month-change', currentDate.value.getFullYear(), currentDate.value.getMonth());
};

const nextMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() + 1, 1);
  emit('month-change', currentDate.value.getFullYear(), currentDate.value.getMonth());
};

const goToToday = () => {
  currentDate.value = new Date(today.getFullYear(), today.getMonth(), 1);
  internalSelectedDate.value = today;
  emit('update:selectedDate', today);
  emit('month-change', currentDate.value.getFullYear(), currentDate.value.getMonth());
};

// 날짜 선택
const handleDateClick = (date: Date) => {
  internalSelectedDate.value = date;
  emit('update:selectedDate', date);
};

// 수업 클릭
const handleLessonClick = (lesson: Lesson) => {
  emit('lesson-click', lesson);
};

// 포맷 함수들
const formatTime = (iso: string) => {
  return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
};

const formatDate = (date: Date) => {
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
};

const formatMonthYear = (date: Date) => {
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' });
};

// 오늘인지 체크
const isToday = (date: Date) => {
  return date.toDateString() === today.toDateString();
};

// 선택된 날짜인지 체크
const isSelected = (date: Date) => {
  return date.toDateString() === internalSelectedDate.value.toDateString();
};

// 타입 라벨
const lessonTypeLabels: Record<LessonType, string> = {
  TEAM_LESSON: '팀수업',
  OPEN_LESSON: '오픈수업',
};

// 상태 라벨
const lessonStatusLabels: Record<LessonStatus, string> = {
  OPEN: '모집중',
  CLOSED: '마감',
  CANCELLED: '취소됨',
};

// 타입 → 색상
const getTypeClass = (type: LessonType) => {
  return type === 'TEAM_LESSON' ? 'badge-blue' : 'badge-green';
};

// 상태 → 색상
const getStatusClass = (status: LessonStatus) => {
  switch (status) {
    case 'OPEN':
      return 'text-green-600';
    case 'CLOSED':
      return 'text-gray-500';
    case 'CANCELLED':
      return 'text-red-600';
  }
};

// 수업 생성 버튼 클릭
const handleCreateClick = () => {
  emit('create-click');
};

// 수업 타입 옵션
const lessonTypeOptions = [
  { value: '', label: '전체 유형' },
  { value: 'TEAM_LESSON', label: '팀수업' },
  { value: 'OPEN_LESSON', label: '오픈수업' },
];

// 수업 상태 옵션
const lessonStatusOptions = [
  { value: '', label: '전체 상태' },
  { value: 'OPEN', label: '모집중' },
  { value: 'CLOSED', label: '마감' },
  { value: 'CANCELLED', label: '취소' },
];
</script>

<template>
  <div class="grid lg:grid-cols-3 gap-6">
    <!-- 캘린더 영역 -->
    <div class="lg:col-span-2 card">
      <!-- 캘린더 헤더 -->
      <div class="p-4 border-b border-gray-100 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <button class="p-2 hover:bg-gray-100 rounded-lg" @click="prevMonth">
            <IconBase name="chevron-left" class="w-5 h-5" />
          </button>
          <h2 class="text-lg font-semibold text-gray-900 min-w-[140px] text-center">
            {{ formatMonthYear(currentDate) }}
          </h2>
          <button class="p-2 hover:bg-gray-100 rounded-lg" @click="nextMonth">
            <IconBase name="chevron-right" class="w-5 h-5" />
          </button>
        </div>
        <div class="flex items-center gap-2">
          <button class="btn btn-secondary text-sm" @click="goToToday">오늘</button>
          <button v-if="showCreateButton" class="btn btn-primary text-sm" @click="handleCreateClick">
            <IconBase name="plus" class="w-4 h-4 mr-1" />
            수업 등록
          </button>
        </div>
      </div>

      <!-- 캘린더 그리드 -->
      <div class="p-4">
        <!-- 요일 헤더 -->
        <div class="grid grid-cols-7 mb-2">
          <div
            v-for="day in ['일', '월', '화', '수', '목', '금', '토']"
            :key="day"
            class="text-center text-sm font-medium text-gray-500 py-2"
            :class="{ 'text-red-500': day === '일', 'text-blue-500': day === '토' }"
          >
            {{ day }}
          </div>
        </div>

        <!-- 날짜 그리드 -->
        <div class="grid grid-cols-7 gap-1">
          <button
            v-for="{ date, isCurrentMonth, dateKey } in calendarDays"
            :key="dateKey"
            class="aspect-square p-1 rounded-lg text-sm transition-colors relative"
            :class="[
              isCurrentMonth ? 'text-gray-900' : 'text-gray-400',
              isSelected(date) ? 'bg-primary-100 text-primary-700' : 'hover:bg-gray-100',
              isToday(date) && !isSelected(date) ? 'ring-2 ring-primary-500 ring-inset' : '',
            ]"
            @click="handleDateClick(date)"
          >
            <span class="block">{{ date.getDate() }}</span>

            <!-- 수업 인디케이터 -->
            <div v-if="monthSummary[dateKey]" class="flex justify-center gap-0.5 mt-0.5">
              <span v-if="monthSummary[dateKey].team > 0" class="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span v-if="monthSummary[dateKey].open > 0" class="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span v-if="monthSummary[dateKey].hasWaitlist" class="w-1.5 h-1.5 rounded-full bg-yellow-500" />
            </div>
          </button>
        </div>

        <!-- 범례 -->
        <div class="flex items-center justify-center gap-4 mt-4 text-xs text-gray-500">
          <span class="flex items-center gap-1">
            <span class="w-2 h-2 rounded-full bg-blue-500" />
            팀수업
          </span>
          <span class="flex items-center gap-1">
            <span class="w-2 h-2 rounded-full bg-green-500" />
            오픈수업
          </span>
          <span class="flex items-center gap-1">
            <span class="w-2 h-2 rounded-full bg-yellow-500" />
            대기자 있음
          </span>
        </div>
      </div>
    </div>

    <!-- 리스트 패널 -->
    <div class="card flex flex-col max-h-[600px]">
      <div class="p-4 border-b border-gray-100">
        <h3 class="font-semibold text-gray-900">
          {{ formatDate(internalSelectedDate) }}
        </h3>
        <!-- 필터 -->
        <div v-if="showFilters" class="flex gap-2 mt-3">
          <UiSelectDropdown v-model="filterType" :options="lessonTypeOptions" placeholder="전체 유형" min-width="110px" />
          <UiSelectDropdown v-model="filterStatus" :options="lessonStatusOptions" placeholder="전체 상태" min-width="100px" />
        </div>
      </div>

      <div class="flex-1 overflow-y-auto divide-y divide-gray-100">
        <button
          v-for="lesson in dateClasses"
          :key="lesson.id"
          class="w-full p-4 text-left hover:bg-gray-50 transition-colors"
          @click="handleLessonClick(lesson)"
        >
          <div class="flex items-start justify-between">
            <div>
              <p class="font-medium text-gray-900">{{ lesson.title }}</p>
              <p class="text-sm text-gray-500 mt-0.5">{{ formatTime(lesson.startAt) }} - {{ formatTime(lesson.endAt) }}</p>
              <p v-if="lesson.teamName" class="text-sm text-gray-500 mt-0.5">
                {{ lesson.teamName }}
              </p>
            </div>
            <div class="text-right">
              <span class="badge" :class="getTypeClass(lesson.type)">
                {{ lessonTypeLabels[lesson.type] }}
              </span>
              <div class="mt-1 text-sm">
                <span :class="[lesson.enrolledCount >= lesson.capacity ? 'text-red-600' : 'text-gray-600']">
                  {{ lesson.enrolledCount }}/{{ lesson.capacity }}
                </span>
              </div>
              <span class="text-xs" :class="getStatusClass(lesson.status)">
                {{ lessonStatusLabels[lesson.status] }}
              </span>
            </div>
          </div>
        </button>

        <div v-if="dateClasses.length === 0" class="p-8 text-center text-gray-500">이 날짜에 수업이 없습니다</div>
      </div>
    </div>
  </div>
</template>
