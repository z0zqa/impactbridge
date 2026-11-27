import { useState } from 'react'
import { PageHeader } from '@/components/ui'
import { ContentBase, type BlockKey } from '@/components/workspace/ContentBase'
import { useStore } from '@/store/AppStore'
import { createDraft } from '@/lib/application'
import { NEUTRAL_OPPORTUNITY } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'

/** Baza treści projektu poza kontekstem konkretnego wniosku. */
export default function ContentBasePage() {
  const { state } = useStore()
  const [block, setBlock] = useState<BlockKey>('title')
  const [draft] = useState(() => createDraft(NEUTRAL_OPPORTUNITY, state.profile ?? DEMO_PROFILE))
  return (
    <div>
      <PageHeader title="Baza treści projektu" description="Opisz projekt raz – bloki treści i budżet wykorzystasz we wszystkich formularzach: ofercie do gminy, formularzu online fundacji czy wniosku z funduszy UE." />
      <ContentBase draft={draft} opportunity={NEUTRAL_OPPORTUNITY} active={block} setActive={setBlock} />
    </div>
  )
}
