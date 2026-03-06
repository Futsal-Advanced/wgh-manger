import type { Staff, CoachStaff, StaffStatus, StaffUpdateData, UserRole, PaginatedResponse, PageInfo, User } from '~/types';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';

interface StaffSearchParams {
  userId?: number;
  teamId?: number;
  role?: UserRole;
  keyword?: string;
  userCode?: string;
  page?: number;
  size?: number;
  sort?: string;
}

const staffList = ref<Staff[]>([]);
const isLoading = ref(false);
const pageInfo = ref<PageInfo>({ page: 0, size: 20, hasNext: false });

export function useStaff() {
  const { api } = useApi();
  const queryClient = useQueryClient();

  const mapCoachStaffToStaff = (coachStaff: CoachStaff, options?: { useTeamStatus?: boolean }): Staff => ({
    id: coachStaff.userId,
    userCode: coachStaff.userCode,
    name: coachStaff.userName,
    role: coachStaff.role,
    teams: coachStaff.teams,
    isActive: options?.useTeamStatus ? coachStaff.teams.some((team) => team.isActive) : coachStaff.isActive,
    createdAt: coachStaff.teams[0]?.joinedAt || new Date().toISOString(),
  });

  const enrichMissingUserCodes = async (items: Staff[]): Promise<Staff[]> => {
    const missingUserCodeIds = items.filter((item) => !item.userCode).map((item) => item.id);
    if (missingUserCodeIds.length === 0) return items;

    const detailResults = await Promise.allSettled(missingUserCodeIds.map((id) => api.get<User>(`/api/v1/users/${id}`)));
    const userCodeById = new Map<number, string>();

    detailResults.forEach((result, index) => {
      if (result.status !== 'fulfilled') return;
      const userCode = result.value.data?.userCode?.trim();
      if (userCode) {
        userCodeById.set(missingUserCodeIds[index], userCode);
      }
    });

    if (userCodeById.size === 0) return items;
    return items.map((item) => {
      const enrichedCode = userCodeById.get(item.id);
      return enrichedCode ? { ...item, userCode: enrichedCode } : item;
    });
  };

  // 스텝 목록 조회 (Vue Query)
  const useStaffQuery = (params: Ref<StaffSearchParams>) => {
    const lastUpdated = ref<Date | null>(null);

    const query = useQuery({
      queryKey: ['staff', params],
      queryFn: async () => {
        const { data } = await api.get<PaginatedResponse<CoachStaff>>('/api/manager/teams/coaches', {
          params: {
            teamId: params.value.teamId,
            keyword: params.value.keyword,
            userCode: params.value.userCode,
          },
        });

        lastUpdated.value = new Date();

        // CoachStaff를 Staff 형식으로 변환
        const mappedStaffList = data.items.map(mapCoachStaffToStaff);
        const staffList = await enrichMissingUserCodes(mappedStaffList);

        return {
          items: staffList,
          pageInfo: data.pageInfo,
        };
      },
      staleTime: 5 * 60 * 1000, // 5분
      gcTime: 10 * 60 * 1000,
    });

    // 마지막 업데이트 시간 포맷팅
    const formattedLastUpdated = computed(() => {
      if (!lastUpdated.value) return '';
      const date = lastUpdated.value;
      return `${date.getMonth() + 1}월 ${date.getDate()}일 ${date.getHours()}시 ${date.getMinutes()}분`;
    });

    return {
      staffList: computed(() => query.data.value?.items || []),
      pageInfo: computed(() => query.data.value?.pageInfo || { page: 0, size: 20, hasNext: false }),
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      refetch: query.refetch,
      lastUpdated,
      formattedLastUpdated,
    };
  };

  // 스텝 목록 로드 (레거시 - 호환성 유지)
  const loadStaff = async (params?: StaffSearchParams) => {
    try {
      isLoading.value = true;
      const { data } = await api.get<PaginatedResponse<CoachStaff>>('/api/manager/teams/coaches', {
        params: {
          teamId: params?.teamId,
          keyword: params?.keyword,
          userCode: params?.userCode,
        },
      });

      // CoachStaff를 Staff 형식으로 변환
      const mappedStaffList = data.items.map((item) => mapCoachStaffToStaff(item, { useTeamStatus: true }));
      staffList.value = await enrichMissingUserCodes(mappedStaffList);
      pageInfo.value = data.pageInfo;
    } catch (error) {
      console.error('Failed to load staff:', error);
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  // 스텝 상세 조회 (GET /api/v1/users로 검색)
  const getStaffById = async (staffId: number): Promise<User> => {
    try {
      // userId로 검색 (결과가 배열로 반환됨)
      const { data } = await api.get<PaginatedResponse<User>>(`/api/v1/users/${staffId}`);

      if (!data) {
        throw new Error('Staff not found');
      }

      return data;
    } catch (error) {
      console.error('Failed to get staff:', error);
      throw error;
    }
  };

  // 스텝 역할 변경
  const updateStaffRole = async (userId: number, userRole: UserRole): Promise<Staff> => {
    try {
      const { data } = await api.patch<Staff>('/api/manager/role', {
        userId,
        userRole,
      });
      // 로컬 목록 업데이트
      const index = staffList.value.findIndex((s) => s.id === userId);
      if (index !== -1) {
        staffList.value[index] = data;
      }
      return data;
    } catch (error) {
      console.error('Failed to update staff role:', error);
      throw error;
    }
  };

  // 팀에 코치 배정
  const assignCoachToTeam = async (userId: number, teamId: number) => {
    try {
      const { data } = await api.post('/api/team/member/coach', { teamId }, { params: { userId } });
      // 팀 목록 및 스텝 목록 갱신
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      return data;
    } catch (error) {
      console.error('Failed to assign coach to team:', error);
      throw error;
    }
  };

  // 팀에서 코치 제거
  const removeCoachFromTeam = async (userId: number, teamId: number) => {
    try {
      await api.delete(`/api/team/member/coach/${teamId}`, { params: { userId } });
      // 팀 목록 및 스텝 목록 갱신
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['staff'] });
    } catch (error) {
      console.error('Failed to remove coach from team:', error);
      throw error;
    }
  };

  // 스텝 활성화
  const activateStaff = async (staffId: number): Promise<User> => {
    try {
      const { data } = await api.patch<User>(`/api/manager/users/${staffId}`, {
        isActive: true,
      });
      return data;
    } catch (error) {
      console.error('Failed to activate staff:', error);
      throw error;
    }
  };

  // 스텝 비활성화
  const deactivateStaff = async (staffId: number): Promise<User> => {
    try {
      const { data } = await api.patch<User>(`/api/manager/users/${staffId}`, {
        isActive: false,
      });
      return data;
    } catch (error) {
      console.error('Failed to deactivate staff:', error);
      throw error;
    }
  };

  // 활성 스텝만
  const activeStaff = computed(() => staffList.value.filter((s) => s.isActive));

  // 비활성 스텝만
  const inactiveStaff = computed(() => staffList.value.filter((s) => !s.isActive));

  // COACH 스텝만
  const coachStaff = computed(() => staffList.value.filter((s) => s.role === 'COACH' || s.role === 'ADMIN'));

  // PENDING 스텝만
  const pendingStaff = computed(() => staffList.value.filter((s) => s.role === 'PENDING'));

  return {
    useStaffQuery,
    staffList: readonly(staffList),
    isLoading: readonly(isLoading),
    pageInfo: readonly(pageInfo),
    activeStaff,
    inactiveStaff,
    coachStaff,
    pendingStaff,
    loadStaff,
    getStaffById,
    updateStaffRole,
    assignCoachToTeam,
    removeCoachFromTeam,
    activateStaff,
    deactivateStaff,
  };
}
