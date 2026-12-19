import { NextResponse } from 'next/server'

const WILAYAH_API_URL = 'https://wilayah.id/api'

type Region = { code: string; name: string }

function isRegion(value: unknown): value is Region {
  if (!value || typeof value !== 'object') return false
  const region = value as Record<string, unknown>
  return typeof region.code === 'string' && typeof region.name === 'string'
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams
  const level = searchParams.get('level')
  const code = searchParams.get('code')
  let endpoint: string

  if (level === 'provinces' && !code) {
    endpoint = 'provinces.json'
  } else if (level === 'regencies' && code && /^\d{2}$/.test(code)) {
    endpoint = `regencies/${code}.json`
  } else if (level === 'districts' && code && /^\d{2}\.\d{2}$/.test(code)) {
    endpoint = `districts/${code}.json`
  } else {
    return NextResponse.json({ error: 'Permintaan wilayah tidak valid.' }, { status: 400 })
  }

  try {
    const response = await fetch(`${WILAYAH_API_URL}/${endpoint}`, {
      next: { revalidate: 86400 },
    })
    if (!response.ok) {
      console.error(`Wilayah.id merespons dengan status ${response.status} untuk ${endpoint}.`)
      return NextResponse.json({ error: 'Data wilayah belum dapat dimuat.' }, { status: 502 })
    }

    const result = await response.json() as { data?: unknown }
    if (!Array.isArray(result.data)) {
      console.error(`Format data wilayah tidak valid untuk ${endpoint}.`)
      return NextResponse.json({ error: 'Format data wilayah tidak valid.' }, { status: 502 })
    }
    const regions = result.data.filter(isRegion)
    if (regions.length !== result.data.length) {
      console.error(`Format data wilayah tidak valid untuk ${endpoint}.`)
      return NextResponse.json({ error: 'Format data wilayah tidak valid.' }, { status: 502 })
    }

    return NextResponse.json({ data: regions })
  } catch (error) {
    console.error(`Gagal mengambil data wilayah untuk ${endpoint}:`, error)
    return NextResponse.json({ error: 'Data wilayah belum dapat dimuat.' }, { status: 502 })
  }
}
