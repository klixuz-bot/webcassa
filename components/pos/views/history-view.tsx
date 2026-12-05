'use client'

import { useState } from 'react'
import { formatKZT } from '@/lib/pos'
import { cn } from '@/lib/utils'
import { SalesTable } from '../sales-table'
import { UndoLastButton } from '../shift-actions'
import { Page, Panel, StateGate } from '../shared'
import { useI18n } from '@/lib/i18n'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
] as const

type Filter = (typeof FILTERS)[number]['id']

export function HistoryView() {
  const [filter, setFilter] = useState<Filter>('all')
  const { t } = useI18n()

  return (
    <Page>
      <StateGate>
        {(state) => {
          const sales = [...state.sales]
            .reverse()
            .filter((s) => (filter === 'all' ? true : filter === 'cancelled' ? s.cancelled : !s.cancelled))
          return (
            <Panel className="overflow-hidden">
              <div className="flex flex-col gap-4 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-semibold">{t('receiptsShift')}</h2>
                  <p className="text-sm text-muted-foreground">
                    {state.sales.length} receipts · {formatKZT(state.revenue)} revenue. Select a row for details.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div role="group" aria-label={t('filterReceipts')} className="flex rounded-lg bg-muted p-1">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={filter === f.id}
                        onClick={() => setFilter(f.id)}
                        className={cn(
                          'h-8 rounded-md px-3 text-sm font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-ring',
                          filter === f.id ? 'bg-card shadow-xs' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {f.id === 'all' ? t('all') : f.id === 'completed' ? t('completed') : t('cancelled')}
                      </button>
                    ))}
                  </div>
                  <UndoLastButton />
                </div>
              </div>
              <SalesTable
                sales={sales}
                emptyHint={filter === 'all' ? undefined : `No ${filter} receipts this shift.`}
              />
            </Panel>
          )
        }}
      </StateGate>
    </Page>
  )
}
