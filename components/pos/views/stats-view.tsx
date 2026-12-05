'use client'

import { Banknote, Calculator, CircleX, Package, ReceiptText } from 'lucide-react'
import { formatKZT, productIcon, shiftStats } from '@/lib/pos'
import { ResetShiftButton, UndoLastButton } from '../shift-actions'
import { useI18n } from '@/lib/i18n'
import { Page, Panel, PanelHeader, StatCard, StateGate, StockBadge } from '../shared'

export function StatsView() {
  const { t } = useI18n()
  return (
    <Page>
      <StateGate>
        {(state) => {
          const stats = shiftStats(state.sales)
          const soldByProduct = new Map<string, { qty: number; sum: number }>()
          for (const sale of state.sales) {
            if (sale.cancelled) continue
            for (const line of sale.lines) {
              const entry = soldByProduct.get(line.name) ?? { qty: 0, sum: 0 }
              entry.qty += line.qty
              entry.sum += line.sum
              soldByProduct.set(line.name, entry)
            }
          }
          return (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="col-span-2 lg:col-span-1">
                  <StatCard label={t('revenue')} value={formatKZT(state.revenue)} icon={Banknote} tone="success" />
                </div>
                <StatCard label={t('completedSales')} value={String(stats.completed)} icon={ReceiptText} />
                <StatCard label={t('cancelledSales')} value={String(stats.cancelled)} icon={CircleX} tone="destructive" />
                <StatCard label={t('itemsSold')} value={String(stats.itemsSold)} icon={Package} />
                <StatCard label={t('averageReceipt')} value={formatKZT(stats.average)} icon={Calculator} />
              </div>

              <Panel className="overflow-hidden">
                <PanelHeader title={t('byProduct')} description={t('soldVsStock')} />
                <ul className="flex flex-col divide-y">
                  {state.products.map((p) => {
                    const Icon = productIcon(p.name)
                    const sold = soldByProduct.get(p.name) ?? { qty: 0, sum: 0 }
                    const startEstimate = p.stock + sold.qty
                    const pct = startEstimate ? Math.round((sold.qty / startEstimate) * 100) : 0
                    return (
                      <li key={p.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
                        <div className="flex flex-1 items-center gap-3">
                          <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                            <Icon className="size-4" aria-hidden />
                          </span>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{p.name}</span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {sold.qty} sold · {formatKZT(sold.sum)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 sm:w-80">
                          <div
                            className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${p.name} sell-through`}
                          >
                            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                          </div>
                          <StockBadge stock={p.stock} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </Panel>

              <Panel>
                <PanelHeader title={t('shiftControls')} />
                <div className="flex flex-col gap-3 p-5 sm:flex-row sm:flex-wrap">
                  <UndoLastButton />
                  <ResetShiftButton />
                </div>
              </Panel>
            </>
          )
        }}
      </StateGate>
    </Page>
  )
}
