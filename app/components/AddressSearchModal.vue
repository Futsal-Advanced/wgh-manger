<script setup lang="ts">
import type { AddressData } from '~/types'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [address: AddressData]
}>()

const { loadDaumPostcodeScript, getCoordinates } = useKakaoAddress()
const postcodeContainer = ref<HTMLElement>()
const isLoading = ref(false)
const errorMessage = ref('')

const handleAddressSelect = async (data: any) => {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const address = data.roadAddress || data.jibunAddress

    // 좌표 변환
    const coords = await getCoordinates(address)

    if (!coords) {
      // 좌표 변환 실패 시에도 주소는 저장
      console.warn('좌표 변환 실패, 주소만 저장합니다')
    }

    emit('select', {
      address,
      latitude: coords?.latitude || 0,
      longitude: coords?.longitude || 0,
    })

    emit('update:modelValue', false)
  } catch (error) {
    console.error('Address selection error:', error)
    errorMessage.value = '주소 처리 중 오류가 발생했습니다.'
  } finally {
    isLoading.value = false
  }
}

const initPostcode = async () => {
  try {
    await loadDaumPostcodeScript()

    if (!window.daum?.Postcode) {
      throw new Error('Daum Postcode is not available')
    }

    new window.daum.Postcode({
      oncomplete: handleAddressSelect,
      width: '100%',
      height: '100%',
    }).embed(postcodeContainer.value)
  } catch (error) {
    console.error('Failed to initialize Daum Postcode:', error)
    errorMessage.value = '주소 검색 서비스를 불러올 수 없습니다.'
  }
}

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      nextTick(() => {
        initPostcode()
      })
    }
  }
)
</script>

<template>
  <div
    v-if="modelValue"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
    @click.self="$emit('update:modelValue', false)"
  >
    <div class="card p-0 w-full max-w-2xl h-[600px] overflow-hidden">
      <!-- 헤더 -->
      <div class="p-4 border-b flex items-center justify-between bg-white">
        <h3 class="font-semibold text-gray-900">주소 검색</h3>
        <button
          @click="$emit('update:modelValue', false)"
          class="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
        >
          <IconBase name="x" class="w-5 h-5" />
        </button>
      </div>

      <!-- 에러 메시지 -->
      <div v-if="errorMessage" class="p-4 bg-red-50 border-b border-red-200">
        <p class="text-sm text-red-600">{{ errorMessage }}</p>
      </div>

      <!-- Postcode 컨테이너 -->
      <div ref="postcodeContainer" class="h-[calc(100%-60px)] bg-white" />

      <!-- 로딩 오버레이 -->
      <div
        v-if="isLoading"
        class="absolute inset-0 bg-white/90 flex items-center justify-center"
      >
        <div class="text-center">
          <div
            class="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"
          />
          <p class="text-sm text-gray-600 mt-4">좌표 변환 중...</p>
        </div>
      </div>
    </div>
  </div>
</template>
