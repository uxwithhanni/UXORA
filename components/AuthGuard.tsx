import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { getCurrentUser } from '../lib/auth'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (!getCurrentUser()) router.replace('/login')
  }, [router])

  // Render nothing until mounted — ensures server and client initial render match
  if (!mounted) return null
  if (!getCurrentUser()) return null
  return <>{children}</>
}
