<script setup lang="ts">
import type { OnboardingData } from '~/types'

definePageMeta({
  layout: 'auth',
  middleware: 'auth',
})

const { completeOnboarding, isLoading } = useAuth()
const error = ref('')

const handleSubmit = async (data: OnboardingData) => {
  try {
    error.value = ''
    await completeOnboarding(data)
  } catch (err) {
    console.error('Onboarding error:', err)
    error.value = '정보 저장 중 오류가 발생했습니다.'
  }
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
        <h1 class="text-2xl font-bold text-gray-900">환영합니다!</h1>
        <p class="text-gray-500 mt-1">추가 정보를 입력해주세요</p>
      </div>

      <!-- Error Message -->
      <div v-if="error" class="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg">
        <p class="text-sm text-red-600">{{ error }}</p>
      </div>

      <!-- User Info Form Component -->
      <UserInfoForm
        :is-loading="isLoading"
        @submit="handleSubmit"
      >
        <template #submit-button>
          {{ isLoading ? '저장 중...' : '시작하기' }}
        </template>
      </UserInfoForm>
    </div>
  </div>
</template>
