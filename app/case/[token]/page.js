import { cookies } from 'next/headers'
import PrintButton from './PrintButton.js'

// An anonymous case study of a client's results, MACH-branded, shared as a
// private link (not linked from the site, not indexed). Command Center serves
// the version someone at MACH approved (api/_lib/case-studies.js); a MACH
// staff browser can add ?draft=1 to preview the next month's numbers before
// they're approved. Refreshed monthly. Nothing here names the client.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CC_URL = process.env.COMMAND_CENTER_URL || 'https://app.machdigitalsolutions.com'
const LOGO = '/mach-logo-main.png'
const CONTACT = 'https://machdigitalsolutions.com/contact'
const EMAIL = 'sales@machdigitalsolutions.com'

async function getCase(token, draft) {
  if (!/^[a-f0-9]{32}$/.test(String(token || ''))) return null
  let staff = ''
  try { staff = (await cookies()).get('mach_staff')?.value || '' } catch {}
  const q = new URLSearchParams({ case: token })
  if (draft && staff) { q.set('draft', '1'); q.set('staff', staff) }
  try {
    const res = await fetch(`${CC_URL}/api/reports/get?${q}`, q.has('draft') ? { cache: 'no-store' } : { next: { revalidate: 300 } })
    if (!res.ok) return null
    return await res.json()
  } catch { return null }
}

export async function generateMetadata({ params }) {
  const { token } = await params
  const c = await getCase(token, false)
  return {
    title: { absolute: c ? `Case study: ${c.label} | MACH Digital Solutions` : 'Case study | MACH Digital Solutions' },
    robots: { index: false, follow: false },
  }
}

const n = (v) => (v == null ? '—' : Number(v).toLocaleString('en-US'))
const pct = (before, after) => {
  if (!before) return after ? 'New' : '—'
  const p = Math.round(((after - before) / before) * 100)
  return p === 0 ? 'No change' : `${p > 0 ? 'Up' : 'Down'} ${Math.abs(p)}%`
}
const places = (before, after) => {
  if (before == null && after != null) return 'New'
  if (after == null) return before == null ? '—' : 'Not shown'
  const d = Math.round(before - after)
  return d === 0 ? 'About the same' : `${Math.abs(d)} ${Math.abs(d) === 1 ? 'place' : 'places'} ${d > 0 ? 'higher' : 'lower'}`
}
const dateLong = (iso) => { try { return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }) } catch { return '' } }

