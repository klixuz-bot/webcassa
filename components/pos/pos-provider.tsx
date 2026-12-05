'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import { toast } from 'sonner'
import {
  fetchState,
  postAction,
  postProductImage,
  STATE_KEY,
  type ActionPath,
  type ActionResult,
  type Product,
  type Sale,
  type ShopState,
  type ShortItem,
} from '@/lib/api'
import { FAILURE_MESSAGES, formatKZT } from '@/lib/pos'

type Pending = ActionPath | null

export type CartLine = { product: Product; qty: number; subtotal: number }

type PosContextValue = {
  state: ShopState | undefined
  error: Error | undefined
  isLoading: boolean
  retry: () => void
  cart: Record<number, number>
  cartLines: CartLine[]
  cartTotal: number
  cartCount: number
  setQty: (id: number, qty: number) => void
  increment: (id: number) => void
  decrement: (id: number) => void
  remove: (id: number) => void
  clearCart: () => void
  activeProductId: number | null
  setActiveProductId: (id: number | null) => void
  shortage: ShortItem[]
  pending: Pending
  completeSale: () => Promise<void>
  undoLast: () => Promise<void>
  cancelSale: (sale: Sale) => Promise<boolean>
  resetShift: () => Promise<boolean>
  openReceipt: Sale | null
  setOpenReceipt: (sale: Sale | null) => void
  updateProductImage: (id: number, image?: File) => Promise<boolean>
}

const PosContext = createContext<PosContextValue | null>(null)

export function usePos() {
  const ctx = useContext(PosContext)
  if (!ctx) throw new Error('usePos must be used inside <PosProvider>')
  return ctx
}

export function PosProvider({ children }: { children: React.ReactNode }) {
  const { data, error, isLoading, mutate } = useSWR<ShopState>(STATE_KEY, fetchState, {
    revalidateOnFocus: true,
  })
  const [cart, setCart] = useState<Record<number, number>>({})
  const [activeProductId, setActiveProductId] = useState<number | null>(null)
  const [shortage, setShortage] = useState<ShortItem[]>([])
  const [pending, setPending] = useState<Pending>(null)
  const [openReceipt, setOpenReceipt] = useState<Sale | null>(null)
  const inFlight = useRef(false)

  const productMap = useMemo(
    () => new Map((data?.products ?? []).map((p) => [p.id, p])),
    [data?.products],
  )

  const setQty = useCallback(
    (id: number, qty: number) => {
      const product = productMap.get(id)
      if (!product) return
      if (qty > product.stock) {
        toast.warning(`Only ${product.stock} × ${product.name} available`, { id: `stock-${id}` })
      }
      const next = Math.max(0, Math.min(qty, product.stock))
      setCart((current) => {
        const updated = { ...current }
        if (next === 0) delete updated[id]
        else updated[id] = next
        return updated
      })
      setShortage([])
      setActiveProductId(id)
    },
    [productMap],
  )

  const increment = useCallback((id: number) => setQty(id, (cart[id] ?? 0) + 1), [cart, setQty])
  const decrement = useCallback((id: number) => setQty(id, (cart[id] ?? 0) - 1), [cart, setQty])
  const remove = useCallback((id: number) => setQty(id, 0), [setQty])
  const clearCart = useCallback(() => {
    setCart({})
    setShortage([])
  }, [])

  const cartLines = useMemo(
    () =>
      Object.entries(cart).flatMap(([id, qty]) => {
        const product = productMap.get(Number(id))
        return product ? [{ product, qty, subtotal: product.price * qty }] : []
      }),
    [cart, productMap],
  )
  const cartTotal = cartLines.reduce((sum, l) => sum + l.subtotal, 0)
  const cartCount = cartLines.reduce((sum, l) => sum + l.qty, 0)

  const run = useCallback(
    async (path: ActionPath, body?: unknown): Promise<ActionResult | null> => {
      if (inFlight.current) return null
      inFlight.current = true
      setPending(path)
      try {
        const result = await postAction(path, body)
        if (result.state) await mutate(result.state, { revalidate: false })
        return result
      } catch (err) {
        toast.error('Request failed', {
          description: err instanceof Error ? err.message : 'Check the connection to the cashier server.',
        })
        return null
      } finally {
        inFlight.current = false
        setPending(null)
      }
    },
    [mutate],
  )

  const completeSale = useCallback(async () => {
    if (cartLines.length === 0) {
      toast.error(FAILURE_MESSAGES.empty)
      return
    }
    const items = Object.fromEntries(cartLines.map((l) => [String(l.product.id), l.qty]))
    const result = await run('confirm', { items })
    if (!result) return
    if (result.ok) {
      const sale = result.state.sales.at(-1) ?? null
      setCart({})
      setShortage([])
      setOpenReceipt(sale)
      if (sale) {
        toast.success(`Sale #${sale.n} completed`, { description: `${formatKZT(sale.total)} received` })
      }
      return
    }
    if (result.reason === 'short' && result.short?.length) {
      setShortage(result.short)
      toast.error('Insufficient stock — nothing was charged', {
        description: result.short
          .map((s) => `${s.name}: requested ${s.asked}, available ${s.available}`)
          .join(' · '),
      })
      return
    }
    toast.error(FAILURE_MESSAGES[result.reason] ?? result.message ?? 'The sale could not be completed.')
  }, [cartLines, run])

  const undoLast = useCallback(async () => {
    const last = data?.last
    const result = await run('undo')
    if (!result) return
    if (result.ok && last) {
      toast.success(`Receipt #${last.n} cancelled`, {
        description: `${formatKZT(last.total)} removed from revenue · stock restored`,
      })
    } else if (!result.ok) {
      toast.error(FAILURE_MESSAGES[result.reason] ?? result.message ?? 'Nothing to undo.')
    }
  }, [data?.last, run])

  const cancelSale = useCallback(async (sale: Sale) => {
    const result = await run('cancel', { n: sale.n })
    if (result?.ok) {
      toast.success(`Receipt #${sale.n} cancelled`, {
        description: `${formatKZT(sale.total)} removed from revenue · stock restored`,
      })
      return true
    }
    if (result && !result.ok) toast.error(result.message ?? 'This receipt cannot be cancelled.')
    return false
  }, [run])

  const resetShift = useCallback(async () => {
    const result = await run('reset')
    if (result?.ok) {
      setCart({})
      setShortage([])
      toast.success('Shift reset', { description: 'Receipts cleared and starting stock restored.' })
      return true
    }
    return false
  }, [run])

  const updateProductImage = useCallback(async (id: number, image?: File) => {
    try {
      const result = await postProductImage(id, image)
      if (result.state) await mutate(result.state, { revalidate: false })
      if (!result.ok) throw new Error(result.message ?? 'Image update failed.')
      toast.success(image ? 'Product photo saved' : 'Product photo removed')
      return true
    } catch (err) {
      toast.error('Could not update product photo', { description: err instanceof Error ? err.message : undefined })
      return false
    }
  }, [mutate])

  const value: PosContextValue = {
    state: data,
    error,
    isLoading,
    retry: () => void mutate(),
    cart,
    cartLines,
    cartTotal,
    cartCount,
    setQty,
    increment,
    decrement,
    remove,
    clearCart,
    activeProductId,
    setActiveProductId,
    shortage,
    pending,
    completeSale,
    undoLast,
    cancelSale,
    resetShift,
    openReceipt,
    setOpenReceipt,
    updateProductImage,
  }

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>
}
