import React, { useRef, useEffect } from 'react'
import AppShell from './AppShell'
import BottomInput from './BottomInput'
import type { PhaseId } from '../types/project'

interface Props {
  phaseId: PhaseId
  phaseLabel: string
  projectName?: string
  children: React.ReactNode
  onSend: (text: string, files: File[]) => void
  inputDisabled?: boolean
}

export default function PhaseLayout({ phaseId, phaseLabel, projectName, children, onSend, inputDisabled }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [children])

  const crumbs = [
    ...(projectName ? [{ label: projectName }] : []),
    { label: phaseLabel },
  ]

  return (
    <AppShell crumbs={crumbs}>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-2xl mx-auto w-full">
          {children}
        </div>
      </div>
      <BottomInput onSend={onSend} disabled={inputDisabled} />
    </AppShell>
  )
}
