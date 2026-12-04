'use client'

import { CircleAlert, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { STOCK_LABEL, stockLevel } from '@/lib/pos'
import { cn } from '@/lib/utils'
import type { ShopState } from '@/lib/api'
import { usePos } from './pos-provider'

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-8', className)}>{children}</div>
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn('rounded-xl border bg-card shadow-xs', className)}>{children}</section>
}

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
}: {
  label: string
  value: string
  hint?: string
  icon: React.ComponentType<{ className?: string }>
  tone?: 'default' | 'success' | 'destructive'
}) {
  return (
    <Panel className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            'flex size-9 items-center justify-center rounded-lg',
            tone === 'success' && 'bg-accent text-success',
            tone === 'destructive' && 'bg-destructive/10 text-destructive',
            tone === 'default' && 'bg-muted text-foreground',
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
    </Panel>
  )
}

export function StockBadge({ stock }: { stock: number }) {
  const level = stockLevel(stock)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium',
        level === 'ok' && 'bg-accent text-accent-foreground',
        level === 'low' && 'bg-warning/10 text-warning',
        level === 'out' && 'bg-destructive/10 text-destructive',
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          level === 'ok' && 'bg-success',
          level === 'low' && 'bg-warning',
          level === 'out' && 'bg-destructive',
        )}
        aria-hidden
      />
      {level === 'out' ? STOCK_LABEL.out : `${stock} ${STOCK_LABEL[level].toLowerCase()}`}
    </span>
  )
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border bg-muted px-1 font-sans text-[11px] font-medium text-muted-foreground">
      {children}
    </kbd>
  )
}

export function StateGate({
  children,
  skeleton,
}: {
  children: (state: ShopState) => React.ReactNode
  skeleton?: React.ReactNode
}) {
  const { state, error, retry } = usePos()
  if (state) return <>{children(state)}</>
  if (error) {
    return (
      <Panel className="flex flex-col items-center gap-4 p-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlert className="size-6" aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">Cannot reach the cashier server</h2>
          <p className="max-w-sm text-sm text-muted-foreground text-pretty">
            The Django backend did not respond. Make sure it is running and that DJANGO_API_URL points to it.
          </p>
        </div>
        <Button variant="outline" className="h-10 px-4" onClick={retry}>
          <RotateCw /> Try again
        </Button>
      </Panel>
    )
  }
  return (
    <>
      {skeleton ?? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      )}
    </>
  )
}
