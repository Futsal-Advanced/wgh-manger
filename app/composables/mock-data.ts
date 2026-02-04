import type { Branch, Team, Member, Class, ClassParticipant, Staff, AuditLog, CreditHistory, User } from '~/types'

// 현재 로그인한 사용자 목업 (더 이상 사용하지 않음 - 백엔드 API 사용)
export const mockCurrentUser: User = {
  id: 1,
  kakaoId: 123456789,
  name: '김관리',
  role: 'ADMIN',
  teamId: 1,
  uniformNumber: 99,
  position: 'FIXO',
  profileCompleted: true,
}

// 지점 목업 데이터
export const mockBranches: Branch[] = [
  { id: 'branch-1', name: '강남점', address: '서울시 강남구 테헤란로 123', isActive: true, createdAt: '2024-01-01' },
  { id: 'branch-2', name: '홍대점', address: '서울시 마포구 홍익로 45', isActive: true, createdAt: '2024-02-01' },
  { id: 'branch-3', name: '잠실점', address: '서울시 송파구 올림픽로 78', isActive: true, createdAt: '2024-03-01' },
]

// 팀 목업 데이터
export const mockTeams: Team[] = [
  { id: 'team-1', name: 'U-10 A', branchId: 'branch-1', memberCount: 15, isActive: true, createdAt: '2024-01-15' },
  { id: 'team-2', name: 'U-10 B', branchId: 'branch-1', memberCount: 12, isActive: true, createdAt: '2024-01-15' },
  { id: 'team-3', name: 'U-12 A', branchId: 'branch-1', memberCount: 18, isActive: true, createdAt: '2024-01-20' },
  { id: 'team-4', name: 'U-10 A', branchId: 'branch-2', memberCount: 14, isActive: true, createdAt: '2024-02-10' },
  { id: 'team-5', name: 'U-12 A', branchId: 'branch-2', memberCount: 16, isActive: true, createdAt: '2024-02-15' },
  { id: 'team-6', name: 'U-10 A', branchId: 'branch-3', memberCount: 10, isActive: true, createdAt: '2024-03-10' },
]

// 회원 목업 데이터
export const mockMembers: Member[] = [
  { id: 'member-1', name: '이민준', phone: '010-1234-5678', email: 'minjun@email.com', role: 'member', branchId: 'branch-1', teamId: 'team-1', uniformNumber: 7, position: 'FW', remainingCredits: 8, status: 'active', joinedAt: '2024-01-20' },
  { id: 'member-2', name: '김서윤', phone: '010-2345-6789', email: 'seoyun@email.com', role: 'member', branchId: 'branch-1', teamId: 'team-1', uniformNumber: 10, position: 'MF', remainingCredits: 4, status: 'active', joinedAt: '2024-01-25' },
  { id: 'member-3', name: '박지호', phone: '010-3456-7890', email: 'jiho@email.com', role: 'member', branchId: 'branch-1', teamId: 'team-2', uniformNumber: 1, position: 'GK', remainingCredits: 12, status: 'active', joinedAt: '2024-02-01' },
  { id: 'member-4', name: '최예린', phone: '010-4567-8901', email: 'yerin@email.com', role: 'member', branchId: 'branch-1', teamId: 'team-3', uniformNumber: 5, position: 'DF', remainingCredits: 0, creditExpiresAt: '2024-12-31', status: 'active', joinedAt: '2024-02-10' },
  { id: 'member-5', name: '정하준', phone: '010-5678-9012', email: 'hajun@email.com', role: 'member', branchId: 'branch-2', teamId: 'team-4', uniformNumber: 9, position: 'FW', remainingCredits: 6, status: 'active', joinedAt: '2024-02-20' },
  { id: 'member-6', name: '강수아', phone: '010-6789-0123', email: 'sua@email.com', role: 'member', branchId: 'branch-2', teamId: 'team-5', uniformNumber: 8, position: 'MF', remainingCredits: 10, status: 'active', joinedAt: '2024-03-01' },
  { id: 'member-7', name: '윤도현', phone: '010-7890-1234', email: 'dohyun@email.com', role: 'trial', branchId: 'branch-1', teamId: undefined, uniformNumber: undefined, position: 'NONE', remainingCredits: 1, status: 'pending', joinedAt: '2024-06-01' },
  { id: 'member-8', name: '임서준', phone: '010-8901-2345', email: 'seojun@email.com', role: 'member', branchId: 'branch-3', teamId: 'team-6', uniformNumber: 11, position: 'FW', remainingCredits: 5, status: 'active', joinedAt: '2024-03-15' },
  { id: 'member-9', name: '한지민', phone: '010-9012-3456', email: 'jimin@email.com', role: 'member', branchId: 'branch-1', teamId: 'team-1', uniformNumber: 3, position: 'DF', remainingCredits: 2, status: 'active', joinedAt: '2024-04-01' },
  { id: 'member-10', name: '송유나', phone: '010-0123-4567', email: 'yuna@email.com', role: 'member', branchId: 'branch-2', teamId: 'team-4', uniformNumber: 6, position: 'MF', remainingCredits: 15, status: 'active', joinedAt: '2024-04-10' },
]

