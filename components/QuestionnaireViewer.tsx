import React from 'react'
import { useForm } from 'react-hook-form'
import type { Questionnaire } from '../types/project'
import { exportHtmlToPdf } from '../lib/exportPdf'

export default function QuestionnaireViewer({ questionnaire }: { questionnaire: Questionnaire }){
  const { register, handleSubmit } = useForm()
  return (
    <div>
      <div id="questionnaire-export">
        <form onSubmit={handleSubmit(()=>{})}>
          {questionnaire.blocks.map(b=> (
            <section key={b.id}>
              <h3>{b.title}</h3>
              {b.questions.map(q => (
                <div key={q.id}>
                  <label>{q.label}</label>
                  <input aria-label={q.label} {...register(q.id)} />
                </div>
              ))}
            </section>
          ))}
        </form>
      </div>
      <div className="mt-2">
        <button onClick={()=>exportHtmlToPdf('questionnaire-export')} className="px-3 py-1 bg-teal-600 text-white rounded">Export as PDF</button>
      </div>
    </div>
  )
}