function Headline({ text, highlight }) {
  const i = highlight ? text.indexOf(highlight) : -1
  if (i < 0) return text
  return <>{text.slice(0, i)}<span className="cs-grad">{highlight}</span>{text.slice(i + highlight.length)}</>
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@500;600&display=swap');
.cs{--ink:#050508;--body:#2e2e36;--dim:#4a4a55;--muted:#6b6b78;--line:#e4e6ee;--tile:#f5f6fa;--blue:#3b7ce8;--blue2:#0851cf;--blue3:#0537a0;
  font-family:Geist,system-ui,-apple-system,'Segoe UI',sans-serif;background:#eceef3;color:var(--ink);min-height:100vh;padding:32px 16px;-webkit-font-smoothing:antialiased;color-scheme:light}
.cs *{box-sizing:border-box}
.cs-bar{max-width:816px;margin:0 auto 12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:13px;color:var(--dim)}
.cs-print{background:var(--ink);color:#fff;border:0;border-radius:10px;padding:10px 16px;font:600 14px Geist,system-ui,sans-serif;cursor:pointer;min-height:44px}
.cs-print:focus-visible,.cs a:focus-visible{outline:3px solid #8fb4f5;outline-offset:2px}
.cs-preview{max-width:816px;margin:0 auto 12px;background:#fff7e6;border:1px solid #f3d38a;color:#6b4a00;border-radius:10px;padding:10px 14px;font-size:13px}
.cs-sheet{max-width:816px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.05),0 10px 30px rgba(5,5,8,.08);display:flex;flex-direction:column}
.cs-head{position:relative;overflow:hidden;background:var(--ink);color:#f5f5f7;padding:28px 48px 22px;display:flex;flex-direction:column;gap:12px}
.cs-glow1,.cs-glow2{position:absolute;border-radius:50%;pointer-events:none}
.cs-glow1{top:-140px;right:-120px;width:460px;height:460px;background:radial-gradient(circle,rgba(59,124,232,.32),rgba(5,5,8,0) 65%)}
.cs-glow2{bottom:-200px;left:-160px;width:420px;height:420px;background:radial-gradient(circle,rgba(8,81,207,.22),rgba(5,5,8,0) 65%)}
.cs-top{position:relative;display:flex;justify-content:space-between;align-items:center;gap:16px}
.cs-top img{height:34px;width:auto;display:block}
.cs-kick{font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:2px;color:var(--blue);text-align:right}
.cs-upd{font-size:11px;color:#c0c0c8;text-align:right;margin-top:3px}
.cs h1{position:relative;margin:6px 0 0;font-size:31px;line-height:1.15;font-weight:700;letter-spacing:-1px;text-wrap:balance}
.cs-grad{background:linear-gradient(135deg,#3b7ce8,#5b95f0 55%,#2f6fe0);-webkit-background-clip:text;background-clip:text;color:transparent}
.cs-intro{position:relative;margin:0;font-size:13.5px;line-height:1.55;color:#c0c0c8;max-width:610px}
.cs-sec{padding:20px 48px 0;display:flex;flex-direction:column;gap:10px}
.cs-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.cs-tile{background:var(--tile);border-radius:12px;padding:12px 16px 14px;display:flex;flex-direction:column;gap:4px;border-top:3px solid var(--blue)}
.cs-tile .l{font-size:12px;color:var(--dim)}
.cs-tile .v{display:flex;align-items:baseline;gap:8px}
.cs-tile .big{font-size:30px;font-weight:700;letter-spacing:-1px;font-variant-numeric:tabular-nums}
.cs-tile .from{font-size:13px;color:var(--muted)}
.cs-tile .d{font-size:12px;font-weight:600;color:var(--blue2)}
.cs-note{font-size:12px;color:var(--muted)}
.cs-two{padding:20px 48px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px}
.cs h2{margin:0 0 8px;font-family:'Geist Mono',ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:var(--blue2)}
.cs ul{margin:0;padding-left:18px;font-size:13px;line-height:1.5;color:var(--body);display:flex;flex-direction:column;gap:4px}
.cs-t{width:100%;font-size:13px;border:1px solid var(--line);border-radius:12px;border-collapse:separate;border-spacing:0;overflow:clip}
.cs-t th,.cs-t td{border-bottom:1px solid var(--line);padding:5px 14px}
.cs-t tbody tr:last-child th,.cs-t tbody tr:last-child td{border-bottom:0}
.cs-t thead th{background:var(--tile);padding:9px 14px;font-size:12px;font-weight:600;color:var(--dim)}
.cs-t .q{text-align:left;font-weight:500}
.cs-t .r{text-align:right;font-variant-numeric:tabular-nums}
.cs-t .was{color:var(--muted)}.cs-t .now{font-weight:700}.cs-t .ch{font-weight:600;color:var(--blue2)}
.cs-foot{margin-top:auto;padding:20px 48px 40px}
.cs-cta{position:relative;overflow:hidden;background:var(--ink);color:#f5f5f7;border-radius:14px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.cs-cta .g{position:absolute;top:-120px;right:-60px;width:320px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(59,124,232,.28),rgba(5,5,8,0) 65%);pointer-events:none}
.cs-cta strong{display:block;font-size:16px;font-weight:600}
.cs-cta span{font-size:13px;color:#c0c0c8}
.cs-cta span a{color:#8fb4f5}
.cs-btn{position:relative;background:var(--blue2);color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 18px;border-radius:10px;white-space:nowrap}
.cs-btn:hover{background:var(--blue3)}
.cs-fine{margin:12px 0 0;font-size:12px;color:var(--muted)}
@media (max-width:700px){
  .cs{padding:12px 8px}
  .cs-head,.cs-sec,.cs-two,.cs-foot{padding-left:20px;padding-right:20px}
  .cs-tiles,.cs-two{grid-template-columns:1fr}
  .cs h1{font-size:25px}
  .cs-t{display:block;overflow-x:auto}
}
@media print{
  @page{size:letter;margin:0}
  html,body{background:#fff}
  .cs{background:#fff;padding:0}
  .cs-bar,.cs-preview{display:none}
  .cs-sheet{width:816px;height:1056px;max-width:none;border-radius:0;box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
`

export default async function CaseStudyPage({ params, searchParams }) {
  const { token } = await params
  const sp = await searchParams
  const c = await getCase(token, sp?.draft === '1')
  if (!c) {
    return (
      <main className="cs"><style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div className="cs-sheet" style={{ padding: 48 }}><h1 style={{ color: '#050508', fontSize: 24 }}>This case study isn&rsquo;t available.</h1>
          <p style={{ color: '#4a4a55' }}>Questions? <a href={CONTACT}>Get in touch</a> or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p></div>
      </main>
    )
  }
  const m = c.metrics || {}
  const headline = c.headline || `How ${c.label}’s new website started climbing Google`
  const tiles = [
    { l: 'Clicks from Google', after: n(m.clicks?.after), before: n(m.clicks?.before), d: pct(m.clicks?.before, m.clicks?.after) },
    { l: 'Times shown on Google', after: n(m.impressions?.after), before: n(m.impressions?.before), d: pct(m.impressions?.before, m.impressions?.after) },
    { l: 'Average Google position', after: m.position?.after ?? '—', before: m.position?.before ?? '—', d: places(m.position?.before, m.position?.after) },
  ]
  return (
    <main className="cs">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {c.preview && <div className="cs-preview">Preview of numbers waiting for approval. The shared link still shows the approved version.</div>}
      <div className="cs-bar">
        <span>Case study from MACH Digital Solutions</span>
        <PrintButton />
      </div>
      <article className="cs-sheet">
        <header className="cs-head">
          <div className="cs-glow1" aria-hidden="true" /><div className="cs-glow2" aria-hidden="true" />
          <div className="cs-top">
            <img src={LOGO} alt="MACH Digital Solutions" />
            <div><div className="cs-kick">CASE STUDY</div><div className="cs-upd">Updated {dateLong(c.updated)}</div></div>
          </div>
          <h1><Headline text={headline} highlight={c.highlight} /></h1>
          {c.intro && <p className="cs-intro">{c.intro}</p>}
        </header>

        <section className="cs-sec">
          <div className="cs-tiles">
            {tiles.map(t => (
              <div className="cs-tile" key={t.l}>
                <div className="l">{t.l}</div>
                <div className="v"><span className="big">{t.after}</span><span className="from">from {t.before}</span></div>
                <div className="d">{t.d}</div>
              </div>
            ))}
          </div>
          <div className="cs-note">{c.period?.label}, compared with {c.baseline?.label} before our work.</div>
        </section>

        {(c.problems?.length > 0 || c.work?.length > 0) && (
          <section className="cs-two">
            {c.problems?.length > 0 && <div><h2>What was holding it back</h2><ul>{c.problems.map((p, i) => <li key={i}>{p}</li>)}</ul></div>}
            {c.work?.length > 0 && <div><h2>What we did</h2><ul>{c.work.map((p, i) => <li key={i}>{p}</li>)}</ul></div>}
          </section>
        )}

        {c.rankings?.length > 0 && (
          <section className="cs-sec">
            <h2>Where it ranks for the searches that matter</h2>
            <table className="cs-t">
              <thead><tr><th scope="col" className="q" style={{ width: '52%' }}>Search on Google</th><th scope="col" className="r" style={{ width: '15%' }}>Before</th><th scope="col" className="r" style={{ width: '15%' }}>After</th><th scope="col" className="r" style={{ width: '18%' }}>Change</th></tr></thead>
              <tbody>
                {c.rankings.map(r => (
                  <tr key={r.query}>
                    <th scope="row" className="q">{r.query}</th>
                    <td className="r was">{r.before ?? 'not shown'}</td>
                    <td className="r now">{r.after ?? 'not shown'}</td>
                    <td className="r ch">{places(r.before, r.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="cs-note">Google&rsquo;s average position for each search over the same periods. Lower is better; positions 1&ndash;10 are the first page.</div>
          </section>
        )}

        <footer className="cs-foot">
          <div className="cs-cta">
            <div className="g" aria-hidden="true" />
            <div style={{ position: 'relative' }}>
              <strong>Want the same check on your site?</strong>
              <span>We&rsquo;ll show you what&rsquo;s holding it back. No cost. Or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a></span>
            </div>
            <a className="cs-btn" href={CONTACT}>Get in touch &rarr;</a>
          </div>
          <p className="cs-fine">Figures from the client&rsquo;s Google Search Console. Client kept anonymous. Refreshed monthly. machdigitalsolutions.com</p>
        </footer>
      </article>
    </main>
  )
}
