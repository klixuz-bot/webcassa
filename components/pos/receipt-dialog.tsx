'use client'

import { CircleCheck, CircleX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Sale } from '@/lib/api'
import { formatKZT } from '@/lib/pos'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { ProductImage } from './product-image'

export function ReceiptDialog({ sale, onClose }: { sale: Sale | null; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Dialog open={!!sale} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {sale && (
          <>
            <DialogHeader>
              <div
                className={cn(
                  'mb-2 flex size-11 items-center justify-center rounded-full',
                  sale.cancelled ? 'bg-destructive/10 text-destructive' : 'bg-accent text-success',
                )}
              >
                {sale.cancelled ? <CircleX className="size-6" aria-hidden /> : <CircleCheck className="size-6" aria-hidden />}
              </div>
              <DialogTitle className="text-lg">{t('receipt')} #{sale.n}</DialogTitle>
              <DialogDescription>
                {sale.cancelled ? t('cancelled') : t('completed')} · {sale.time}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-dashed bg-muted/50 p-4">
              <ul className="flex flex-col gap-3">
                {sale.lines.map((line) => (
                  <li key={line.name} className="flex items-start justify-between gap-4 text-sm">
                    <ProductImage src={line.image} alt={line.name} className="size-10 shrink-0 rounded-md" />
                    <div className="flex flex-col">
                      <span className="font-medium">{line.name}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {line.qty} × {formatKZT(line.sum / line.qty)}
                      </span>
                    </div>
                    <span className="font-medium tabular-nums">{formatKZT(line.sum)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-baseline justify-between border-t border-dashed pt-4">
                <span className="text-sm text-muted-foreground">{t('total')}</span>
                <span className={cn('text-2xl font-semibold tabular-nums', sale.cancelled && 'line-through text-muted-foreground')}>
                  {formatKZT(sale.total)}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button className="h-11 w-full text-base sm:w-auto sm:px-6" onClick={onClose} autoFocus>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
