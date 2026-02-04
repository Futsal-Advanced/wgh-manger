<script setup lang="ts">
import type { Position } from '~/types'

interface Props {
  initialName?: string
  initialPosition?: Position
  isLoading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  initialName: '',
  initialPosition: undefined,
  isLoading: false,
})

const emit = defineEmits<{
  submit: [data: { name: string; position: Position }]
}>()

const formData = ref({
  name: props.initialName,
  position: props.initialPosition || ('' as Position | ''),
})

const formError = ref('')

const positions: { value: Position; label: string; description: string }[] = [
  { value: 'FIXO', label: '픽소 (Fixo)', description: '수비수' },
  { value: 'ALA', label: '알라 (Ala)', description: '측면 공격수' },
  { value: 'PIVO', label: '피보 (Pivo)', description: '중앙 공격수' },
]

// Props 변경 시 폼 데이터 업데이트
watch(() => props.initialName, (newName) => {
  formData.value.name = newName
})

watch(() => props.initialPosition, (newPosition) => {
  formData.value.position = newPosition || ''
})

const validateForm = (): boolean => {
  if (!formData.value.name || formData.value.name.trim().length === 0) {
    formError.value = '이름을 입력해주세요.'
    return false
  }

  if (formData.value.name.trim().length < 2) {
    formError.value = '이름은 최소 2자 이상이어야 합니다.'
    return false
  }

  if (!formData.value.position) {
    formError.value = '포지션을 선택해주세요.'
    return false
  }

  formError.value = ''
  return true
}

const handleSubmit = () => {
  if (!validateForm()) return

  emit('submit', {
    name: formData.value.name.trim(),
    position: formData.value.position as Position,
  })
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-6">
    <!-- Name Input -->
    <div>
      <label for="name" class="block text-sm font-medium text-gray-700 mb-2">
        이름 <span class="text-red-500">*</span>
      </label>
      <input
        id="name"
        type="text"
        v-model="formData.name"
        placeholder="이름을 입력하세요"
        class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        :disabled="isLoading"
      />
    </div>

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
            'opacity-50 cursor-not-allowed': isLoading,
          }"
        >
          <input
            type="radio"
            v-model="formData.position"
            :value="pos.value"
            :disabled="isLoading"
            class="w-4 h-4 text-primary-600 focus:ring-primary-500"
          />
          <div class="ml-3">
            <div class="font-medium text-gray-900">{{ pos.label }}</div>
            <div class="text-sm text-gray-500">{{ pos.description }}</div>
          </div>
        </label>
      </div>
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
      <slot name="submit-button">
        {{ isLoading ? '저장 중...' : '저장하기' }}
      </slot>
    </button>
  </form>
</template>
