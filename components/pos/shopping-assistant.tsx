'use client'

import { useMemo, useState } from 'react'
import { Bot, Send, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatKZT } from '@/lib/pos'
import { usePos } from './pos-provider'
import { useI18n } from '@/lib/i18n'
import { ProductImage } from './product-image'

const PROMPTS = ['What can I buy for 1000 tenge?', 'Recommend a gift', 'What is popular?']

function budgetFrom(text: string) {
  const match = text.replace(/\s/g, '').match(/(\d{2,6})/)
  return match ? Number(match[1]) : null
}

export function ShoppingAssistant() {
  const { state, increment } = usePos()
  const { t } = useI18n()
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState('')
  const products = state?.products ?? []
  const picks = useMemo(() => {
    const available = products.filter((p) => p.stock > 0).sort((a, b) => a.price - b.price)
    const budget = budgetFrom(asked)
    return budget ? available.filter((p) => p.price <= budget).slice(0, 3) : available.slice(0, 3)
  }, [asked, products])
  const budget = budgetFrom(asked)
  const answer = !asked
    ? 'Tell me your budget or choose a quick question. I only suggest items currently in stock.'
    : picks.length === 0
      ? `There are no available items within ${formatKZT(budget ?? 0)} right now.`
      : budget
        ? `These real items fit within ${formatKZT(budget)}. Tap Add to place one in the cart.`
        : 'Here are available fair favourites. Tap Add to place one in the cart.'

  function submit(value = question) {
    const clean = value.trim()
    if (!clean) return
    setAsked(clean)
    setQuestion('')
  }

  return (
    <section className="rounded-xl border bg-card p-5 shadow-xs" aria-labelledby="assistant-heading">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Bot className="size-5" /></span>
        <div>
          <h2 id="assistant-heading" className="font-semibold">{t('shoppingAssistant')}</h2>
          <p className="text-sm text-muted-foreground">Friendly ideas from today’s live catalogue</p>
        </div>
      </div>
      <div className="mt-4 rounded-lg bg-muted/60 p-3 text-sm leading-6">{answer}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {PROMPTS.map((prompt) => <Button key={prompt} variant="outline" size="sm" onClick={() => submit(prompt)}><Sparkles />{prompt}</Button>)}
      </div>
      {picks.length > 0 && asked && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {picks.map((p) => <li key={p.id} className="rounded-lg border p-3">
            <ProductImage src={p.image} alt={p.name} className="mb-3 h-24 w-full rounded-md" />
            <p className="font-medium">{p.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{formatKZT(p.price)} · {p.stock} left</p>
            <Button className="mt-3 w-full" size="sm" onClick={() => increment(p.id)}>{t('addToCart')}</Button>
          </li>)}
        </ul>
      )}
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about a budget or a gift…" className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <Button type="submit" size="icon" aria-label="Ask assistant"><Send /></Button>
      </form>
    </section>
  )
}
