import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/maintenance' || pathname.startsWith('/admin') || pathname.startsWith('/auth')) {
    return NextResponse.next()
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Mode maintenance tidak dapat diperiksa: konfigurasi Supabase belum tersedia.')
    return NextResponse.next()
  }

  try {
    const settingsUrl = new URL('/rest/v1/site_settings', supabaseUrl)
    settingsUrl.searchParams.set('id', 'eq.site')
    settingsUrl.searchParams.set('select', 'maintenance_enabled')

    const response = await fetch(settingsUrl, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error(`Mode maintenance tidak dapat diperiksa: Supabase mengembalikan HTTP ${response.status}.`)
      return NextResponse.next()
    }

    const settings: unknown = await response.json()
    if (!Array.isArray(settings)) {
      console.error('Mode maintenance tidak dapat diperiksa: respons Supabase tidak valid.')
      return NextResponse.next()
    }

    if (settings.some((setting) => setting?.maintenance_enabled === true)) {
      return NextResponse.redirect(new URL('/maintenance', request.url))
    }
  } catch (error) {
    console.error('Mode maintenance tidak dapat diperiksa:', error)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
