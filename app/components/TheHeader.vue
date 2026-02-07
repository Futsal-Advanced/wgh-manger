<script setup lang="ts">
import type { Branch, User } from '~/types'

const props = defineProps<{
  user: User | null
  branches: Branch[]
  selectedBranchId: string | null
}>()

const emit = defineEmits<{
  toggleSidebar: []
  toggleMobileSidebar: []
  selectBranch: [branchId: string | null]
}>()

const { logout } = useAuth()

const isUserMenuOpen = ref(false)

const selectedBranchName = computed(() => {
  if (!props.selectedBranchId) return '전체 지점'
  return props.branches.find(b => b.id === props.selectedBranchId)?.name ?? '전체 지점'
})

const handleLogout = async () => {
  isUserMenuOpen.value = false
  await logout()
}
</script>

<template>
  <header class="h-16 bg-white border-b border-gray-200 px-4 flex items-center justify-between sticky top-0 z-30">
    <!-- Left -->
    <div class="flex items-center gap-4">
      <!-- Mobile Menu Button -->
      <button
        class="lg:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900"
        @click="emit('toggleMobileSidebar')"
      >
        <IconBase name="menu" class="w-6 h-6" />
      </button>

      <!-- Desktop Toggle -->
      <button
        class="hidden lg:block p-2 -ml-2 text-gray-600 hover:text-gray-900"
        @click="emit('toggleSidebar')"
      >
        <IconBase name="menu" class="w-5 h-5" />
      </button>

      <!-- Branch Selector -->
      <div class="relative">
        <select
          :value="selectedBranchId ?? ''"
          class="appearance-none bg-gray-100 border-0 rounded-lg px-4 py-2 pr-8 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-primary-500"
          @change="emit('selectBranch', ($event.target as HTMLSelectElement).value || null)"
        >
          <option value="">전체 지점</option>
          <option v-for="branch in branches" :key="branch.id" :value="branch.id">
            {{ branch.name }}
          </option>
        </select>
        <IconBase
          name="chevron-down"
          class="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
        />
      </div>
    </div>

    <!-- Right -->
    <div class="flex items-center gap-3">
      <!-- Notifications (placeholder) -->
      <button class="p-2 text-gray-600 hover:text-gray-900 relative">
        <IconBase name="bell" class="w-5 h-5" />
        <span class="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full" />
      </button>

      <!-- User Menu -->
      <div class="relative">
        <button
          class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100"
          @click="isUserMenuOpen = !isUserMenuOpen"
        >
          <div class="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
            <span class="text-primary-700 font-medium text-sm">
              <ClientOnly fallback="U">
                {{ user?.name?.charAt(0) ?? 'U' }}
              </ClientOnly>
            </span>
          </div>
          <span class="hidden sm:block text-sm font-medium text-gray-700">
            <ClientOnly fallback="User">
              {{ user?.name ?? 'User' }}
            </ClientOnly>
          </span>
          <IconBase name="chevron-down" class="w-4 h-4 text-gray-500" />
        </button>

        <!-- Dropdown -->
        <Transition
          enter-active-class="transition ease-out duration-100"
          enter-from-class="transform opacity-0 scale-95"
          enter-to-class="transform opacity-100 scale-100"
          leave-active-class="transition ease-in duration-75"
          leave-from-class="transform opacity-100 scale-100"
          leave-to-class="transform opacity-0 scale-95"
        >
          <div
            v-if="isUserMenuOpen"
            class="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50"
          >
            <div class="px-4 py-2 border-b border-gray-100">
              <p class="text-sm font-medium text-gray-900">
                <ClientOnly fallback="User">
                  {{ user?.name }}
                </ClientOnly>
              </p>
              <p class="text-xs text-gray-500">
                <ClientOnly>
                  {{ user?.role }}
                </ClientOnly>
              </p>
            </div>
            <button
              class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              @click="handleLogout"
            >
              <IconBase name="log-out" class="w-4 h-4" />
              로그아웃
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </header>
</template>
