import type { AssistantProvider } from './types'
import { demoProvider } from './demoProvider'
import { createHttpProvider } from './httpProvider'

/**
 * Wybór dostawcy asystenta. Bez skonfigurowanego backendu (VITE_ASSISTANT_ENDPOINT)
 * aplikacja działa w jawnym trybie demonstracyjnym – nie udajemy, że model AI jest podłączony.
 * Zmienna zawiera tylko adres WŁASNEGO backendu, nigdy klucz API.
 */
const endpoint = import.meta.env.VITE_ASSISTANT_ENDPOINT as string | undefined

export const assistant: AssistantProvider = endpoint ? createHttpProvider(endpoint) : demoProvider

export * from './types'
