<script setup lang="ts">
const { isAdmin, user } = useAuth()
const { selectedBranchId, activeBranches, selectBranch, loadBranches } = useBranches()

const isSidebarOpen = ref(true)
const isMobileSidebarOpen = ref(false)

// 지점 로드
onMounted(() => {
  loadBranches()
})

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}

const toggleMobileSidebar = () => {
  isMobileSidebarOpen.value = !isMobileSidebarOpen.value
}
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Mobile Sidebar Overlay -->
    <div
      v-if="isMobileSidebarOpen"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="toggleMobileSidebar"
    />

    <!-- Sidebar -->
    <TheSidebar
      :is-open="isSidebarOpen"
      :is-mobile-open="isMobileSidebarOpen"
      :is-admin="isAdmin"
      @close-mobile="isMobileSidebarOpen = false"
    />

    <!-- Main Content -->
    <div
      class="transition-all duration-300 lg:ml-64"
      :class="{ 'lg:ml-20': !isSidebarOpen }"
    >
      <!-- Header -->
      <TheHeader
        :user="user"
        :branches="activeBranches"
        :selected-branch-id="selectedBranchId"
        @toggle-sidebar="toggleSidebar"
        @toggle-mobile-sidebar="toggleMobileSidebar"
        @select-branch="selectBranch"
      />

      <!-- Page Content -->
      <main class="p-4 lg:p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
