import type { Metadata } from 'next'
import { HistoryView } from '@/components/pos/views/history-view'

export const metadata: Metadata = { title: 'Sales History — Kassa' }

export default function Page() {
  return <HistoryView />
}
