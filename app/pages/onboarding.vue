<script setup lang="ts">
import type { Position } from '~/types'

definePageMeta({
  layout: 'auth',
  middleware: 'auth',
})

const { completeOnboarding, isLoading, user } = useAuth()

const formData = ref({
  position: '' as Position | '',
  uniformNumber: undefined as number | undefined,
})

const formError = ref('')

const positions: { value: Position; label: string; description: string }[] = [
  { value: 'FIXO', label: '픽소 (Fixo)', description: '수비수' },
  { value: 'ALA', label: '알라 (Ala)', description: '측면 공격수' },
  { value: 'PIVO', label: '피보 (Pivo)', description: '중앙 공격수' },
]

const validateForm = (): boolean => {
  if (!formData.value.position) {
    formError.value = '포지션을 선택해주세요.'
    return false
  }

  if (formData.value.uniformNumber === undefined) {
    formError.value = '등번호를 입력해주세요.'
    return false
  }

  if (formData.value.uniformNumber < 1 || formData.value.uniformNumber > 99) {
    formError.value = '등번호는 1-99 사이의 숫자여야 합니다.'
    return false
  }

  formError.value = ''
  return true
}

const handleSubmit = async () => {
  if (!validateForm()) return

  try {
    await completeOnboarding({
      position: formData.value.position as Position,
      uniformNumber: formData.value.uniformNumber,
    })
  } catch (err) {
    console.error('Onboarding error:', err)
    formError.value = '정보 저장 중 오류가 발생했습니다.'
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
        <p class="text-gray-500 mt-1">{{ user?.name }}님의 추가 정보를 입력해주세요</p>
      </div>

      <!-- Form -->
      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Position Selection -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            포지션 <span class="text-red-500">*</span>
          </label>
          <div class="space-y-2">
            <label
              v-for="pos in positions"
              :key="pos.value"
              class="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
              :class="{
                'border-primary-600 bg-primary-50': formData.position === pos.value,
                'border-gray-300': formData.position !== pos.value,
              }"
            >
              <input
                type="radio"
                v-model="formData.position"
                :value="pos.value"
                class="w-4 h-4 text-primary-600 focus:ring-primary-500"
              />
              <div class="ml-3">
                <div class="font-medium text-gray-900">{{ pos.label }}</div>
                <div class="text-sm text-gray-500">{{ pos.description }}</div>
              </div>
            </label>
          </div>
        </div>

        <!-- Uniform Number -->
        <div>
          <label for="uniformNumber" class="block text-sm font-medium text-gray-700 mb-2">
            등번호 <span class="text-red-500">*</span>
          </label>
          <input
            id="uniformNumber"
            type="number"
            v-model.number="formData.uniformNumber"
            min="1"
            max="99"
            placeholder="1-99"
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <p class="text-xs text-gray-500 mt-1">1에서 99 사이의 숫자를 입력하세요</p>
        </div>

        <!-- Error Message -->
        <div v-if="formError" class="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p class="text-sm text-red-600">{{ formError }}</p>
        </div>

        <!-- Submit Button -->
        <button
          type="submit"
          class="w-full btn-primary"
          :disabled="isLoading"
        >
          {{ isLoading ? '저장 중...' : '시작하기' }}
        </button>
      </form>
    </div>
  </div>
</template>
