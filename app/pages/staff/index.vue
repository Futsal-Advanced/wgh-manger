<script setup lang="ts">
const { isAdmin } = useAuth()
const { staff, activeStaff, inactiveStaff, loadStaff } = useStaff()
const { activeBranches, getBranchName, loadBranches } = useBranches()

// 권한 체크
onMounted(async () => {
  if (!isAdmin.value) {
    await navigateTo('/dashboard')
    return
  }
  await Promise.all([loadStaff(), loadBranches()])
})

// 탭 상태
const activeTab = ref<'active' | 'inactive'>('active')

const displayedStaff = computed(() =>
  activeTab.value === 'active' ? activeStaff.value : inactiveStaff.value
)

// 날짜 포맷
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>

<template>
  <div class="space-y-4">
    <!-- 헤더 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900">코칭스텝 관리</h1>
      <button class="btn btn-primary flex items-center gap-2">
        <IconBase name="user-plus" class="w-5 h-5" />
        초대하기
      </button>
    </div>

    <!-- 탭 -->
    <div class="card">
      <div class="flex border-b border-gray-200">
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors"
          :class="activeTab === 'active'
            ? 'border-primary-600 text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'active'"
        >
          활성 ({{ activeStaff.length }})
        </button>
        <button
          class="px-6 py-3 text-sm font-medium border-b-2 transition-colors"
          :class="activeTab === 'inactive'
            ? 'border-primary-600 text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'"
          @click="activeTab = 'inactive'"
        >
          비활성 ({{ inactiveStaff.length }})
        </button>
      </div>

      <!-- 스텝 목록 -->
      <div class="divide-y divide-gray-100">
        <div
          v-for="s in displayedStaff"
          :key="s.id"
          class="p-4 hover:bg-gray-50"
        >
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <span class="text-primary-700 font-bold text-lg">
                  {{ s.name.charAt(0) }}
                </span>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <p class="font-medium text-gray-900">{{ s.name }}</p>
                  <span
                    class="badge"
                    :class="s.isActive ? 'badge-green' : 'badge-gray'"
                  >
                    {{ s.isActive ? '활성' : '비활성' }}
                  </span>
                </div>
                <p class="text-sm text-gray-500 mt-0.5">{{ s.email }}</p>
                <p v-if="s.phone" class="text-sm text-gray-500">{{ s.phone }}</p>
              </div>
            </div>

            <div class="text-right">
              <p class="text-sm text-gray-500">
                가입: {{ formatDate(s.joinedAt) }}
              </p>
              <div class="flex flex-wrap gap-1 mt-2 justify-end">
                <span
                  v-for="branchId in s.branchPermissions"
                  :key="branchId"
                  class="badge badge-blue"
                >
                  {{ getBranchName(branchId) }}
                </span>
              </div>
            </div>
          </div>

          <div class="flex gap-2 mt-3 pt-3 border-t border-gray-100">
            <NuxtLink
              :to="`/staff/${s.id}`"
              class="btn btn-outline text-sm"
            >
              상세보기
            </NuxtLink>
            <button class="btn btn-outline text-sm">
              권한 수정
            </button>
            <button
              class="btn text-sm"
              :class="s.isActive ? 'btn-danger' : 'btn-primary'"
            >
              {{ s.isActive ? '비활성화' : '활성화' }}
            </button>
          </div>
        </div>

        <div v-if="displayedStaff.length === 0" class="p-8 text-center text-gray-500">
          {{ activeTab === 'active' ? '활성 스텝이 없습니다' : '비활성 스텝이 없습니다' }}
        </div>
      </div>
    </div>
  </div>
</template>
