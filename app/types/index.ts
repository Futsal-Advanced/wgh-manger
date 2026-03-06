// 사용자 Role (백엔드 API 기준)
export type UserRole = 'ADMIN' | 'COACH' | 'MEMBER' | 'PENDING';

// 포지션 (풋살 기준)
export type Position = 'FIXO' | 'ALA' | 'PIVO';

// 팀 사용자
export interface TeamUser {
  id: number;
  teamId: number;
  teamCode?: string;
  teamName: string;
  branchName: string;
  userId: number;
  userName: string;
  role: UserRole;
  uniformNumber?: number;
  position?: Position;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  isActive: boolean;
  joinedAt: string;
}

// 보강권 상태
export type MakeupTicketStatus = 'AVAILABLE' | 'USED' | 'EXPIRED';

// 보강권
export interface MakeupTicket {
  id: number;
  status: MakeupTicketStatus;
  issuedYearMonth: string;
  issuedAt: string;
  expiredAt: string;
  usedLessonId?: number | null;
}

// 보강권 목록 조회 API 응답 아이템
export interface MakeupTicketItem {
  id: number;
  totalCount: number;
  remainingCount: number;
  issuedYearMonth: string;
  createdAt: string;
  expiredAt: string;
}

// 보강권 지급 요청
export interface MakeupTicketGrantRequest {
  userId: number;
  count: number;
  expiredAt: string;
  source: string;
  memo?: string;
}

// 보강권 수정 요청
export interface MakeupTicketUpdateRequest {
  id: number;
  userId: number;
  count: number;
  expiredAt: string;
  source: 'ADMIN' | 'MANUAL';
}

// 사용자
export interface User {
  id: number;
  userCode?: string;
  kakaoId: number;
  name: string;
  phone?: string;
  role: UserRole;
  teamId?: number;
  uniformNumber?: number;
  position?: Position;
  ticketCount?: number;
  isActive?: boolean;
  profileCompleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  teamUsers?: TeamUser[];
  makeupTickets?: MakeupTicket[];
}

// 카카오 인증 응답
export interface KakaoAuthResponse {
  id: number;
  onboardingRequired: boolean;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}

// 온보딩 데이터
export interface OnboardingData {
  name: string;
  position: Position;
}

// API 응답 래퍼
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// 지점
export interface Branch {
  id: number;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt?: string;
}

// 팀
export interface Team {
  id: number;
  branchId: number;
  teamId: number;
  teamCode?: string;
  name: string;
  branchName?: string;
  teamName?: string;
  memberCount?: number;
  defaultStartAt?: string; // 기본 수업 시작 시간 (HH:mm 형식)
  defaultEndAt?: string; // 기본 수업 종료 시간 (HH:mm 형식)
  defaultDOW?: number; // 기본 수업 요일
  createdAt: string;
  updatedAt?: string;
}

// 페이지네이션 정보
export interface PageInfo {
  page: number;
  size: number;
  hasNext: boolean;
}

// 페이지네이션 응답
export interface PaginatedResponse<T> {
  items: T[];
  pageInfo: PageInfo;
}

// 회원 포지션
export type Position = 'GK' | 'DF' | 'MF' | 'FW' | 'NONE';

// 회원 상태
export type MemberStatus = 'active' | 'inactive' | 'pending';

// 회원
export interface Member {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  role: 'member' | 'trial';
  branchId?: string;
  teamId?: string;
  uniformNumber?: number;
  position: Position;
  remainingCredits: number;
  creditExpiresAt?: string;
  status: MemberStatus;
  joinedAt: string;
  profileImage?: string;
}

// 수업 유형
export type ClassType = 'team' | 'open';

// 수업 상태
export type ClassStatus = 'recruiting' | 'closed' | 'cancelled';

// 수업
export interface Class {
  id: string;
  title: string;
  type: ClassType;
  branchId?: string;
  teamId?: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
  currentCount: number;
  waitlistCount: number;
  status: ClassStatus;
  location?: string;
  coachId?: string;
  coachName?: string;
  notice?: string;
  memo?: string;
  createdAt: string;
}

// 수업 참가자
export interface ClassParticipant {
  id: string;
  classId: string;
  memberId: string;
  memberName: string;
  status: 'confirmed' | 'waitlist' | 'cancelled';
  joinedAt: string;
  cancelReason?: string;
}

// 코칭스텝 팀 정보 (GET /api/manager/teams/coaches 응답용)
export interface CoachTeamInfo {
  teamId: number;
  teamName: string;
  branchName: string;
  branchId?: number;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  isActive: boolean;
  joinedAt: string;
}

// 코칭스텝 (GET /api/manager/teams/coaches 응답용)
export interface CoachStaff {
  userId: number;
  userCode?: string;
  userName: string;
  role: UserRole;
  uniformNumber?: number;
  position?: Position;
  teams: CoachTeamInfo[];
  isActive: boolean;
}

// 코칭스텝
export interface Staff {
  id: number;
  userCode?: string;
  kakaoId?: number;
  name: string;
  role: UserRole;
  teamUsers?: Team[]; // 복수 팀 가능 (레거시)
  teams?: CoachTeamInfo[]; // 새 API용
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

// 스텝 목록 필터
export type StaffStatus = 'active' | 'inactive' | 'all';

// 스텝 업데이트 데이터
export interface StaffUpdateData {
  role?: UserRole;
  teamIds?: number[];
  isActive?: boolean;
}

// 수업 타입
export type LessonType = 'TEAM_LESSON' | 'OPEN_LESSON';

// 수업 상태
export type LessonStatus = 'OPEN' | 'CLOSED' | 'CANCELLED';

// 수업
export interface Lesson {
  id: number;
  type: LessonType;
  title: string;
  startAt: string;
  endAt: string;
  capacity: number;
  enrolledCount: number;
  status: LessonStatus;
  teamId?: number;
  teamName?: string;
  openAt?: string | null;
  createdAt?: string;
}

// 수업 생성 요청
export interface LessonCreateRequest {
  type: LessonType;
  title: string;
  startAt: string;
  endAt: string;
  status: LessonStatus;
  teamId?: number;
  capacity?: number;
}

// 출석 상태
export type AttendanceStatus = 'PENDING' | 'ATTENDED' | 'ABSENT';

// 출석 정보
export interface Attendance {
  id: number;
  userId?: number; // API 응답에 없을 수 있음, 출석 체크 시 필요
  lessonName: string;
  lessonAt: string;
  userName: string;
  attendanceStatus: AttendanceStatus;
  checkedAt?: string;
}

// 출석 상태 업데이트 요청
export interface AttendanceUpdateRequest {
  status: AttendanceStatus;
}

// 감사 로그 타입
export type AuditLogType = 'class_cancelled' | 'capacity_changed' | 'team_assignment' | 'credit_changed' | 'permission_changed';

// 감사 로그
export interface AuditLog {
  id: string;
  type: AuditLogType;
  actorId: string;
  actorName: string;
  targetType: 'class' | 'member' | 'staff' | 'team';
  targetId: string;
  targetName: string;
  oldValue?: string;
  newValue?: string;
  description: string;
  createdAt: string;
}

// 수강권 사용 이력
export interface CreditHistory {
  id: string;
  memberId: string;
  change: number;
  reason: string;
  classId?: string;
  createdAt: string;
}

// 카카오 주소 검색 결과
export interface KakaoAddress {
  roadAddress: string;
  jibunAddress: string;
  zonecode: string;
  buildingName?: string;
}

// 컴포넌트에서 사용할 주소 데이터
export interface AddressData {
  address: string;
  latitude: number;
  longitude: number;
}
