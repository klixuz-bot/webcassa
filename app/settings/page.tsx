import type { Metadata } from 'next'
import { SettingsView } from '@/components/pos/views/settings-view'

export const metadata: Metadata = { title: 'Settings — Kassa' }

export default function Page() {
  return <SettingsView backendUrl="/api/* → backend service (same deployment)" />
}
