export async function exportHtmlToPdf(htmlId: string, filename = 'export.pdf'){
  // Minimal browser-based helper that opens print dialog — used in dev
  const el = document.getElementById(htmlId)
  if(!el) throw new Error('element not found')
  const w = window.open('', '_blank')
  if(!w) throw new Error('popup blocked')
  w.document.write(`<html><head><title>${filename}</title></head><body>${el.innerHTML}</body></html>`)
  w.document.close()
  w.focus()
  // Let user print/save manually
}
