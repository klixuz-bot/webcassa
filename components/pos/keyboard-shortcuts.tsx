'use client'

import { useEffect, useEffectEvent } from 'react'
import { usePos } from './pos-provider'

function dialogOpen() {
  return !!document.querySelector('[role="dialog"], [role="alertdialog"]')
}

export function KeyboardShortcuts() {
  const { state, completeSale, increment, decrement, activeProductId } = usePos()

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
    const target = e.target as HTMLElement
    if (target.closest('input, textarea, select, [contenteditable="true"]') || dialogOpen()) return
    const products = state?.products ?? []

    if (e.key === 'Enter') {
      // Allow Enter on navigation and other controls; inside the catalog or on the page body it completes the sale.
      const onControl = target.closest('a, button')
      if (onControl && !target.closest('[data-pos-catalog], [aria-label="Current order"]')) return
      e.preventDefault()
      void completeSale()
      return
    }
    if (/^[1-9]$/.test(e.key)) {
      const product = products[Number(e.key) - 1]
      if (product) {
        e.preventDefault()
        increment(product.id)
      }
      return
    }
    const id = activeProductId ?? products[0]?.id
    if (id === undefined) return
    if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      increment(id)
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault()
      decrement(id)
    }
  })

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return null
}
