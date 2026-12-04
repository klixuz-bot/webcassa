export type Product = {
  id: number
  name: string
  price: number
  stock: number
}

export type SaleLine = {
  name: string
  qty: number
  sum: number
}

export type Sale = {
  n: number
  time: string
  total: number
  cancelled: boolean
  lines: SaleLine[]
}

export type ShopState = {
  products: Product[]
  revenue: number
  last: Sale | null
  sales: Sale[]
}

export type ShortItem = {
  name: string
  asked: number
  available: number
  message: string
}

export type ActionResult =
  | { ok: true; state: ShopState }
  | {
      ok: false
      reason: 'empty' | 'invalid' | 'short' | 'nothing' | string
      message?: string
      short?: ShortItem[]
      state?: ShopState
    }

export type ActionPath = 'confirm' | 'undo' | 'reset'

export const STATE_KEY = '/api/state'

export class ApiError extends Error {}

export async function fetchState(): Promise<ShopState> {
  const res = await fetch(STATE_KEY, { cache: 'no-store', credentials: 'same-origin' })
  if (!res.ok) {
    throw new ApiError(`Cashier server responded with ${res.status}`)
  }
  return res.json()
}

function readCookie(name: string) {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.split('=')[1]) : null
}

// Django issues the csrftoken cookie from its index view (@ensure_csrf_cookie);
// /csrf-init is proxied to that view so the cookie lands on this origin.
async function getCsrfToken() {
  let token = readCookie('csrftoken')
  if (!token) {
    await fetch('/csrf-init', { credentials: 'same-origin', cache: 'no-store' })
    token = readCookie('csrftoken')
  }
  if (!token) {
    throw new ApiError('Could not obtain a CSRF token. Reload the page and try again.')
  }
  return token
}

export async function postAction(path: ActionPath, body?: unknown): Promise<ActionResult> {
  const token = await getCsrfToken()
  const res = await fetch(`/api/${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
    body: JSON.stringify(body ?? {}),
  })
  const isJson = res.headers.get('content-type')?.includes('application/json')
  if (!isJson) {
    throw new ApiError(
      res.status === 403
        ? 'Request blocked by CSRF protection. Reload the page and try again.'
        : `Cashier server error (${res.status}).`,
    )
  }
  return res.json()
}
