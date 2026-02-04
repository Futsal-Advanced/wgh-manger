// 사용자 Role (백엔드 API 기준)
export type UserRole = 'ADMIN' | 'COACH' | 'MEMBER' | 'PENDING'

// 포지션 (풋살 기준)
export type Position = 'FIXO' | 'ALA' | 'PIVO'

// 사용자
export interface User {
  id: number
  kakaoId: number
  name: string
  role: UserRole
  teamId?: number
  uniformNumber?: number
  position?: Position
  profileCompleted: boolean
}

// 카카오 인증 응답
export interface KakaoAuthResponse {
  id: number
  onboardingRequired: boolean
  accessToken: string
  refreshToken: string
  tokenType: string
  accessTokenExpiresIn: number
  refreshTokenExpiresIn: number
}

// 온보딩 데이터
export interface OnboardingData {
  name: string
  position: Position
}

// API 응답 래퍼
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

// 지점
export interface Branch {
  id: number
  name: string
  address?: string
  createdAt: string
  updatedAt?: string
}

// 팀
export interface Team {
  id: number
  name: string
  branchId?: number
  branchName?: string
  branchAddress?: string
  memberCount?: number
  createdAt: string
  updatedAt?: string
}

// 페이지네이션 정보
export interface PageInfo {
  page: number
  size: number
  hasNext: boolean
}

// 페이지네이션 응답
export interface PaginatedResponse<T> {
  items: T[]
  pageInfo: PageInfo
}

// 회원 포지션
export type Position = 'GK' | 'DF' | 'MF' | 'FW' | 'NONE'

// 회원 상태
export type MemberStatus = 'active' | 'inactive' | 'pending'

// 회원
export interface Member {
  id: string
  name: string
  phone?: string
  email?: string
  role: 'member' | 'trial'
  branchId?: string
  teamId?: string
  uniformNumber?: number
  position: Position
  remainingCredits: number
  creditExpiresAt?: string
  status: MemberStatus
  joinedAt: string
  profileImage?: string
}

// 수업 유형
export type ClassType = 'team' | 'open'

// 수업 상태
export type ClassStatus = 'recruiting' | 'closed' | 'cancelled'

// 수업
export interface Class {
  id: string
  title: string
  type: ClassType
  branchId?: string
  teamId?: string
  startTime: string
  endTime: string
  maxCapacity: number
  currentCount: number
  waitlistCount: number
  status: ClassStatus
  location?: string
  coachId?: string
  coachName?: string
  notice?: string
  memo?: string
  createdAt: string
}

// 수업 참가자
export interface ClassParticipant {
  id: string
  classId: string
  memberId: string
  memberName: string
  status: 'confirmed' | 'waitlist' | 'cancelled'
  joinedAt: string
  cancelReason?: string
}

// 코칭스텝
export interface Staff {
  id: number
  kakaoId: number
  name: string
  role: UserRole
  teams: Team[] // 복수 팀 가능
  isActive: boolean
  createdAt: string
  updatedAt?: string
}

// 스텝 목록 필터
export type StaffStatus = 'active' | 'inactive' | 'all'

// 스텝 업데이트 데이터
export interface StaffUpdateData {
  role?: UserRole
  teamIds?: number[]
  isActive?: boolean
}

// 감사 로그 타입
export type AuditLogType =
  | 'class_cancelled'
  | 'capacity_changed'
  | 'team_assignment'
  | 'credit_changed'
  | 'permission_changed'

// 감사 로그
export interface AuditLog {
  id: string
  type: AuditLogType
  actorId: string
  actorName: string
  targetType: 'class' | 'member' | 'staff' | 'team'
  targetId: string
  targetName: string
  oldValue?: string
  newValue?: string
  description: string
  createdAt: string
}

// 수강권 사용 이력
export interface CreditHistory {
  id: string
  memberId: string
  change: number
  reason: string
  classId?: string
  createdAt: string
}
