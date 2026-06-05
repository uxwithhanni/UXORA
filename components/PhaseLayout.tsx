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
  scrollToTop?: boolean
}

export default function PhaseLayout({ phaseId, phaseLabel, projectName, children, onSend, inputDisabled, scrollToTop }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return

    if (isFirstRender.current) {
      // Initial load: scroll to bottom so the latest existing content is visible
      isFirstRender.current = false
      el.scrollTop = scrollToTop ? 0 : el.scrollHeight
      return
    }

    // New content added: scroll so the last user message sits at the top,
    // letting the user read the response below by scrolling down manually.
    const userMessages = el.querySelectorAll<HTMLElement>('[data-role="user"]')
    if (userMessages.length > 0) {
      const last = userMessages[userMessages.length - 1]
      const gap = last.getBoundingClientRect().top - el.getBoundingClientRect().top
      el.scrollTop += gap
    }
  }, [children, scrollToTop])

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
