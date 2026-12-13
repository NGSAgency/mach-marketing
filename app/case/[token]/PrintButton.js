'use client'

// Saves the case study as a one-page PDF through the browser's print dialog
// (the page's print styles set US Letter with no margins).
export default function PrintButton() {
  return (
    <button type="button" className="cs-print" onClick={() => window.print()}>
      Download PDF
    </button>
  )
}
