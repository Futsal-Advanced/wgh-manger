// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss', '@vueuse/nuxt'],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      title: 'WGH Manager - 아카데미 관리 시스템',
      meta: [
        { name: 'description', content: '풋살/축구 아카데미 관리자 콘솔' },
        { name: 'theme-color', content: '#2563eb' }, // primary color
      ],
      link: [
        { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css' },
        { rel: 'icon', type: 'image/jpeg', href: '/logo.jpg' },
        { rel: 'apple-touch-icon', href: '/logo.jpg' },
      ],
    },
    layoutTransition: {
      name: 'layout',
      mode: 'out-in',
    },
    pageTransition: {
      name: 'page',
      mode: 'out-in',
    },
  },

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.ts',
  },

  runtimeConfig: {
    kakaoRestApiKey: process.env.KAKAO_REST_API_KEY, // 서버 전용
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL || 'http://localhost:8080',
      kakaoRestApiKey: process.env.NUXT_PUBLIC_KAKAO_REST_API_KEY, // 클라이언트용
    },
  },
});
