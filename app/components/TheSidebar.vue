<script setup lang="ts">
const props = defineProps<{
  isOpen: boolean;
  isMobileOpen: boolean;
  isAdmin: boolean;
}>();

const emit = defineEmits<{
  closeMobile: [];
}>();

const route = useRoute();

interface NavItem {
  name: string;
  path: string;
  icon: string;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { name: '대시보드', path: '/dashboard', icon: 'home' },
  { name: '수업 관리', path: '/lessons', icon: 'calendar' },
  { name: '회원 관리', path: '/members', icon: 'users' },
  { name: '코칭스텝', path: '/staff', icon: 'user-check', adminOnly: true },
  { name: '팀 관리', path: '/org/teams', icon: 'users', adminOnly: true },
  { name: '지점 관리', path: '/org', icon: 'building', adminOnly: true },
  // { name: '감사 로그', path: '/logs', icon: 'file-text', adminOnly: true },
];

const filteredNavItems = computed(() => navItems.filter((item) => !item.adminOnly || props.isAdmin));

const matchesPath = (path: string) => route.path === path || route.path.startsWith(`${path}/`);

const isActive = (path: string) => {
  if (!matchesPath(path)) return false;
  return !filteredNavItems.value.some((item) => item.path !== path && item.path.length > path.length && matchesPath(item.path));
};

const handleNavClick = () => {
  emit('closeMobile');
};
</script>

<template>
  <aside
    class="fixed top-0 left-0 z-50 h-full bg-white border-r border-gray-200 transition-all duration-300"
    :class="[isOpen ? 'w-64' : 'w-20', isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0']"
  >
    <!-- Logo -->
    <div class="h-16 flex items-center px-4 border-b border-gray-200">
      <NuxtLink to="/dashboard" class="flex items-center gap-3 hover:opacity-80 transition-opacity">
        <img
          src="/logo.jpg"
          alt="WGH Manager Logo"
          class="w-10 h-10 rounded-xl object-cover"
        />
        <span v-show="isOpen" class="font-bold text-lg text-gray-900 whitespace-nowrap"> WGH Manager </span>
      </NuxtLink>
    </div>

    <!-- Navigation -->
    <nav class="p-4 space-y-1">
      <NuxtLink
        v-for="item in filteredNavItems"
        :key="item.path"
        :to="item.path"
        class="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors"
        :class="[isActive(item.path) ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900']"
        @click="handleNavClick"
      >
        <IconBase :name="item.icon" class="w-5 h-5 shrink-0" />
        <span v-show="isOpen" class="whitespace-nowrap">{{ item.name }}</span>
      </NuxtLink>
    </nav>
  </aside>
</template>