// 오늘 날짜 기준으로 수업 목업 생성
const today = new Date()
const formatDate = (date: Date, hours: number, minutes: number = 0) => {
  const d = new Date(date)
  d.setHours(hours, minutes, 0, 0)
  return d.toISOString()
}

const addDays = (date: Date, days: number) => {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export const mockClasses: Class[] = [
  // 오늘 수업
  { id: 'class-1', title: 'U-10 A 정규 훈련', type: 'team', branchId: 'branch-1', teamId: 'team-1', startTime: formatDate(today, 16, 0), endTime: formatDate(today, 18, 0), maxCapacity: 15, currentCount: 12, waitlistCount: 2, status: 'recruiting', location: '강남 실내 풋살장 A', coachId: 'staff-1', coachName: '박코치', createdAt: '2024-06-01' },
  { id: 'class-2', title: '전체 풋살 매치', type: 'open', branchId: 'branch-1', startTime: formatDate(today, 19, 0), endTime: formatDate(today, 21, 0), maxCapacity: 20, currentCount: 20, waitlistCount: 5, status: 'closed', location: '강남 실내 풋살장 B', coachId: 'staff-2', coachName: '이코치', createdAt: '2024-06-01' },
  // 내일 수업
  { id: 'class-3', title: 'U-12 A 정규 훈련', type: 'team', branchId: 'branch-1', teamId: 'team-3', startTime: formatDate(addDays(today, 1), 16, 0), endTime: formatDate(addDays(today, 1), 18, 0), maxCapacity: 18, currentCount: 15, waitlistCount: 0, status: 'recruiting', location: '강남 실내 풋살장 A', coachId: 'staff-1', coachName: '박코치', createdAt: '2024-06-01' },
  { id: 'class-4', title: '초급반 특강', type: 'open', branchId: 'branch-2', startTime: formatDate(addDays(today, 1), 10, 0), endTime: formatDate(addDays(today, 1), 12, 0), maxCapacity: 12, currentCount: 8, waitlistCount: 0, status: 'recruiting', location: '홍대 야외 풋살장', coachId: 'staff-3', coachName: '김코치', createdAt: '2024-06-01' },
  // 모레 수업
  { id: 'class-5', title: 'U-10 B 정규 훈련', type: 'team', branchId: 'branch-1', teamId: 'team-2', startTime: formatDate(addDays(today, 2), 16, 0), endTime: formatDate(addDays(today, 2), 18, 0), maxCapacity: 12, currentCount: 10, waitlistCount: 1, status: 'recruiting', location: '강남 실내 풋살장 A', coachId: 'staff-2', coachName: '이코치', createdAt: '2024-06-01' },
  { id: 'class-6', title: '주말 오픈 매치', type: 'open', branchId: 'branch-3', startTime: formatDate(addDays(today, 2), 14, 0), endTime: formatDate(addDays(today, 2), 16, 0), maxCapacity: 16, currentCount: 14, waitlistCount: 3, status: 'recruiting', location: '잠실 실내 풋살장', coachId: 'staff-4', coachName: '최코치', createdAt: '2024-06-01' },
  // 취소된 수업
  { id: 'class-7', title: '취소된 훈련', type: 'team', branchId: 'branch-1', teamId: 'team-1', startTime: formatDate(addDays(today, 3), 16, 0), endTime: formatDate(addDays(today, 3), 18, 0), maxCapacity: 15, currentCount: 5, waitlistCount: 0, status: 'cancelled', location: '강남 실내 풋살장 A', coachId: 'staff-1', coachName: '박코치', memo: '우천으로 인한 취소', createdAt: '2024-06-01' },
  // 지난 수업들
  { id: 'class-8', title: 'U-10 A 정규 훈련', type: 'team', branchId: 'branch-1', teamId: 'team-1', startTime: formatDate(addDays(today, -1), 16, 0), endTime: formatDate(addDays(today, -1), 18, 0), maxCapacity: 15, currentCount: 14, waitlistCount: 0, status: 'closed', location: '강남 실내 풋살장 A', coachId: 'staff-1', coachName: '박코치', createdAt: '2024-05-28' },
  { id: 'class-9', title: '전체 기초 훈련', type: 'open', branchId: 'branch-2', startTime: formatDate(addDays(today, -2), 10, 0), endTime: formatDate(addDays(today, -2), 12, 0), maxCapacity: 20, currentCount: 18, waitlistCount: 0, status: 'closed', location: '홍대 야외 풋살장', coachId: 'staff-3', coachName: '김코치', createdAt: '2024-05-27' },
]

// 수업 참가자 목업
export const mockParticipants: ClassParticipant[] = [
  { id: 'part-1', classId: 'class-1', memberId: 'member-1', memberName: '이민준', status: 'confirmed', joinedAt: '2024-06-10T09:00:00Z' },
  { id: 'part-2', classId: 'class-1', memberId: 'member-2', memberName: '김서윤', status: 'confirmed', joinedAt: '2024-06-10T09:30:00Z' },
  { id: 'part-3', classId: 'class-1', memberId: 'member-9', memberName: '한지민', status: 'confirmed', joinedAt: '2024-06-10T10:00:00Z' },
  { id: 'part-4', classId: 'class-1', memberId: 'member-7', memberName: '윤도현', status: 'waitlist', joinedAt: '2024-06-10T12:00:00Z' },
  { id: 'part-5', classId: 'class-2', memberId: 'member-5', memberName: '정하준', status: 'confirmed', joinedAt: '2024-06-09T14:00:00Z' },
  { id: 'part-6', classId: 'class-2', memberId: 'member-6', memberName: '강수아', status: 'confirmed', joinedAt: '2024-06-09T14:30:00Z' },
  { id: 'part-7', classId: 'class-2', memberId: 'member-10', memberName: '송유나', status: 'waitlist', joinedAt: '2024-06-09T18:00:00Z' },
]

// 코칭스텝 목업
export const mockStaff: Staff[] = [
  { id: 'staff-1', name: '박코치', email: 'park@wgh.com', phone: '010-1111-1111', branchPermissions: ['branch-1'], isActive: true, invitedAt: '2024-01-10', joinedAt: '2024-01-15' },
  { id: 'staff-2', name: '이코치', email: 'lee@wgh.com', phone: '010-2222-2222', branchPermissions: ['branch-1', 'branch-2'], isActive: true, invitedAt: '2024-01-12', joinedAt: '2024-01-18' },
  { id: 'staff-3', name: '김코치', email: 'kim@wgh.com', phone: '010-3333-3333', branchPermissions: ['branch-2'], isActive: true, invitedAt: '2024-02-01', joinedAt: '2024-02-05' },
  { id: 'staff-4', name: '최코치', email: 'choi@wgh.com', phone: '010-4444-4444', branchPermissions: ['branch-3'], isActive: true, invitedAt: '2024-03-01', joinedAt: '2024-03-05' },
  { id: 'staff-5', name: '정코치', email: 'jung@wgh.com', phone: '010-5555-5555', branchPermissions: ['branch-1', 'branch-2', 'branch-3'], isActive: false, invitedAt: '2024-04-01', joinedAt: '2024-04-10' },
]

// 감사 로그 목업
export const mockAuditLogs: AuditLog[] = [
  { id: 'log-1', type: 'class_cancelled', actorId: 'user-1', actorName: '김관리', targetType: 'class', targetId: 'class-7', targetName: '취소된 훈련', oldValue: 'recruiting', newValue: 'cancelled', description: '우천으로 인한 수업 취소', createdAt: formatDate(addDays(today, -1), 10, 30) },
  { id: 'log-2', type: 'team_assignment', actorId: 'staff-1', actorName: '박코치', targetType: 'member', targetId: 'member-7', targetName: '윤도현', oldValue: undefined, newValue: 'team-1', description: '체험 회원 팀 배정', createdAt: formatDate(addDays(today, -2), 14, 0) },
  { id: 'log-3', type: 'credit_changed', actorId: 'user-1', actorName: '김관리', targetType: 'member', targetId: 'member-4', targetName: '최예린', oldValue: '4', newValue: '0', description: '수강권 만료 처리', createdAt: formatDate(addDays(today, -3), 9, 0) },
  { id: 'log-4', type: 'capacity_changed', actorId: 'user-1', actorName: '김관리', targetType: 'class', targetId: 'class-2', targetName: '전체 풋살 매치', oldValue: '16', newValue: '20', description: '정원 증가', createdAt: formatDate(addDays(today, -4), 11, 30) },
  { id: 'log-5', type: 'permission_changed', actorId: 'user-1', actorName: '김관리', targetType: 'staff', targetId: 'staff-2', targetName: '이코치', oldValue: 'branch-1', newValue: 'branch-1,branch-2', description: '홍대점 권한 추가', createdAt: formatDate(addDays(today, -5), 16, 0) },
]

// 수강권 사용 이력 목업
export const mockCreditHistory: CreditHistory[] = [
  { id: 'credit-1', memberId: 'member-1', change: -1, reason: '수업 참가', classId: 'class-8', createdAt: formatDate(addDays(today, -1), 18, 0) },
  { id: 'credit-2', memberId: 'member-1', change: 10, reason: '수강권 충전', createdAt: formatDate(addDays(today, -7), 10, 0) },
  { id: 'credit-3', memberId: 'member-2', change: -1, reason: '수업 참가', classId: 'class-8', createdAt: formatDate(addDays(today, -1), 18, 0) },
  { id: 'credit-4', memberId: 'member-4', change: -4, reason: '수강권 만료 처리', createdAt: formatDate(addDays(today, -3), 9, 0) },
]
