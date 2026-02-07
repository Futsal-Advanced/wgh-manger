import type { Attendance, AttendanceStatus, PaginatedResponse } from '~/types';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';

export function useAttendances() {
  const { api } = useApi();
  const queryClient = useQueryClient();

  // 수업별 출석 조회 (Vue Query)
  const useAttendancesQuery = (lessonId: Ref<number>) => {
    const lastUpdated = ref<Date | null>(null);

    const query = useQuery({
      queryKey: ['attendances', lessonId],
      queryFn: async () => {
        const { data } = await api.get<PaginatedResponse<Attendance>>(
          `/api/v1/lessons/${lessonId.value}/attendances`
        );

        lastUpdated.value = new Date();

        return {
          items: data.items,
          pageInfo: data.pageInfo,
        };
      },
      staleTime: 2 * 60 * 1000, // 2분 (출석 체크는 실시간성이 중요)
      gcTime: 5 * 60 * 1000,
      enabled: computed(() => lessonId.value > 0), // lessonId가 유효할 때만 쿼리 실행
    });

    // 마지막 업데이트 시간 포맷팅
    const formattedLastUpdated = computed(() => {
      if (!lastUpdated.value) return '';
      const date = lastUpdated.value;
      return `${date.getMonth() + 1}월 ${date.getDate()}일 ${date.getHours()}시 ${date.getMinutes()}분`;
    });

    return {
      attendances: computed(() => query.data.value?.items || []),
      pageInfo: computed(() => query.data.value?.pageInfo || { page: 0, size: 20, hasNext: false }),
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      refetch: query.refetch,
      lastUpdated,
      formattedLastUpdated,
    };
  };

  // 출석 체크 mutation
  const updateAttendanceMutation = useMutation({
    mutationFn: async ({ lessonId, userId, status }: { lessonId: number; userId: number; status: AttendanceStatus }) => {
      const { data } = await api.patch<Attendance>(
        `/api/v1/lessons/${lessonId}/attendances/${userId}`,
        { status }
      );
      return data;
    },
    onSuccess: (_, variables) => {
      // 해당 수업의 출석 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['attendances', variables.lessonId] });
    },
  });

  // 출석 체크
  const updateAttendance = async (lessonId: number, userId: number, status: AttendanceStatus) => {
    try {
      return await updateAttendanceMutation.mutateAsync({ lessonId, userId, status });
    } catch (error) {
      console.error('Failed to update attendance:', error);
      throw error;
    }
  };

  return {
    useAttendancesQuery,
    updateAttendance,
    isUpdating: computed(() => updateAttendanceMutation.isPending.value),
  };
}
