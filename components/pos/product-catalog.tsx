'use client'

import { Camera, Minus, Plus, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import type { Product } from '@/lib/api'
import { formatKZT, productIcon } from '@/lib/pos'
import { cn } from '@/lib/utils'
import { usePos } from './pos-provider'
import { Kbd, StockBadge } from './shared'
import { useI18n } from '@/lib/i18n'
import { ProductImage } from './product-image'

function ProductCard({ product, hotkey }: { product: Product; hotkey?: number }) {
  const { cart, increment, decrement, activeProductId, setActiveProductId, shortage, updateProductImage } = usePos()
  const inputRef = useRef<HTMLInputElement>(null)
  const qty = cart[product.id] ?? 0
  const out = product.stock <= 0
  const atLimit = qty >= product.stock
  const short = shortage.find((s) => s.name === product.name)
  const Icon = productIcon(product.name)

  return (
    <article
      onFocusCapture={() => setActiveProductId(product.id)}
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow',
        qty > 0 && 'border-primary ring-1 ring-primary',
        activeProductId === product.id && qty > 0 && 'shadow-md',
        short && 'border-destructive ring-1 ring-destructive',
        out && 'bg-muted/60',
      )}
    >
      <div
        role="button"
        tabIndex={out || atLimit ? -1 : 0}
        onClick={() => { if (!out && !atLimit) increment(product.id) }}
        onKeyDown={(e) => { if (!out && !atLimit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); increment(product.id) } }}
        aria-label={`Add one ${product.name}, ${formatKZT(product.price)}`}
        className="flex flex-1 flex-col gap-4 p-4 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
      >
        <div className="flex items-start justify-between">
          <div className="relative">
            <button type="button" onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }} className="group relative block size-16 overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={product.image ? `Replace photo for ${product.name}` : `Add product photo for ${product.name}`} title="Add product photo">
              <ProductImage src={product.image} alt={product.name} className="size-16 rounded-lg transition group-hover:brightness-75" />
              <span className="absolute inset-0 flex items-center justify-center bg-foreground/0 text-transparent transition group-hover:bg-foreground/35 group-hover:text-background"><Camera className="size-5" /></span>
            </button>
            <input ref={inputRef} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; if (file.size > 5 * 1024 * 1024) { window.alert('Image must be 5 MB or smaller.'); return } await updateProductImage(product.id, file) }} />
            {product.image && <Button type="button" variant="destructive" size="icon-sm" className="absolute -right-2 -top-2 size-6 rounded-full" aria-label={`Remove photo for ${product.name}`} onClick={(e) => { e.stopPropagation(); if (window.confirm(`Remove the photo for ${product.name}?`)) void updateProductImage(product.id) }}><Trash2 className="size-3" /></Button>}
          </div>
          {hotkey !== undefined && hotkey <= 9 && <Kbd>{hotkey}</Kbd>}
        </div>
        <div className="flex flex-col gap-1">
          <h3 className={cn('text-base font-semibold', out && 'text-muted-foreground')}>{product.name}</h3>
          <span className="text-xl font-semibold tracking-tight tabular-nums">{formatKZT(product.price)}</span>
        </div>
        <StockBadge stock={product.stock} />
      </div>

      <div className="flex items-center gap-2 border-t bg-muted/40 p-2">
        <button
          type="button"
          onClick={() => decrement(product.id)}
          disabled={qty === 0}
          aria-label={`Remove one ${product.name}`}
          className="flex size-11 items-center justify-center rounded-lg border bg-card text-foreground outline-none transition hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <Minus className="size-4" aria-hidden />
        </button>
        <output
          aria-live="polite"
          aria-label={`${product.name} quantity`}
          className={cn('flex-1 text-center text-lg font-semibold tabular-nums', qty === 0 && 'text-muted-foreground')}
        >
          {qty}
        </output>
        <button
          type="button"
          onClick={() => increment(product.id)}
          disabled={out || atLimit}
          aria-label={`Add one ${product.name}`}
          className="flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground outline-none transition hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
      {short && (
        <p role="alert" className="border-t border-destructive/20 bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive">
          Requested {short.asked}, only {short.available} available
        </p>
      )}
    </article>
  )
}

export function ProductCatalog({ products }: { products: Product[] }) {
  return (
    <div data-pos-catalog className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} hotkey={i + 1} />
      ))}
    </div>
  )
}
