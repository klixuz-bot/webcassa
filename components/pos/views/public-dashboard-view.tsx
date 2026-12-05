'use client'

import { Heart, Package, ReceiptText, Trophy } from 'lucide-react'
import { formatKZT, shiftStats } from '@/lib/pos'
import { Page, StatCard, StateGate } from '../shared'
import { useI18n } from '@/lib/i18n'

const GOAL = 50000

export function PublicDashboardView() {
  const { t } = useI18n()
  return <Page className="max-w-5xl">
    <StateGate>{(state) => {
      const stats = shiftStats(state.sales)
      const sold = new Map<string, number>()
      for (const sale of state.sales) if (!sale.cancelled) for (const line of sale.lines) sold.set(line.name, (sold.get(line.name) ?? 0) + line.qty)
      const best = [...sold.entries()].sort((a, b) => b[1] - a[1])[0]
      const progress = Math.min(100, Math.round((state.revenue / GOAL) * 100))
      return <div className="flex flex-col gap-6">
        <div className="rounded-2xl bg-primary p-7 text-primary-foreground shadow-lg">
          <p className="text-sm font-medium text-primary-foreground/70">{t('fundraiser')}</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">{t('fundraiserText')}</h2>
          <div className="mt-6 flex items-end justify-between gap-4"><div><p className="text-4xl font-semibold">{formatKZT(state.revenue)}</p><p className="mt-1 text-sm text-primary-foreground/70">{t('raisedOf')} {formatKZT(GOAL)}</p></div><span className="text-3xl font-semibold">{progress}%</span></div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-primary-foreground/20"><div className="h-full rounded-full bg-primary-foreground transition-all" style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={t('successfulOrders')} value={String(stats.completed)} icon={ReceiptText} />
          <StatCard label={t('itemsSold')} value={String(stats.itemsSold)} icon={Package} />
          <StatCard label={t('bestSeller')} value={best?.[0] ?? '—'} icon={Trophy} tone="success" />
          <StatCard label={t('inventoryLeft')} value={String(state.products.reduce((sum, p) => sum + p.stock, 0))} icon={Heart} />
        </div>
        <p className="text-center text-sm text-muted-foreground">{t('updatesLive')}</p>
      </div>
    }}</StateGate>
  </Page>
}
