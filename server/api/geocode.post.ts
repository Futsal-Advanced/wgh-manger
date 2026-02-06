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

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody(event)
  const { address } = body

  if (!address) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Address is required',
    })
  }

  const apiKey = config.kakaoRestApiKey

  if (!apiKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Kakao API key not configured',
    })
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
      return {
        success: false,
        error: 'No geocoding result found',
      }
    }

    const coord = doc.road_address || doc.address
    if (!coord) {
      return {
        success: false,
        error: 'No coordinates found',
      }
    }

    return {
      success: true,
      data: {
        latitude: parseFloat(coord.y),
        longitude: parseFloat(coord.x),
      },
    }
  } catch (error: any) {
    console.error('Geocoding API error:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.message || 'Failed to geocode address',
    })
  }
})
