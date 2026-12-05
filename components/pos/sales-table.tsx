'use client'

import { ReceiptText, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Sale } from '@/lib/api'
import { formatKZT, itemCount } from '@/lib/pos'
import { cn } from '@/lib/utils'
import { usePos } from './pos-provider'

export function SaleStatus({ cancelled }: { cancelled: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium',
        cancelled ? 'bg-destructive/10 text-destructive' : 'bg-accent text-accent-foreground',
      )}
    >
      <span className={cn('size-1.5 rounded-full', cancelled ? 'bg-destructive' : 'bg-success')} aria-hidden />
      {cancelled ? 'Cancelled' : 'Completed'}
    </span>
  )
}

export function SalesTable({ sales, emptyHint }: { sales: Sale[]; emptyHint?: string }) {
  const { setOpenReceipt, cancelSale, pending } = usePos()

  if (sales.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ReceiptText className="size-5" aria-hidden />
        </span>
        <p className="font-medium">No receipts yet</p>
        <p className="text-sm text-muted-foreground">{emptyHint ?? 'Completed sales will appear here.'}</p>
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-5">Receipt</TableHead>
          <TableHead>Time</TableHead>
          <TableHead className="hidden sm:table-cell">Products</TableHead>
          <TableHead className="text-right">Items</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="pr-5 text-right">Status</TableHead>
          <TableHead className="pr-5 text-right"><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sales.map((sale) => (
          <TableRow key={sale.n} className="cursor-pointer" onClick={() => setOpenReceipt(sale)}>
            <TableCell className="pl-5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setOpenReceipt(sale)
                }}
                className="rounded font-semibold tabular-nums outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                #{sale.n}
                <span className="sr-only"> — view receipt</span>
              </button>
            </TableCell>
            <TableCell className="tabular-nums text-muted-foreground">{sale.time}</TableCell>
            <TableCell className="hidden max-w-64 truncate text-muted-foreground sm:table-cell">
              {sale.lines.map((l) => `${l.name} × ${l.qty}`).join(', ')}
            </TableCell>
            <TableCell className="text-right tabular-nums">{itemCount(sale)}</TableCell>
            <TableCell
              className={cn('text-right font-semibold tabular-nums', sale.cancelled && 'text-muted-foreground line-through')}
            >
              {formatKZT(sale.total)}
            </TableCell>
            <TableCell className="pr-5 text-right">
              <SaleStatus cancelled={sale.cancelled} />
            </TableCell>
            <TableCell className="pr-5 text-right">
              {!sale.cancelled && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending !== null}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (window.confirm(`Cancel receipt #${sale.n}? Stock will be restored and ${formatKZT(sale.total)} refunded.`)) void cancelSale(sale)
                  }}
                  className="text-destructive hover:text-destructive"
                >
                  <XCircle aria-hidden /> Cancel
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
