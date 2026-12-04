import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'

const defaultMessage = 'Kami sedang melakukan perawatan agar pengalaman berbelanja Anda semakin baik. Silakan kembali beberapa saat lagi.'

export default async function MaintenancePage() {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('maintenance_message')
    .eq('id', 'site')
    .maybeSingle()

  if (error) console.error('Pesan maintenance tidak dapat dimuat:', error.message)
  const message = data?.maintenance_message?.trim() || defaultMessage

  return (
    <main className="maintenance-page">
      <div className="maintenance-orbit" aria-hidden="true"><span /><i /></div>
      <p className="maintenance-wordmark">PARFIVRA <span>×</span> CLOTCH</p>
      <p className="maintenance-kicker">SEDANG DALAM PERAWATAN</p>
      <h1>Kembali dengan<br /><em>pengalaman baru.</em></h1>
      <span className="maintenance-rule" />
      <p className="maintenance-message">{message}</p>
      <Link href="/auth/login" className="maintenance-admin-link">Admin? Masuk ke panel <span aria-hidden="true">→</span></Link>
    </main>
  )
}
