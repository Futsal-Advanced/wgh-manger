<script setup lang="ts">
// 상세 페이지는 더 이상 사용하지 않고 드로어로 통합됨
// 직접 접근 시 목록 페이지로 리다이렉트
definePageMeta({
  middleware: async (to, from) => {
    // 목록 페이지로 리다이렉트
    return navigateTo('/lessons')
  }
})
</script>

<template>
  <div class="p-8 text-center">
    <p class="text-gray-500">수업 목록으로 이동 중...</p>
  </div>
</template>
