import React, { useEffect, useState } from 'react'
import type { Project } from '../types/project'
import { listProjects } from '../lib/storage'

export default function ProjectSidebar(){
  const [recent, setRecent] = useState<Project[]>([])
  useEffect(()=>{
    let mounted = true
    listProjects().then(ps=>{ if(mounted) setRecent(ps.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,3)) })
    return ()=>{ mounted = false }
  }, [])

  return (
    <aside className="w-64 border-r p-4 min-h-screen">
      <h2 className="font-semibold">Projects</h2>
      <button className="mt-4 px-3 py-2 bg-blue-600 text-white rounded">Create new project</button>
      <div className="mt-6">
        <h3 className="text-sm font-medium">Recent</h3>
        <ul className="mt-2">
          {recent.map(p=> (
            <li key={p.id} className="py-1">
              <div className="font-medium">{p.name}</div>
              <div className="text-xs text-gray-500">{new Date(p.createdAt).toLocaleString()}</div>
            </li>
          ))}
          {recent.length === 0 && <li className="text-sm text-gray-500">No recent projects</li>}
        </ul>
      </div>
    </aside>
  )
}
