import React, { useEffect } from 'react'
import { useRouter } from 'next/router'
import { getCurrentUser } from '../lib/auth'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  useEffect(() => {
    if (!getCurrentUser()) router.replace('/login')
  }, [router])
  if (typeof window !== 'undefined' && !getCurrentUser()) return null
  return <>{children}</>
}
