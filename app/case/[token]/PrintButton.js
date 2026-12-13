'use client'
import { useEffect } from 'react'

// Saves the case study as a one-page PDF through the browser's print dialog
// (the page's print styles set US Letter with no margins). Opened with
// ?pdf=1 (Command Center's Download PDF), the dialog opens by itself.
export default function PrintButton() {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('pdf') !== '1') return
    const t = setTimeout(() => window.print(), 600)
    return () => clearTimeout(t)
  }, [])
  return (
    <button type="button" className="cs-print" onClick={() => window.print()}>
      Download PDF
    </button>
  )
}
