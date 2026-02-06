import type { Lesson, LessonCreateRequest, PaginatedResponse, PageInfo } from '~/types'

interface LessonSearchParams {
  yearMonth?: string // yyyy-MM
  date?: string // yyyy-MM-dd
  page?: number
  size?: number
}

const lessons = ref<Lesson[]>([])
const isLoading = ref(false)
const pageInfo = ref<PageInfo>({ page: 0, size: 20, hasNext: false })
const currentYearMonth = ref('')
const currentDate = ref('')

export function useLessons() {
  const { api } = useApi()
  const { teams, getBranchName } = useBranches()

  // 수업 목록 로드
  const loadLessons = async (params?: LessonSearchParams) => {
    try {
      isLoading.value = true
      // API 응답: { code, message, data: { items, pageInfo } }
      // useApi interceptor가 data만 추출: { items, pageInfo }
      const { data } = await api.get<PaginatedResponse<Lesson>>('/api/v1/lessons', {
        params: {
          yearMonth: params?.yearMonth,
          date: params?.date,
          page: params?.page ?? 0,
          size: params?.size ?? 100,
        }
      })

      // 팀 이름 매핑 (지점-팀 형식)
      lessons.value = data.items.map(lesson => {
        if (!lesson.teamId) {
          return { ...lesson, teamName: undefined }
        }

        const team = teams.value.find(t => t.id === lesson.teamId)
        const teamName = team
          ? `${getBranchName(team.branchId || 0)} - ${team.name}`
          : '-'

        return { ...lesson, teamName }
      })

      // 페이지 정보 저장
      pageInfo.value = data.pageInfo

      // 현재 필터 저장
      if (params?.yearMonth) currentYearMonth.value = params.yearMonth
      if (params?.date) currentDate.value = params.date
    } catch (error) {
      console.error('Failed to load lessons:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 수업 상세 조회
  const getLessonById = async (lessonId: number): Promise<Lesson> => {
    try {
      const { data } = await api.get<Lesson>(`/api/v1/lessons/${lessonId}`)
      return data
    } catch (error) {
      console.error('Failed to get lesson:', error)
      throw error
    }
  }

  // 수업 생성
  const createLesson = async (lessonData: LessonCreateRequest): Promise<Lesson> => {
    try {
      const { data } = await api.post<Lesson>('/api/v1/lessons', lessonData)
      lessons.value.unshift(data)
      return data
    } catch (error) {
      console.error('Failed to create lesson:', error)
      throw error
    }
  }

  // 수업 수정
  const updateLesson = async (lessonId: number, lessonData: Partial<LessonCreateRequest>): Promise<Lesson> => {
    try {
      const { data } = await api.patch<Lesson>(`/api/v1/lessons/${lessonId}`, lessonData)
      const index = lessons.value.findIndex(l => l.id === lessonId)
      if (index !== -1) {
        lessons.value[index] = data
      }
      return data
    } catch (error) {
      console.error('Failed to update lesson:', error)
      throw error
    }
  }

  // 수업 삭제
  const deleteLesson = async (lessonId: number): Promise<void> => {
    try {
      await api.delete(`/api/v1/lessons/${lessonId}`)
      lessons.value = lessons.value.filter(l => l.id !== lessonId)
    } catch (error) {
      console.error('Failed to delete lesson:', error)
      throw error
    }
  }

  // 로컬 캐시에서 수업 찾기
  const findLessonById = (lessonId: number) => {
    return lessons.value.find(l => l.id === lessonId)
  }

  // 오늘 수업
  const todayLessons = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return lessons.value.filter(lesson =>
      lesson.startAt.startsWith(today)
    )
  })

  // 팀별 수업
  const getLessonsByTeam = (teamId: number) => {
    return lessons.value.filter(l => l.teamId === teamId)
  }

  // 타입별 수업
  const teamLessons = computed(() =>
    lessons.value.filter(l => l.type === 'TEAM_LESSON')
  )

  const openLessons = computed(() =>
    lessons.value.filter(l => l.type === 'OPEN_LESSON')
  )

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
  }
}
