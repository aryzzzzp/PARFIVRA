import { NextResponse, type NextRequest } from 'next/server'

const MAINTENANCE_CACHE_TTL_MS = 10_000
let maintenanceCache: { enabled: boolean; expiresAt: number } | null = null
let maintenanceCheck: Promise<boolean | null> | null = null

async function fetchMaintenanceStatus(): Promise<boolean | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Mode maintenance tidak dapat diperiksa: konfigurasi Supabase belum tersedia.')
    return null
  }

  const settingsUrl = new URL('/rest/v1/site_settings', supabaseUrl)
  settingsUrl.searchParams.set('id', 'eq.site')
  settingsUrl.searchParams.set('select', 'maintenance_enabled')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 2500)

  try {
    const response = await fetch(settingsUrl, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      cache: 'no-store',
      signal: controller.signal,
    })

    if (!response.ok) {
      console.error(`Mode maintenance tidak dapat diperiksa: Supabase mengembalikan HTTP ${response.status}.`)
      return null
    }

    const settings: unknown = await response.json()
    if (!Array.isArray(settings)) {
      console.error('Mode maintenance tidak dapat diperiksa: respons Supabase tidak valid.')
      return null
    }

    return settings.some((setting) =>
      typeof setting === 'object'
      && setting !== null
      && 'maintenance_enabled' in setting
      && setting.maintenance_enabled === true
    )
  } catch (error) {
    console.error('Mode maintenance tidak dapat diperiksa:', error)
    return null
  } finally {
    clearTimeout(timeout)
  }
}

async function isMaintenanceEnabled(): Promise<boolean | null> {
  const now = Date.now()
  if (maintenanceCache && maintenanceCache.expiresAt > now) return maintenanceCache.enabled

  if (!maintenanceCheck) {
    maintenanceCheck = fetchMaintenanceStatus().finally(() => {
      maintenanceCheck = null
    })
  }

  const enabled = await maintenanceCheck
  if (enabled !== null) {
    maintenanceCache = { enabled, expiresAt: Date.now() + MAINTENANCE_CACHE_TTL_MS }
  }
  return enabled
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/maintenance' || pathname.startsWith('/admin') || pathname.startsWith('/auth')) {
    return NextResponse.next()
  }

  if (await isMaintenanceEnabled()) {
    return NextResponse.redirect(new URL('/maintenance', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
