import type { Metadata } from 'next'
import { SettingsView } from '@/components/pos/views/settings-view'

export const metadata: Metadata = { title: 'Settings — Kassa' }

export default function Page() {
  const backendUrl = (process.env.DJANGO_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
  return <SettingsView backendUrl={backendUrl} />
}
