'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { CheckoutPanel, MobileCheckoutBar } from '../checkout-panel'
import { KeyboardShortcuts } from '../keyboard-shortcuts'
import { ProductCatalog } from '../product-catalog'
import { ShoppingAssistant } from '../shopping-assistant'
import { Page, StateGate } from '../shared'
import { useI18n } from '@/lib/i18n'

export function SaleView() {
  const { t } = useI18n()
  return (
    <Page className="pb-28 lg:pb-8">
      <StateGate
        skeleton={
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-96 rounded-xl" />
          </div>
        }
      >
        {(state) => (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
            <section aria-labelledby="catalog-heading" className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between">
                <h2 id="catalog-heading" className="text-base font-semibold">
                  {t('products')}
                </h2>
                <span className="text-sm text-muted-foreground">{state.products.length} {t('available')}</span>
              </div>
              <ProductCatalog products={state.products} />
              <ShoppingAssistant />
            </section>
            <CheckoutPanel />
            <KeyboardShortcuts />
            <MobileCheckoutBar />
          </div>
        )}
      </StateGate>
    </Page>
  )
}
