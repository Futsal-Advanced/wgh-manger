interface DaumPostcodeData {
  roadAddress: string
  jibunAddress: string
  zonecode: string
  buildingName?: string
}

interface KakaoGeocodingResponse {
  documents: Array<{
    address?: {
      x: string
      y: string
    }
    road_address?: {
      x: string
      y: string
    }
  }>
}

declare global {
  interface Window {
    daum?: {
      Postcode: new (options: {
        oncomplete: (data: DaumPostcodeData) => void
        width: string
        height: string
      }) => {
        embed: (container: HTMLElement | null | undefined) => void
      }
    }
  }
}

export function useKakaoAddress() {
  const config = useRuntimeConfig()

  /**
   * Daum Postcode 스크립트 동적 로드
   */
  const loadDaumPostcodeScript = (): Promise<void> => {
    return new Promise<void>((resolve, reject) => {
      // 이미 로드된 경우
      if (window.daum?.Postcode) {
        resolve()
        return
      }

      const script = document.createElement('script')
      script.src = '//t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Failed to load Daum Postcode script'))
      document.head.appendChild(script)
    })
  }

  /**
   * 주소 → 좌표 변환 (카카오 로컬 API)
   */
  const getCoordinates = async (
    address: string
  ): Promise<{ latitude: number; longitude: number } | null> => {
    const apiKey = config.public.kakaoRestApiKey

    if (!apiKey || apiKey === 'your_kakao_rest_api_key_here') {
      console.warn('Kakao API key not configured')
      return null
    }

    try {
      const response = await $fetch<KakaoGeocodingResponse>(
        'https://dapi.kakao.com/v2/local/search/address.json',
        {
          params: { query: address },
          headers: {
            Authorization: `KakaoAK ${apiKey}`,
          },
        }
      )

      const doc = response.documents[0]
      if (!doc) {
        console.warn('No geocoding result found for address:', address)
        return null
      }

      const coord = doc.road_address || doc.address
      if (!coord) {
        console.warn('No coordinates found in geocoding result')
        return null
      }

      return {
        latitude: parseFloat(coord.y),
        longitude: parseFloat(coord.x),
      }
    } catch (error) {
      console.error('Geocoding error:', error)
      return null
    }
  }

  return {
    loadDaumPostcodeScript,
    getCoordinates,
  }
}
