import type { Metadata } from 'next'
import { StatsView } from '@/components/pos/views/stats-view'

export const metadata: Metadata = { title: 'Shift Statistics — Kassa' }

export default function Page() {
  return <StatsView />
}
