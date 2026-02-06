<script setup lang="ts">
import type { AddressData } from '~/types';

const props = defineProps<{
  modelValue?: string;
  placeholder?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'select': [address: AddressData];
}>();

const showModal = ref(false);

const handleAddressSelect = (addressData: AddressData) => {
  emit('update:modelValue', addressData.address);
  emit('select', addressData);
};
</script>

<template>
  <div class="flex gap-2">
    <input
      :value="modelValue"
      type="text"
      readonly
      :placeholder="placeholder || '주소를 검색하세요'"
      :disabled="disabled"
      class="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-pointer focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
      @click="!disabled && (showModal = true)"
    />
    <button type="button" class="btn btn-outline px-4 flex items-center" :disabled="disabled" @click="showModal = true">
      <IconBase name="search" class="w-4 h-4 mr-1" />
      검색
    </button>

    <AddressSearchModal v-model="showModal" @select="handleAddressSelect" />
  </div>
</template>
