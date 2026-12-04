import { Award, Bookmark, Mail, Package, type LucideIcon } from 'lucide-react'
import type { Sale } from './api'

const kzt = new Intl.NumberFormat('en-US')

export function formatKZT(value: number) {
  return `${kzt.format(value)} ₸`
}

export type StockLevel = 'ok' | 'low' | 'out'

export function stockLevel(stock: number): StockLevel {
  if (stock <= 0) return 'out'
  if (stock <= 2) return 'low'
  return 'ok'
}

export const STOCK_LABEL: Record<StockLevel, string> = {
  ok: 'In stock',
  low: 'Low stock',
  out: 'Out of stock',
}

const ICON_RULES: [RegExp, LucideIcon][] = [
  [/открыт|postcard|card/i, Mail],
  [/знач|badge|pin/i, Award],
  [/заклад|bookmark/i, Bookmark],
]

export function productIcon(name: string): LucideIcon {
  return ICON_RULES.find(([re]) => re.test(name))?.[1] ?? Package
}

export const FAILURE_MESSAGES: Record<string, string> = {
  empty: 'The cart is empty. Add at least one product.',
  invalid: 'The order is invalid. Quantities must be whole numbers.',
  nothing: 'There is no receipt that can be cancelled.',
}

export function shiftStats(sales: Sale[]) {
  const completed = sales.filter((s) => !s.cancelled)
  return {
    completed: completed.length,
    cancelled: sales.length - completed.length,
    itemsSold: completed.reduce((sum, s) => sum + s.lines.reduce((a, l) => a + l.qty, 0), 0),
    average: completed.length
      ? Math.round(completed.reduce((a, s) => a + s.total, 0) / completed.length)
      : 0,
  }
}

export function itemCount(sale: Sale) {
  return sale.lines.reduce((a, l) => a + l.qty, 0)
}
