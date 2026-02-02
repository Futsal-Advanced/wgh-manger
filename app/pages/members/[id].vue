<script setup lang="ts">
import type { Position } from '~/types'

const route = useRoute()
const memberId = route.params.id as string

const { getMemberById, creditHistory, loadCreditHistory } = useMembers()
const { getBranchName, getTeamName, loadBranches, loadTeams } = useBranches()

const member = computed(() => getMemberById(memberId))

onMounted(async () => {
  await Promise.all([
    loadBranches(),
    loadTeams(),
    loadCreditHistory(memberId),
  ])
})

// 포지션 라벨
const positionLabels: Record<Position, string> = {
  GK: '골키퍼',
  DF: '수비수',
  MF: '미드필더',
  FW: '공격수',
  NONE: '미정',
}

// 날짜 포맷
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink
      to="/members"
      class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700"
    >
      <IconBase name="chevron-left" class="w-5 h-5" />
      회원 목록
    </NuxtLink>

    <div v-if="member" class="grid lg:grid-cols-3 gap-6">
      <!-- 기본 정보 -->
      <div class="lg:col-span-2 space-y-6">
        <div class="card p-6">
          <div class="flex items-start gap-4">
            <div class="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <span class="text-primary-700 font-bold text-2xl">
                {{ member.name.charAt(0) }}
              </span>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <h1 class="text-2xl font-bold text-gray-900">{{ member.name }}</h1>
                <span
                  class="badge"
                  :class="member.role === 'member' ? 'badge-blue' : 'badge-gray'"
                >
                  {{ member.role === 'member' ? '정회원' : '체험' }}
                </span>
              </div>
              <p class="text-gray-500 mt-1">{{ member.email }}</p>
            </div>
            <button class="btn btn-outline">
              <IconBase name="edit" class="w-4 h-4 mr-1" />
              수정
            </button>
          </div>

          <div class="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div>
              <p class="text-sm text-gray-500">연락처</p>
              <p class="font-medium text-gray-900 mt-1">{{ member.phone || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">가입일</p>
              <p class="font-medium text-gray-900 mt-1">{{ formatDate(member.joinedAt) }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">지점</p>
              <p class="font-medium text-gray-900 mt-1">
                {{ member.branchId ? getBranchName(member.branchId) : '-' }}
              </p>
            </div>
            <div>
              <p class="text-sm text-gray-500">팀</p>
              <p class="font-medium text-gray-900 mt-1">
                {{ member.teamId ? getTeamName(member.teamId) : '-' }}
              </p>
            </div>
            <div>
              <p class="text-sm text-gray-500">등번호</p>
              <p class="font-medium text-gray-900 mt-1">{{ member.uniformNumber ?? '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">포지션</p>
              <p class="font-medium text-gray-900 mt-1">{{ positionLabels[member.position] }}</p>
            </div>
          </div>
        </div>

        <!-- 수강권 사용 이력 -->
        <div class="card">
          <div class="p-4 border-b border-gray-100">
            <h2 class="font-semibold text-gray-900">수강권 사용 이력</h2>
          </div>
          <div class="divide-y divide-gray-100">
            <div
              v-for="history in creditHistory"
              :key="history.id"
              class="p-4 flex items-center justify-between"
            >
              <div>
                <p class="font-medium text-gray-900">{{ history.reason }}</p>
                <p class="text-sm text-gray-500 mt-0.5">{{ formatDateTime(history.createdAt) }}</p>
              </div>
              <span
                class="font-medium"
                :class="history.change > 0 ? 'text-green-600' : 'text-red-600'"
              >
                {{ history.change > 0 ? '+' : '' }}{{ history.change }}
              </span>
            </div>
            <div v-if="creditHistory.length === 0" class="p-8 text-center text-gray-500">
              수강권 사용 이력이 없습니다
            </div>
          </div>
        </div>
      </div>

      <!-- 사이드 정보 -->
      <div class="space-y-6">
        <!-- 수강권 정보 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">수강권 정보</h2>
          <div class="text-center py-4">
            <p
              class="text-4xl font-bold"
              :class="[
                member.remainingCredits === 0 ? 'text-red-600' :
                member.remainingCredits <= 2 ? 'text-yellow-600' : 'text-primary-600'
              ]"
            >
              {{ member.remainingCredits }}
            </p>
            <p class="text-gray-500 mt-1">잔여 횟수</p>
          </div>
          <div v-if="member.creditExpiresAt" class="mt-4 pt-4 border-t border-gray-100 text-center">
            <p class="text-sm text-gray-500">만료일</p>
            <p class="font-medium text-gray-900 mt-1">{{ formatDate(member.creditExpiresAt) }}</p>
          </div>
          <button class="btn btn-primary w-full mt-4">
            수강권 충전
          </button>
        </div>

        <!-- 상태 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">회원 상태</h2>
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-gray-600">상태</span>
              <span
                class="badge"
                :class="{
                  'badge-green': member.status === 'active',
                  'badge-gray': member.status === 'inactive',
                  'badge-yellow': member.status === 'pending',
                }"
              >
                {{ member.status === 'active' ? '활성' : member.status === 'inactive' ? '비활성' : '대기' }}
              </span>
            </div>
          </div>
        </div>

        <!-- 빠른 액션 -->
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">빠른 액션</h2>
          <div class="space-y-2">
            <button class="btn btn-outline w-full justify-start">
              <IconBase name="users" class="w-4 h-4 mr-2" />
              팀 변경
            </button>
            <button class="btn btn-outline w-full justify-start">
              <IconBase name="calendar" class="w-4 h-4 mr-2" />
              수업 이력 보기
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 회원 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">회원 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/members" class="btn btn-primary mt-4">
        회원 목록으로
      </NuxtLink>
    </div>
  </div>
</template>
