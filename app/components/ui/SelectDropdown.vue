<script setup lang="ts">
interface Option {
  value: any;
  label: string;
}

interface Props {
  modelValue: any;
  options: Option[];
  placeholder?: string;
  minWidth?: string;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '선택하세요',
  minWidth: '120px',
});

const emit = defineEmits<{
  'update:modelValue': [value: any];
}>();

const isOpen = ref(false);

// 선택된 옵션의 라벨
const selectedLabel = computed(() => {
  const selected = props.options.find((opt) => opt.value === props.modelValue);
  return selected?.label || props.placeholder;
});

// 옵션 선택
const selectOption = (value: any) => {
  emit('update:modelValue', value);
  isOpen.value = false;
};

// 드롭다운 닫기
const closeDropdown = () => {
  isOpen.value = false;
};
</script>

<template>
  <div class="relative">
    <!-- 드롭다운 버튼 -->
    <button
      type="button"
      class="inline-flex items-center justify-between text-base bg-white border border-gray-300 rounded-lg px-3 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
      :style="{ minWidth }"
      @click="isOpen = !isOpen"
    >
      <span class="truncate">{{ selectedLabel }}</span>
      <svg
        class="w-4 h-4 ml-2 flex-shrink-0 transition-transform"
        :class="{ 'rotate-180': isOpen }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <!-- 드롭다운 메뉴 -->
    <Transition
      enter-active-class="transition ease-out duration-100"
      enter-from-class="transform opacity-0 scale-95"
      enter-to-class="transform opacity-100 scale-100"
      leave-active-class="transition ease-in duration-75"
      leave-from-class="transform opacity-100 scale-100"
      leave-to-class="transform opacity-0 scale-95"
    >
      <div
        v-if="isOpen"
        class="absolute left-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-lg shadow-lg min-w-full max-h-60 overflow-y-auto"
      >
        <ul class="py-1">
          <li v-for="option in options" :key="String(option.value)">
            <button
              type="button"
              class="w-full text-left px-4 py-2 text-base hover:bg-gray-100 transition-colors"
              :class="{ 'bg-primary-50 text-primary-700 font-medium': modelValue === option.value }"
              @click="selectOption(option.value)"
            >
              {{ option.label }}
            </button>
          </li>
        </ul>
      </div>
    </Transition>

    <!-- 외부 클릭 감지용 오버레이 -->
    <div v-if="isOpen" class="fixed inset-0 z-40" @click="closeDropdown" />
  </div>
</template>
