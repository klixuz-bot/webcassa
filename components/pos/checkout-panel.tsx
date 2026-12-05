'use client'

import { LoaderCircle, Minus, Plus, ShoppingCart, Trash2, TriangleAlert, Undo2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatKZT } from '@/lib/pos'
import { cn } from '@/lib/utils'
import { usePos } from './pos-provider'
import { Kbd } from './shared'
import { useI18n } from '@/lib/i18n'
import { ProductImage } from './product-image'

function CompleteButton({ className }: { className?: string }) {
  const { completeSale, pending, cartCount } = usePos()
  const { t } = useI18n()
  const busy = pending === 'confirm'
  return (
    <Button
      onClick={() => void completeSale()}
      disabled={busy || cartCount === 0}
      className={cn('h-14 w-full gap-2 rounded-xl text-base font-semibold', className)}
    >
      {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
      {busy ? 'Processing…' : t('completeSale')}
      {!busy && (
        <kbd className="ml-1 rounded bg-primary-foreground/20 px-1.5 py-0.5 font-sans text-xs font-medium">Enter</kbd>
      )}
    </Button>
  )
}

export function CheckoutPanel() {
  const { cartLines, cartTotal, cartCount, increment, decrement, remove, clearCart, shortage, state, undoLast, pending } =
    usePos()
  const { t } = useI18n()
  const last = state?.last

  return (
    <aside aria-label="Current order" className="flex flex-col rounded-xl border bg-card shadow-xs lg:sticky lg:top-6">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold">{t('currentOrder')}</h2>
          {cartCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground tabular-nums">
              {cartCount}
            </span>
          )}
        </div>
        {cartLines.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearCart} className="text-muted-foreground">
            <Trash2 aria-hidden /> {t('clear')}
          </Button>
        )}
      </div>

      {cartLines.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShoppingCart className="size-5" aria-hidden />
          </span>
          <div className="flex flex-col gap-1">
            <p className="font-medium">{t('cartEmpty')}</p>
            <p className="text-sm text-muted-foreground text-pretty">
              Tap a product or press its number key to add it.
            </p>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col divide-y">
          {cartLines.map(({ product, qty, subtotal }) => (
            <li key={product.id} className="flex items-center gap-3 px-5 py-3">
              <ProductImage src={product.image} alt={product.name} className="size-10 shrink-0 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{product.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{formatKZT(product.price)} each</span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" onClick={() => decrement(product.id)} aria-label={`Remove one ${product.name}`}>
                  <Minus aria-hidden />
                </Button>
                <span className="w-7 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => increment(product.id)}
                  disabled={qty >= product.stock}
                  aria-label={`Add one ${product.name}`}
                >
                  <Plus aria-hidden />
                </Button>
              </div>
              <span className="w-20 text-right text-sm font-semibold tabular-nums">{formatKZT(subtotal)}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => remove(product.id)}
                aria-label={`Remove ${product.name} from order`}
                className="text-muted-foreground"
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {shortage.length > 0 && (
        <div role="alert" className="mx-5 mb-1 mt-3 flex gap-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">Insufficient stock — sale not completed</p>
            <ul className="flex flex-col gap-0.5">
              {shortage.map((s) => (
                <li key={s.name}>
                  {s.name}: requested {s.asked}, available {s.available}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1 rounded-xl bg-foreground px-5 py-4 text-background">
          <span className="text-xs font-medium uppercase tracking-wider text-background/60">{t('total')}</span>
          <span className="text-4xl font-semibold tracking-tight tabular-nums">{formatKZT(cartTotal)}</span>
          <span className="text-xs text-background/60 tabular-nums">
            {cartCount} {t('items')}
          </span>
        </div>
        <CompleteButton />
        <div className="flex items-center justify-between gap-2">
          <p className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
            <Kbd>1</Kbd>–<Kbd>9</Kbd> add · <Kbd>+</Kbd>
            <Kbd>−</Kbd> adjust
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void undoLast()}
            disabled={!last || pending !== null}
            className="ml-auto text-muted-foreground"
          >
            {pending === 'undo' ? <LoaderCircle className="animate-spin" aria-hidden /> : <Undo2 aria-hidden />}
            {last ? `Undo #${last.n}` : 'Nothing to undo'}
          </Button>
        </div>
      </div>
    </aside>
  )
}

export function MobileCheckoutBar() {
  const { cartTotal, cartCount } = usePos()
  if (cartCount === 0) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t bg-card/95 p-3 backdrop-blur lg:hidden">
      <div className="flex flex-col pl-1 leading-tight">
        <span className="text-xs text-muted-foreground tabular-nums">{cartCount} items</span>
        <span className="text-lg font-semibold tabular-nums">{formatKZT(cartTotal)}</span>
      </div>
      <div className="flex-1">
        <CompleteButton className="h-12" />
      </div>
    </div>
  )
}
