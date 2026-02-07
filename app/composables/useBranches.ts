import type { Branch, Team, PaginatedResponse } from '~/types';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';

const selectedBranchId = ref<number | null>(null);

export function useBranches() {
  const { api } = useApi();
  const queryClient = useQueryClient();

  // ============ Branch API with Vue Query ============

  // 지점 목록 쿼리
  const {
    data: branchesData,
    isLoading: branchesLoading,
    refetch: refetchBranches,
  } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Branch>>('/api/v1/branches', {
        params: { page: 0, size: 100 },
      });
      return data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // 지점 목록 (computed)
  const branches = computed(() => branchesData.value?.items ?? []);
  const branchPageInfo = computed(() => branchesData.value?.pageInfo ?? { page: 0, size: 20, hasNext: false });

  // 지점 목록 로드 (backward compatibility)
  const loadBranches = async (page = 0, size = 20) => {
    await refetchBranches();
  };

  // 지점 상세 조회
  const getBranchById = async (branchId: number): Promise<Branch> => {
    try {
      const { data } = await api.get<Branch>(`/api/v1/branches/${branchId}`);
      return data;
    } catch (error) {
      console.error('Failed to get branch:', error);
      throw error;
    }
  };

  // 지점 생성 mutation
  const createBranchMutation = useMutation({
    mutationFn: async (branchData: { name: string; address?: string; latitude?: number; longitude?: number }) => {
      const { data } = await api.post<Branch>('/api/v1/branches', branchData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
    },
  });

  const createBranch = async (branchData: { name: string; address?: string; latitude?: number; longitude?: number }): Promise<Branch> => {
    try {
      return await createBranchMutation.mutateAsync(branchData);
    } catch (error) {
      console.error('Failed to create branch:', error);
      throw error;
    }
  };

  // 지점 수정 mutation
  const updateBranchMutation = useMutation({
    mutationFn: async ({
      branchId,
      branchData,
    }: {
      branchId: number;
      branchData: Partial<{ name: string; address?: string; latitude?: number; longitude?: number }>;
    }) => {
      const { data } = await api.patch<Branch>(`/api/v1/branches/${branchId}`, branchData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
    },
  });

  const updateBranch = async (
    branchId: number,
    branchData: Partial<{ name: string; address?: string; latitude?: number; longitude?: number }>,
  ): Promise<Branch> => {
    try {
      return await updateBranchMutation.mutateAsync({ branchId, branchData });
    } catch (error) {
      console.error('Failed to update branch:', error);
      throw error;
    }
  };

  // 지점 삭제 mutation
  const deleteBranchMutation = useMutation({
    mutationFn: async (branchId: number) => {
      await api.delete(`/api/v1/branches/${branchId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
    },
  });

  const deleteBranch = async (branchId: number): Promise<void> => {
    try {
      await deleteBranchMutation.mutateAsync(branchId);
    } catch (error) {
      console.error('Failed to delete branch:', error);
      throw error;
    }
  };

  // ============ Team API with Vue Query ============

  // 팀 목록 쿼리
  const {
    data: teamsData,
    isLoading: teamsLoading,
    refetch: refetchTeams,
  } = useQuery({
    queryKey: ['teams'],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Team>>('/api/manager/teams', {
        params: { page: 0, size: 100 },
      });
      return data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // 팀 목록 (computed)
  const teams = computed(() => teamsData.value?.items ?? []);
  const teamPageInfo = computed(() => teamsData.value?.pageInfo ?? { page: 0, size: 20, hasNext: false });

  // 팀 목록 로드 (backward compatibility)
  const loadTeams = async (page = 0, size = 100) => {
    await refetchTeams();
  };

  // 팀 생성 mutation
  const createTeamMutation = useMutation({
    mutationFn: async (teamData: { name: string; branchId: number; defaultStartAt?: string; defaultEndAt?: string; defaultDOW?: number }) => {
      const { data } = await api.post<Team>('/api/manager/teams', teamData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const createTeam = async (teamData: {
    name: string;
    branchId: number;
    defaultStartAt?: string;
    defaultEndAt?: string;
    defaultDOW?: number;
  }): Promise<Team> => {
    try {
      return await createTeamMutation.mutateAsync(teamData);
    } catch (error) {
      console.error('Failed to create team:', error);
      throw error;
    }
  };

  // 팀 수정 mutation
  const updateTeamMutation = useMutation({
    mutationFn: async ({
      teamId,
      teamData,
    }: {
      teamId: number;
      teamData: Partial<{
        name: string;
        branchId: number;
        defaultStartAt?: string;
        defaultEndAt?: string;
        defaultDOW?: number;
      }>;
    }) => {
      const { data } = await api.patch<Team>(`/api/manager/teams/${teamId}`, teamData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const updateTeam = async (
    teamId: number,
    teamData: Partial<{
      name: string;
      branchId: number;
      defaultStartAt?: string;
      defaultEndAt?: string;
      defaultDOW?: number;
    }>,
  ): Promise<Team> => {
    try {
      return await updateTeamMutation.mutateAsync({ teamId, teamData });
    } catch (error) {
      console.error('Failed to update team:', error);
      throw error;
    }
  };

  // 팀 삭제 mutation
  const deleteTeamMutation = useMutation({
    mutationFn: async (teamId: number) => {
      await api.delete(`/api/manager/teams/${teamId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });

  const deleteTeam = async (teamId: number): Promise<void> => {
    try {
      await deleteTeamMutation.mutateAsync(teamId);
    } catch (error) {
      console.error('Failed to delete team:', error);
      throw error;
    }
  };

  // 팀별 코치 조회
  const getTeamCoaches = async (teamId: number) => {
    try {
      const { data } = await api.get(`/api/manager/teams/coaches`, { params: { teamId } });
      return data.items;
    } catch (error) {
      console.error('Failed to get team coaches:', error);
      throw error;
    }
  };

  // ============ Utilities ============

  // Loading state (combined)
  const isLoading = computed(() => branchesLoading.value || teamsLoading.value);

  // 특정 지점의 팀 목록
  const getTeamsByBranch = (branchId: number) => {
    return teams.value.filter((t) => t.branchId === branchId);
  };

  // 지점 이름 가져오기
  const getBranchName = (branchId: number) => {
    return branches.value.find((b) => b.id === branchId)?.name ?? '-';
  };

  // 팀 이름 가져오기
  const getTeamName = (teamId: number) => {
    return teams.value.find((t) => t.id === teamId)?.name ?? '-';
  };

  // 선택된 지점 변경
  const selectBranch = (branchId: number | null) => {
    selectedBranchId.value = branchId;
  };

  // 활성 지점 (전체)
  const activeBranches = computed(() => branches.value);

  // 활성 팀 (전체)
  const activeTeams = computed(() => teams.value);

  // 선택된 지점의 팀들
  const selectedBranchTeams = computed(() => {
    if (!selectedBranchId.value) return teams.value;
    return teams.value.filter((t) => t.branchId === selectedBranchId.value);
  });

  return {
    branches,
    teams,
    selectedBranchId: readonly(selectedBranchId),
    isLoading,
    branchPageInfo,
    teamPageInfo,
    activeBranches,
    activeTeams,
    selectedBranchTeams,
    loadBranches,
    getBranchById,
    createBranch,
    updateBranch,
    deleteBranch,
    loadTeams,
    createTeam,
    updateTeam,
    deleteTeam,
    getTeamCoaches,
    getTeamsByBranch,
    getBranchName,
    getTeamName,
    selectBranch,
  };
}
