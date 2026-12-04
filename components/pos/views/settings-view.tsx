'use client'

import { RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { usePos } from '../pos-provider'
import { ResetShiftButton } from '../shift-actions'
import { Kbd, Page, Panel, PanelHeader } from '../shared'

const SHORTCUTS: [React.ReactNode, string][] = [
  [<Kbd key="n">1</Kbd>, 'Add one of product 1 (2, 3… for the others)'],
  [<Kbd key="p">+</Kbd>, 'Increase the selected product'],
  [<Kbd key="m">−</Kbd>, 'Decrease the selected product'],
  [<Kbd key="e">Enter</Kbd>, 'Complete the sale'],
  [<Kbd key="x">Esc</Kbd>, 'Close a receipt or dialog'],
]

export function SettingsView({ backendUrl }: { backendUrl: string }) {
  const { state, error, retry, isLoading } = usePos()
  const online = !!state && !error

  return (
    <Page className="max-w-3xl">
      <Panel>
        <PanelHeader title="Cashier server" description="The Django backend that stores products, receipts and stock" />
        <dl className="grid gap-4 p-5 text-sm sm:grid-cols-[160px_1fr]">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="flex items-center gap-2 font-medium">
            <span className={cn('size-2 rounded-full', online ? 'bg-success' : 'bg-destructive')} aria-hidden />
            {online ? 'Connected' : isLoading ? 'Connecting…' : 'Unreachable'}
            <Button variant="ghost" size="sm" className="ml-2" onClick={retry}>
              <RotateCw aria-hidden /> Refresh
            </Button>
          </dd>
          <dt className="text-muted-foreground">Backend URL</dt>
          <dd className="font-mono text-xs break-all">{backendUrl}</dd>
          <dt className="text-muted-foreground">Browser endpoint</dt>
          <dd className="font-mono text-xs">/api/* (proxied, same-origin CSRF)</dd>
          <dt className="text-muted-foreground">Products</dt>
          <dd className="tabular-nums">{state?.products.length ?? '—'}</dd>
        </dl>
        <p className="border-t px-5 py-3 text-xs text-muted-foreground">
          Next.js forwards <code className="font-mono">/api/*</code> requests to the Django backend running on this laptop. The browser uses the same-origin API address.
        </p>
      </Panel>

      <Panel>
        <PanelHeader title="Keyboard shortcuts" description="Available on the New Sale screen" />
        <ul className="flex flex-col divide-y">
          {SHORTCUTS.map(([key, label]) => (
            <li key={label} className="flex items-center justify-between px-5 py-3 text-sm">
              <span>{label}</span>
              {key}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="border-destructive/30">
        <PanelHeader title="End of shift" description="Clears all receipts and restores the starting stock" />
        <div className="p-5">
          <ResetShiftButton />
        </div>
      </Panel>
    </Page>
  )
}
