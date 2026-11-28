import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { net, setActiveAccount, type DemoCase } from '@/lib/network/api'
import type { Account, AccountKind } from '@/lib/network/types'

/**
 * Stan modułu Network po stronie przeglądarki: konta tego urządzenia (prawdziwe i scenariusza demo),
 * aktywne konto (zapamiętane lokalnie – tylko wygoda) i licznik nieprzeczytanych wiadomości.
 * Wszystkie dane (profile, ogłoszenia, zaproszenia, wiadomości) są na serwerze.
 */
interface NetworkCtx {
  loading: boolean
  error: string | null
  accounts: Account[]
  demoAccounts: Account[]
  active: Account | null
  unread: number
  inDemo: boolean
  reload: () => Promise<void>
  switchTo: (id: string | null) => void
  createAccount: (kind: AccountKind, profile: unknown) => Promise<Account>
  startDemo: (role: AccountKind, reset?: boolean, demoCase?: DemoCase) => Promise<Account>
  replaceActive: (a: Account) => void
  refreshUnread: () => void
}

const Ctx = createContext<NetworkCtx | null>(null)
const KEY = 'ib_net_active'
const readKey = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const writeKey = (v: string | null) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY) } catch { /* tryb prywatny */ } }

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [demoAccounts, setDemo] = useState<Account[]>([])
  const [activeId, setActiveId] = useState<string | null>(readKey())
  const [unread, setUnread] = useState(0)

  const all = useMemo(() => [...accounts, ...demoAccounts], [accounts, demoAccounts])
  const active = all.find((a) => a.id === activeId) ?? null
  setActiveAccount(active?.id ?? '')

  const reload = useCallback(async () => {
    try {
      const me = await net.me()
      setAccounts(me.accounts); setDemo(me.demoAccounts); setError(null)
      const ids = [...me.accounts, ...me.demoAccounts].map((a) => a.id)
      setActiveId((cur) => (cur && ids.includes(cur) ? cur : null))
    } catch (e) { setError((e as Error).message) } finally { setLoading(false) }
  }, [])
  useEffect(() => { void reload() }, [reload])

  const switchTo = useCallback((id: string | null) => { setActiveId(id); writeKey(id); setActiveAccount(id ?? ''); setUnread(0) }, [])
  const refreshUnread = useCallback(() => {
    if (!active) return
    net.conversations().then((r) => setUnread(r.conversations.reduce((a, c) => a + c.unread, 0))).catch(() => { /* licznik pomocniczy */ })
  }, [active])
  useEffect(() => { refreshUnread() }, [refreshUnread])

  const value: NetworkCtx = {
    loading, error, accounts, demoAccounts, active, unread, inDemo: !!active?.isDemo,
    reload, switchTo, refreshUnread,
    createAccount: async (kind, profile) => { const { account } = await net.createAccount(kind, profile); setAccounts((xs) => [...xs, account]); switchTo(account.id); return account },
    startDemo: async (role, reset = false, demoCase = 'rower') => {
      const r = await net.demo(reset, demoCase)
      setDemo(r.accounts?.length ? r.accounts : [r.ngo, r.business])
      const a = role === 'ngo' ? r.ngo : r.business
      switchTo(a.id)
      return a
    },
    replaceActive: (a) => { setAccounts((xs) => xs.map((x) => (x.id === a.id ? a : x))); setDemo((xs) => xs.map((x) => (x.id === a.id ? a : x))) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useNetwork() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useNetwork poza NetworkProvider')
  return c
}
