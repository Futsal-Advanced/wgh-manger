<script setup lang="ts">
const route = useRoute()
const staffId = route.params.id as string

const { isAdmin } = useAuth()
const { getStaffById, loadStaff } = useStaff()
const { activeBranches, getBranchName, loadBranches } = useBranches()

// 권한 체크
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await Promise.all([loadStaff(), loadBranches()])
})

const staffMember = computed(() => getStaffById(staffId))

// 날짜 포맷
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
</script>

<template>
  <div class="space-y-6">
    <!-- 뒤로가기 -->
    <NuxtLink
      to="/staff"
      class="inline-flex items-center gap-1 text-gray-500 hover:text-gray-700"
    >
      <IconBase name="chevron-left" class="w-5 h-5" />
      스텝 목록
    </NuxtLink>

    <div v-if="staffMember" class="grid lg:grid-cols-3 gap-6">
      <!-- 기본 정보 -->
      <div class="lg:col-span-2">
        <div class="card p-6">
          <div class="flex items-start gap-4">
            <div class="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <span class="text-primary-700 font-bold text-2xl">
                {{ staffMember.name.charAt(0) }}
              </span>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <h1 class="text-2xl font-bold text-gray-900">{{ staffMember.name }}</h1>
                <span
                  class="badge"
                  :class="staffMember.isActive ? 'badge-green' : 'badge-gray'"
                >
                  {{ staffMember.isActive ? '활성' : '비활성' }}
                </span>
              </div>
              <p class="text-gray-500 mt-1">{{ staffMember.email }}</p>
            </div>
            <button class="btn btn-outline">
              <IconBase name="edit" class="w-4 h-4 mr-1" />
              수정
            </button>
          </div>

          <div class="grid sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div>
              <p class="text-sm text-gray-500">연락처</p>
              <p class="font-medium text-gray-900 mt-1">{{ staffMember.phone || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">이메일</p>
              <p class="font-medium text-gray-900 mt-1">{{ staffMember.email }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">초대일</p>
              <p class="font-medium text-gray-900 mt-1">{{ formatDate(staffMember.invitedAt) }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">가입일</p>
              <p class="font-medium text-gray-900 mt-1">{{ formatDate(staffMember.joinedAt) }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 권한 정보 -->
      <div class="space-y-6">
        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">지점 권한</h2>
          <div class="space-y-2">
            <div
              v-for="branch in activeBranches"
              :key="branch.id"
              class="flex items-center justify-between p-3 rounded-lg"
              :class="staffMember.branchPermissions.includes(branch.id) ? 'bg-primary-50' : 'bg-gray-50'"
            >
              <span class="font-medium text-gray-900">{{ branch.name }}</span>
              <span
                v-if="staffMember.branchPermissions.includes(branch.id)"
                class="badge badge-green"
              >
                권한 있음
              </span>
              <span v-else class="text-sm text-gray-400">권한 없음</span>
            </div>
          </div>
          <button class="btn btn-outline w-full mt-4">
            권한 수정
          </button>
        </div>

        <div class="card p-6">
          <h2 class="font-semibold text-gray-900 mb-4">계정 관리</h2>
          <div class="space-y-2">
            <button
              class="btn w-full"
              :class="staffMember.isActive ? 'btn-danger' : 'btn-primary'"
            >
              {{ staffMember.isActive ? '비활성화' : '활성화' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 스텝 없음 -->
    <div v-else class="card p-8 text-center">
      <p class="text-gray-500">스텝 정보를 찾을 수 없습니다</p>
      <NuxtLink to="/staff" class="btn btn-primary mt-4">
        스텝 목록으로
      </NuxtLink>
    </div>
  </div>
</template>
