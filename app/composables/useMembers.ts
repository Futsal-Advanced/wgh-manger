import type {
  User,
  Position,
  PaginatedResponse,
  PageInfo,
  TeamUser,
  MakeupTicketGrantRequest,
  MakeupTicketItem,
  MakeupTicketUpdateRequest,
} from '~/types';

interface MemberSearchParams {
  userId?: number;
  teamId?: number;
  keyword?: string;
  userCode?: string;
  page?: number;
  size?: number;
  sort?: string;
}

const members = ref<User[]>([]);
const isLoading = ref(false);
const pageInfo = ref<PageInfo>({ page: 0, size: 20, hasNext: false });

export function useMembers() {
  const { api } = useApi();

  // 회원 목록 로드 (role=MEMBER 필터링)
  const loadMembers = async (params?: MemberSearchParams) => {
    try {
      isLoading.value = true;
      // API 응답: { code, message, data: { items, pageInfo } }
      // useApi interceptor가 data만 추출: { items, pageInfo }
      const { data } = await api.get<PaginatedResponse<User>>('/api/v1/users', {
        params: {
          ...params,
          role: 'MEMBER', // MEMBER만 조회
          userCode: params?.userCode,
          page: params?.page ?? 0,
          size: params?.size ?? 100,
          sort: params?.sort ?? 'name,asc',
        },
      });
      members.value = data.items;
      pageInfo.value = data.pageInfo;
    } catch (error) {
      console.error('Failed to load members:', error);
      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  // 회원 상세 조회
  const getMemberById = async (userId: number): Promise<User> => {
    try {
      const { data } = await api.get<User>(`/api/v1/users/${userId}`);

      return data;
    } catch (error) {
      console.error('Failed to get member:', error);
      throw error;
    }
  };

  // 로컬 캐시에서 회원 찾기
  const findMemberById = (userId: number) => {
    return members.value.find((m) => m.id === userId);
  };

  // 회원 정보 수정 (관리자용)
  const updateMember = async (userId: number, updateData: Partial<User>): Promise<User> => {
    try {
      const { data } = await api.patch<User>(`/api/manager/users/${userId}`, updateData);
      // 로컬 목록 업데이트
      const index = members.value.findIndex((m) => m.id === userId);
      if (index !== -1) {
        members.value[index] = data;
      }
      return data;
    } catch (error) {
      console.error('Failed to update member:', error);
      throw error;
    }
  };

  // 팀 배정 (관리자/코치가 회원을 팀에 등록)
  const assignToTeam = async (userId: number, teamId: number): Promise<TeamUser> => {
    try {
      const { data } = await api.post<TeamUser>('/api/team/member/staff', { teamId }, { params: { userId } });
      return data;
    } catch (error) {
      console.error('Failed to assign member to team:', error);
      throw error;
    }
  };

  // 보강권 지급
  const grantMakeupTickets = async (grantData: MakeupTicketGrantRequest): Promise<void> => {
    try {
      await api.post('/api/v1/tickets', grantData);
    } catch (error) {
      console.error('Failed to grant makeup tickets:', error);
      throw error;
    }
  };

  // 보강권 목록 조회
  const getMemberTickets = async (
    userId: number,
    params?: { yearMonth?: string; page?: number; size?: number },
  ): Promise<PaginatedResponse<MakeupTicketItem>> => {
    try {
      const { data } = await api.get<PaginatedResponse<MakeupTicketItem>>(`/api/v1/tickets/${userId}`, {
        params: {
          yearMonth: params?.yearMonth,
          page: params?.page ?? 0,
          size: params?.size ?? 20,
        },
      });
      return data;
    } catch (error) {
      console.error('Failed to get member tickets:', error);
      throw error;
    }
  };

  // 보강권 수정 (관리자)
  const updateTicket = async (ticketId: number, updateData: MakeupTicketUpdateRequest): Promise<MakeupTicketItem> => {
    try {
      const { data } = await api.patch<MakeupTicketItem>(`/api/v1/tickets/${ticketId}`, updateData);
      return data;
    } catch (error) {
      console.error('Failed to update ticket:', error);
      throw error;
    }
  };

  // 보강권 삭제 (관리자)
  const deleteTicket = async (ticketId: number): Promise<void> => {
    try {
      await api.delete(`/api/v1/tickets/${ticketId}`);
    } catch (error) {
      console.error('Failed to delete ticket:', error);
      throw error;
    }
  };

  // 회원 생성 (관리자용)
  const createMember = async (memberData: { name: string; phone: string; role?: string; uniformNumber?: number; position?: Position }): Promise<User> => {
    try {
      const { data } = await api.post<User>('/api/manager/users/admin', {
        ...memberData,
        role: 'MEMBER',
      });
      // 로컬 목록에 추가
      members.value.push(data);
      return data;
    } catch (error) {
      console.error('Failed to create member:', error);
      throw error;
    }
  };

  // 기존 회원을 팀에 배정
  const assignMemberToTeam = async (userId: number, teamId: number): Promise<TeamUser> => {
    try {
      const { data } = await api.post<TeamUser>('/api/team/member/staff', { teamId }, { params: { userId } });
      return data;
    } catch (error) {
      console.error('Failed to assign member to team:', error);
      throw error;
    }
  };

  // 팀별 회원 수
  const getMemberCountByTeam = (teamId: number) => {
    return members.value.filter((m) => m.teamId === teamId).length;
  };

  // 팀 미배정 회원
  const noTeamMembers = computed(() => members.value.filter((m) => !m.teamUsers?.length));

  // 팀 회원 상태 변경 (PENDING, APPROVED, REJECTED, CANCELED)
  const updateTeamUserStatus = async (teamUserId: number, status: string): Promise<TeamUser> => {
    try {
      const { data } = await api.patch<TeamUser>(`/api/team/member/${teamUserId}`, { status });
      return data;
    } catch (error) {
      console.error('Failed to update team user status:', error);
      throw error;
    }
  };

  // 유저 활성화
  const activateUser = async (userId: number): Promise<User> => {
    try {
      const { data } = await api.patch<User>(`/api/manager/users/${userId}`, { isActive: true });
      return data;
    } catch (error) {
      console.error('Failed to activate user:', error);
      throw error;
    }
  };

  // 유저 비활성화
  const deactivateUser = async (userId: number): Promise<User> => {
    try {
      const { data } = await api.patch<User>(`/api/manager/users/${userId}`, { isActive: false });
      return data;
    } catch (error) {
      console.error('Failed to deactivate user:', error);
      throw error;
    }
  };

  return {
    members: readonly(members),
    isLoading: readonly(isLoading),
    pageInfo: readonly(pageInfo),
    noTeamMembers,
    loadMembers,
    getMemberById,
    findMemberById,
    updateMember,
    assignToTeam,
    grantMakeupTickets,
    getMemberTickets,
    updateTicket,
    deleteTicket,
    createMember,
    assignMemberToTeam,
    getMemberCountByTeam,
    updateTeamUserStatus,
    activateUser,
    deactivateUser,
  };
}
