import { tr } from '@/lib/edition'
import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * Ostatnia linia obrony: nieprzewidziany błąd w ekranie nie zostawia pustej strony.
 * Pokazujemy zrozumiały komunikat i drogę dalej; dane użytkownika (w przeglądarce) pozostają nienaruszone.
 * `resetKey` (np. adres strony) czyści błąd po przejściu do innego ekranu.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null; key?: string }> {
  state: { error: Error | null; key?: string } = { error: null, key: this.props.resetKey }
  static getDerivedStateFromError(error: Error) { return { error } }
  static getDerivedStateFromProps(props: { resetKey?: string }, state: { error: Error | null; key?: string }) {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Błąd ekranu:', error, info.componentStack) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="ib-card mx-auto mt-6 max-w-lg rounded-[1.75rem] p-7 text-center">
        <h1 className="text-2xl font-normal text-navy">{tr('Coś poszło nie tak na tym ekranie', 'Something went wrong on this screen')}</h1>
        <p className="mt-2 text-sm text-navy-600">{tr('Twoje dane są bezpieczne – zapisują się w tej przeglądarce. Odśwież stronę albo wróć do pulpitu.', 'Your data is safe – it is saved in this browser. Refresh the page or go back to the dashboard.')}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button className="pressable inline-flex min-h-10 items-center rounded-full bg-navy px-5 font-display text-sm font-medium text-white" onClick={() => location.reload()}>{tr('Odśwież', 'Refresh')}</button>
          <a className="pressable inline-flex min-h-10 items-center rounded-full bg-navy-50 px-5 font-display text-sm font-medium text-navy" href="#/">{tr('Wróć do pulpitu', 'Back to dashboard')}</a>
        </div>
      </div>
    )
  }
}
