<script setup lang="ts">
definePageMeta({
  layout: 'auth',
});

const route = useRoute();
const { handleKakaoCallback } = useAuth();

const error = ref<string | null>(null);
const isProcessing = ref(true);

onMounted(async () => {
  const accessToken = route.query.accessToken as string;
  const refreshToken = route.query.refreshToken as string;
  const onboardingRequired = route.query.onboardingRequired === 'true';

  if (!accessToken || !refreshToken) {
    error.value = '인증 정보가 없습니다.';
    isProcessing.value = false;
    return;
  }

  try {
    await handleKakaoCallback(accessToken, refreshToken, onboardingRequired);
  } catch (err) {
    console.error('OAuth callback error:', err);
    error.value = '로그인 처리 중 오류가 발생했습니다.';
    isProcessing.value = false;
  }
});

const goToLogin = () => {
  navigateTo('/login');
};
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
      </div>

      <!-- Processing State -->
      <div v-if="isProcessing" class="text-center py-8">
        <div class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
        <p class="text-gray-600">로그인 처리 중...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="text-center py-8">
        <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </div>
        <p class="text-red-600 mb-4">{{ error }}</p>
        <button class="btn-primary" @click="goToLogin">로그인 페이지로 돌아가기</button>
      </div>
    </div>
  </div>
</template>
