'use client'

import Link from 'next/link'
import { ArrowRight, Banknote, CircleX, Package, ReceiptText, ShoppingCart } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { formatKZT, productIcon, shiftStats } from '@/lib/pos'
import { cn } from '@/lib/utils'
import { SalesTable } from '../sales-table'
import { Page, Panel, PanelHeader, StatCard, StateGate, StockBadge } from '../shared'

export function DashboardView() {
  return (
    <Page>
      <StateGate>
        {(state) => {
          const stats = shiftStats(state.sales)
          const recent = [...state.sales].reverse().slice(0, 5)
          return (
            <>
              <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between md:p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-semibold tracking-tight text-balance">Ready for the next customer</h2>
                  <p className="text-sm text-muted-foreground">
                    {state.products.reduce((a, p) => a + p.stock, 0)} items on the desk across {state.products.length}{' '}
                    products.
                  </p>
                </div>
                <Link href="/sale" className={cn(buttonVariants(), 'h-12 gap-2 rounded-xl px-5 text-base font-semibold')}>
                  <ShoppingCart aria-hidden /> Start new sale <ArrowRight aria-hidden />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Revenue" value={formatKZT(state.revenue)} hint="Completed sales only" icon={Banknote} tone="success" />
                <StatCard label="Completed" value={String(stats.completed)} hint="Receipts this shift" icon={ReceiptText} />
                <StatCard label="Items sold" value={String(stats.itemsSold)} hint="Excluding cancellations" icon={Package} />
                <StatCard label="Cancelled" value={String(stats.cancelled)} hint="Undone receipts" icon={CircleX} tone="destructive" />
              </div>

              <div className="grid gap-6 lg:grid-cols-5">
                <Panel className="lg:col-span-2">
                  <PanelHeader title="Stock on the desk" description="Live from the cashier server" />
                  <ul className="flex flex-col divide-y">
                    {state.products.map((p) => {
                      const Icon = productIcon(p.name)
                      return (
                        <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                          <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                            <Icon className="size-4" aria-hidden />
                          </span>
                          <div className="flex flex-1 flex-col">
                            <span className="text-sm font-medium">{p.name}</span>
                            <span className="text-xs text-muted-foreground tabular-nums">{formatKZT(p.price)}</span>
                          </div>
                          <StockBadge stock={p.stock} />
                        </li>
                      )
                    })}
                  </ul>
                </Panel>
                <Panel className="overflow-hidden lg:col-span-3">
                  <PanelHeader
                    title="Recent receipts"
                    action={
                      <Link href="/history" className="text-sm font-medium text-accent-foreground hover:underline">
                        View all
                      </Link>
                    }
                  />
                  <SalesTable sales={recent} />
                </Panel>
              </div>
            </>
          )
        }}
      </StateGate>
    </Page>
  )
}
