<script setup lang="ts">
definePageMeta({
  layout: 'auth',
})

const { user, logout } = useAuth()

const handleLogout = async () => {
  await logout()
}
</script>

<template>
  <div class="w-full max-w-md">
    <div class="card p-8">
      <!-- Logo -->
      <div class="text-center mb-8">
        <div class="w-16 h-16 bg-yellow-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 class="text-2xl font-bold text-gray-900">접근 권한이 없습니다</h1>
      </div>

      <!-- Message -->
      <div class="text-center space-y-4 mb-8">
        <div class="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p class="text-sm text-gray-700 mb-2">
            <span class="font-semibold">{{ user?.name }}</span>님, 안녕하세요.
          </p>
          <p class="text-sm text-gray-600">
            이 페이지는 <strong>관리자</strong> 및 <strong>코칭스텝</strong> 전용입니다.
          </p>
        </div>

        <div class="text-left bg-gray-50 p-4 rounded-lg space-y-2">
          <p class="text-sm text-gray-700 font-medium">접근 권한을 받으려면:</p>
          <ol class="list-decimal list-inside text-sm text-gray-600 space-y-1 ml-2">
            <li>관리자에게 코칭스텝 권한을 요청하세요</li>
            <li>권한이 부여되면 다시 로그인해주세요</li>
          </ol>
        </div>
      </div>

      <!-- Logout Button -->
      <button
        class="w-full btn-primary bg-gray-600 hover:bg-gray-700"
        @click="handleLogout"
      >
        로그아웃
      </button>

      <p class="text-xs text-gray-400 text-center mt-6">
        문의사항이 있으시면 관리자에게 연락해주세요
      </p>
    </div>
  </div>
</template>
