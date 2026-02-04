<script setup lang="ts">
definePageMeta({
  layout: 'auth',
})

const { loginWithKakao, isLoading } = useAuth()

const handleLogin = async () => {
  await loginWithKakao()
}
</script>

<template>
  <div class="w-full max-w-md">
    <div class="card p-8">
      <!-- Logo -->
      <div class="text-center mb-8">
        <div class="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <span class="text-white font-bold text-2xl">W</span>
        </div>
        <h1 class="text-2xl font-bold text-gray-900">WGH Manager</h1>
        <p class="text-gray-500 mt-1">아카데미 관리 시스템</p>
      </div>

      <!-- Login Button -->
      <button
        class="w-full flex items-center justify-center gap-3 bg-[#FEE500] text-[#191919] font-medium py-3 px-4 rounded-xl hover:bg-[#FDD835] transition-colors disabled:opacity-50"
        :disabled="isLoading"
        @click="handleLogin"
      >
        <!-- Kakao Icon -->
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3C6.48 3 2 6.58 2 11c0 2.77 1.8 5.2 4.5 6.6-.2.76-.73 2.74-.84 3.16-.13.5.18.5.38.36.16-.1 2.55-1.73 3.58-2.44.77.12 1.57.18 2.38.18 5.52 0 10-3.58 10-8 0-4.42-4.48-8-10-8z"/>
        </svg>
        <span>{{ isLoading ? '로그인 중...' : '카카오 로그인' }}</span>
      </button>

      <p class="text-xs text-gray-400 text-center mt-6">
        관리자 및 코칭스텝 전용입니다
      </p>
    </div>
  </div>
</template>
