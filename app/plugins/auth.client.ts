export default defineNuxtPlugin(async () => {
  const { initAuth } = useAuth()

  // 앱 시작 시 인증 상태 복구 (라우팅 전 실행)
  await initAuth()
})
