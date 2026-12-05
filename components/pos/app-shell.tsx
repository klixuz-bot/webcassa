'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ChartColumn,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Settings,
  ShoppingCart,
  Store,
  Presentation,
  Moon,
  Sun,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { formatKZT } from '@/lib/pos'
import { usePos } from './pos-provider'
import { ReceiptDialog } from './receipt-dialog'
import { localeNames, useI18n } from '@/lib/i18n'

const NAV = [
  { href: '/', label: 'dashboard', icon: LayoutDashboard },
  { href: '/sale', label: 'sale', icon: ShoppingCart },
  { href: '/history', label: 'history', icon: ReceiptText },
  { href: '/stats', label: 'stats', icon: ChartColumn },
  { href: '/public', label: 'public', icon: Presentation },
  { href: '/settings', label: 'settings', icon: Settings },
] as const

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Store className="size-5" aria-hidden />
      </span>
      <div className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-sidebar-accent-foreground">Kassa</span>
        <span className="text-xs text-sidebar-foreground/70">Souvenir desk</span>
      </div>
    </div>
  )
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { t } = useI18n()
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
              active
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
            )}
          >
            <Icon className={cn('size-4', active && 'text-sidebar-primary')} aria-hidden />
            {t(label)}
          </Link>
        )
      })}
    </nav>
  )
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-8 bg-sidebar px-3 py-5">
      <Brand />
      <NavLinks onNavigate={onNavigate} />
      <div className="mt-auto flex items-center gap-3 rounded-lg border border-sidebar-border px-3 py-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
          CA
        </span>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-medium text-sidebar-accent-foreground">Cashier</span>
          <span className="text-xs text-sidebar-foreground/70">Desk 1</span>
        </div>
      </div>
    </div>
  )
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(id)
  }, [])
  if (!now) return <span className="h-5 w-32" aria-hidden />
  return (
    <time dateTime={now.toISOString()} className="text-sm tabular-nums text-muted-foreground">
      {now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
      {' · '}
      {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
    </time>
  )
}

function Header({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname()
  const { state, error } = usePos()
  const { locale, setLocale, t } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const title = t(NAV.find((n) => isActive(pathname, n.href))?.label ?? 'dashboard')
  const online = !error && !!state

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur md:px-8">
      <Button variant="ghost" size="icon-lg" className="md:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu />
      </Button>
      <div className="flex min-w-0 flex-col">
        <h1 className="truncate text-base font-semibold md:text-lg">{title}</h1>
        <div className="hidden sm:block">
          <Clock />
        </div>
      </div>
      <div className="ml-auto flex items-center gap-3 md:gap-5">
        <label className="sr-only" htmlFor="language-selector">{t('language')}</label>
        <select id="language-selector" value={locale} onChange={(e) => setLocale(e.target.value as typeof locale)} className="h-9 rounded-lg border bg-card px-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={t('language')}>
          {Object.entries(localeNames).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        <Button variant="ghost" size="icon" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} aria-label={`${t('theme')}: ${resolvedTheme === 'dark' ? t('light') : t('dark')}`} title={t('theme')}>
          {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
        </Button>
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium',
            online ? 'bg-accent text-accent-foreground' : 'bg-destructive/10 text-destructive',
          )}
        >
          <span className={cn('size-2 rounded-full', online ? 'bg-success' : 'bg-destructive')} aria-hidden />
          {online ? t('shiftActive') : error ? t('offline') : t('connecting')}
        </span>
        <div className="hidden flex-col items-end leading-tight sm:flex">
          <span className="text-xs text-muted-foreground">{t('shiftRevenue')}</span>
          <span className="text-sm font-semibold tabular-nums">{formatKZT(state?.revenue ?? 0)}</span>
        </div>
      </div>
    </header>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { openReceipt, setOpenReceipt } = usePos()

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden w-60 shrink-0 md:block">
        <SidebarBody />
      </aside>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-64 border-0 bg-sidebar p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Move between cashier screens</SheetDescription>
          <SidebarBody onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setMenuOpen(true)} />
        <main id="main" className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <ReceiptDialog sale={openReceipt} onClose={() => setOpenReceipt(null)} />
    </div>
  )
}
