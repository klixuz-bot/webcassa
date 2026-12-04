import type { Metadata } from 'next'
import { SaleView } from '@/components/pos/views/sale-view'

export const metadata: Metadata = { title: 'New Sale — Kassa' }

export default function Page() {
  return <SaleView />
}
