import type { Lesson, LessonCreateRequest, PaginatedResponse, PageInfo } from '~/types';

interface LessonSearchParams {
  yearMonth?: string; // yyyy-MM
  date?: string; // yyyy-MM-dd
  page?: number;
  size?: number;
}

const lessons = ref<Lesson[]>([]);
const isLoading = ref(false);
const pageInfo = ref<PageInfo>({ page: 0, size: 20, hasNext: false });
const currentYearMonth = ref('');
const currentDate = ref('');

export function useLessons() {
  const { api } = useApi();
  const { teams, getBranchName } = useBranches();

  // 수업 목록 로드
  const loadLessons = async (params?: LessonSearchParams) => {
    try {
      isLoading.value = true;
      // API 응답: { code, message, data: { items, pageInfo } }
      // useApi interceptor가 data만 추출: { items, pageInfo }
      const { data } = await api.get<PaginatedResponse<Lesson>>('/api/v1/lessons', {
        params: {
          yearMonth: params?.yearMonth,
          date: params?.date,
          page: params?.page ?? 0,
          size: params?.size ?? 100,
        },
      });

      // 팀 이름 매핑 (지점-팀 형식)
      lessons.value = data.items.map((lesson) => {
        if (!lesson.teamId) {
          return { ...lesson, teamName: undefined };
        }

        const team = teams.value.find((t) => t.id === lesson.teamId);
        const teamName = team ? `${getBranchName(team.branchId || 0)} - ${team.name}` : '-';

        return { ...lesson, teamName };
      });

      // 페이지 정보 저장
      pageInfo.value = data.pageInfo;

      // 현재 필터 저장
      if (params?.yearMonth) currentYearMonth.value = params.yearMonth;
      if (params?.date) currentDate.value = params.date;
    } catch (error) {
      console.error('Failed to load lessons:', error);
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  // 수업 상세 조회
  const getLessonById = async (lessonId: number): Promise<Lesson> => {
    try {
      const { data } = await api.get<Lesson>(`/api/v1/lessons/${lessonId}`);
      return data;
    } catch (error) {
      console.error('Failed to get lesson:', error);
      throw error;
    }
  };

  // 수업 생성
  const createLesson = async (lessonData: LessonCreateRequest): Promise<Lesson> => {
    try {
      const { data } = await api.post<Lesson>('/api/v1/lessons', lessonData);
      lessons.value.unshift(data);
      return data;
    } catch (error) {
      console.error('Failed to create lesson:', error);
      throw error;
    }
  };

  // 수업 수정
  const updateLesson = async (lessonId: number, lessonData: Partial<LessonCreateRequest>): Promise<Lesson> => {
    try {
      const { data } = await api.patch<Lesson>(`/api/v1/lessons/${lessonId}`, lessonData);
      const index = lessons.value.findIndex((l) => l.id === lessonId);
      if (index !== -1) {
        lessons.value[index] = data;
      }
      return data;
    } catch (error) {
      console.error('Failed to update lesson:', error);
      throw error;
    }
  };

  // 수업 삭제
  const deleteLesson = async (lessonId: number): Promise<void> => {
    try {
      await api.delete(`/api/v1/lessons/${lessonId}`);
      lessons.value = lessons.value.filter((l) => l.id !== lessonId);
    } catch (error) {
      console.error('Failed to delete lesson:', error);
      throw error;
    }
  };

  // 로컬 캐시에서 수업 찾기
  const findLessonById = (lessonId: number) => {
    return lessons.value.find((l) => l.id === lessonId);
  };

  // 오늘 수업
  const todayLessons = computed(() => {
    // 로컬 날짜를 YYYY-MM-DD 형식으로 변환
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;
    return lessons.value.filter((lesson) => lesson.startAt.startsWith(today));
  });

  // 팀별 수업
  const getLessonsByTeam = (teamId: number) => {
    return lessons.value.filter((l) => l.teamId === teamId);
  };

  // 타입별 수업
  const teamLessons = computed(() => lessons.value.filter((l) => l.type === 'TEAM_LESSON'));

  const openLessons = computed(() => lessons.value.filter((l) => l.type === 'OPEN_LESSON'));

  // 캘린더 헬퍼 함수들

  // 특정 날짜의 수업 조회
  const getLessonsByDate = (date: Date) => {
    // 로컬 날짜를 YYYY-MM-DD 형식으로 변환 (타임존 문제 방지)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateKey = `${year}-${month}-${day}`;

    return lessons.value
      .filter((lesson) => lesson.startAt.startsWith(dateKey))
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  };

  // 월별 수업 요약 (캘린더 인디케이터용)
  const getMonthSummary = (year: number, month: number) => {
    const summary: Record<
      string,
      {
        team: number;
        open: number;
        hasWaitlist: boolean;
      }
    > = {};

    // 월의 시작일과 종료일을 YYYY-MM-DD 형식으로 생성
    const monthStr = String(month + 1).padStart(2, '0');
    const yearMonthPrefix = `${year}-${monthStr}`;

    lessons.value.forEach((lesson) => {
      // API 응답의 날짜 문자열에서 YYYY-MM-DD 추출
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
  };

  // 날짜 범위로 수업 조회
  const getLessonsByDateRange = (startDate: Date, endDate: Date) => {
    return lessons.value.filter((lesson) => {
      const lessonDate = new Date(lesson.startAt);
      return lessonDate >= startDate && lessonDate <= endDate;
    });
  };

  // 팀 수업 목록 조회
  const loadTeamLessons = async (teamId: number): Promise<Lesson[]> => {
    try {
      const { data } = await api.get<PaginatedResponse<Lesson>>('/api/v1/lessons/team', {
        params: { teamId },
      });
      return data.items;
    } catch (error) {
      console.error('Failed to load team lessons:', error);
      throw error;
    }
  };

  return {
    lessons: readonly(lessons),
    isLoading: readonly(isLoading),
    pageInfo: readonly(pageInfo),
    currentYearMonth: readonly(currentYearMonth),
    currentDate: readonly(currentDate),
    todayLessons,
    teamLessons,
    openLessons,
    loadLessons,
    getLessonById,
    findLessonById,
    createLesson,
    updateLesson,
    deleteLesson,
    getLessonsByTeam,
    getLessonsByDate,
    getMonthSummary,
    getLessonsByDateRange,
    loadTeamLessons,
  };
}
