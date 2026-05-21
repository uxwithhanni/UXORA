import React, { useEffect, useState } from 'react'

type Props = {
  initialValue?: string
  onChange?: (value: string) => void
}

export default function QuestionnaireEditor({ initialValue = '', onChange }: Props){
  const [value,setValue] = useState(initialValue)
  useEffect(()=>{ setValue(initialValue) }, [initialValue])
  useEffect(()=>{ if(onChange) onChange(value) }, [value, onChange])
  return (
    <div>
      <textarea placeholder="Write your questionnaire in markdown-like format (or JSON for MVP)" value={value} onChange={e=>setValue(e.target.value)} className="w-full h-64 border" />
    </div>
  )
}
