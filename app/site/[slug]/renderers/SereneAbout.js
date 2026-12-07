import { sereneTokens } from '../../../templates/serene/tokens.js'
import { applyBrand, brandFrom } from '../../../../lib/templates/shared/brand.js'
import { buildBreadcrumbSchema, JsonLd } from '../../../../lib/templates/shared/seo/index.js'
import { SereneHeader, SereneCTA, SereneFooter, navLabels } from './SereneServices.js'
import { TrustBar, StickyBooking } from '../../../../lib/templates/shared/components/medical.js'
import SereneResponsive from '../../../../lib/templates/shared/components/SereneResponsive.js'
import { pickCols, fillRows, FillCSS } from '../../../../lib/templates/shared/fill.js'
import { imgAttrs, SIZES } from '../../../../lib/templates/shared/imagery/responsive.js'

export default function SereneAbout({ config: c, siteSlug }) {
  const T = applyBrand(sereneTokens, brandFrom(c))
  const base = c.base_path || `/site/${siteSlug}`
  const gen = c.generated || {}
  const labels = navLabels(c)
  const img = (c.images || {}).home_secondary || (c.images || {}).home_hero

  const crumbs = [{ name: 'Home', url: '/' }, { name: 'About', url: '/about' }]

  return (
    <>
      <SereneResponsive border={T.colors.border} />
      <JsonLd data={buildBreadcrumbSchema(c, crumbs)} />

      <div style={{ background: T.colors.bg, color: T.colors.text, fontFamily: T.fonts.body, minHeight: '100vh' }}>
        <SereneHeader T={T} c={c} logo={c.brand?.logo_url} base={base} />
        <main>

        {/* Structured rather than narrative. A story-first about page depends
            entirely on the story being good; a structured one holds up whatever
            copy goes in it, which also makes it fillable later. */}
        {(() => {
          const story = (gen['about|story'] || gen['home|intro_paragraph'] || '').replace(/\s+/g, ' ').trim()
          const sentences = story.split(/(?<=[.!?])\s+/)
          const lead = sentences[0] || ''
          const body = sentences.slice(1)

          const facts = []
          if (c.business.established_year) facts.push({ k: 'Established', v: c.business.established_year })
          if (c.business.address_line) facts.push({ k: 'Location', v: c.business.address_line })
          if ((c.services || []).length) facts.push({ k: labels.offering, v: `${c.services.length} offered` })
          // The towns by name: "1" told a reader nothing
          if ((c.service_areas || []).length) facts.push({ k: 'Areas served', v: c.service_areas.map(a => String(a).trim()).filter(Boolean).join(', ') })
          // What the practice is licensed and insured to do. A medical
          // practice is judged on exactly this, and SERENE published none of
          // it. Certifications are listed in full here rather than capped:
          // the list beside a booking button is a glance, this is the page
          // someone reads when they are checking us out.
          const creds = c.credentials || {}
          // Several licences typed into one field ("2026011369 Dr Rhea Rogers MD
          // 2016004313 Amber Lockard LE") are split at each number, one per
          // line, the person first
          if (creds.license_number) {
            const lines = String(creds.license_number).trim().split(/\s+(?=\d{6,}\b)/).map(l => {
              const m = /^(\d{6,})\s+(.+)$/.exec(l.trim())
              return m ? `${m[2].trim()} · ${m[1]}` : l.trim()
            }).filter(Boolean)
            facts.push({ k: lines.length > 1 ? 'Licenses' : 'License', v: lines })
          }
          if (creds.insurance_info) facts.push({ k: 'Insurance', v: creds.insurance_info })
          const certs = (c.certifications || [])
            .map(x => (typeof x === 'string' ? x : x?.name))
            .filter(x => typeof x === 'string' && x.trim())
          if (certs.length) facts.push({ k: certs.length === 1 ? 'Certification' : 'Certifications', v: certs.join(' · ') })
          const warranty = (c.positioning?.warranties || [])[0]
          const wt = typeof warranty === 'string' ? warranty : warranty?.name || warranty?.description
          if (wt) facts.push({ k: 'Guarantee', v: wt })

          return (
            <>
              <section style={{ padding: 'clamp(48px, 7vw, 96px) clamp(24px, 5vw, 96px) 0' }}>
                <div style={{ maxWidth: 1400, margin: '0 auto' }}>
                  {/* The page's one heading names the business (and its town when
                      known): the story's first sentence used to be the H1, a
                      150-character heading search engines can't use. It keeps
                      its look as the eyebrow; the sentence keeps its size. */}
                  <h1 style={{ fontSize: T.type.xs, fontWeight: 400, letterSpacing: '0.18em', textTransform: 'uppercase', color: T.colors.accent, margin: '0 0 28px', fontFamily: T.fonts.body }}>
                    About {c.business.display_name}{c.primary_service_area && c.primary_service_area !== 'your area' ? ` in ${String(c.primary_service_area).trim()}` : ''}
                  </h1>
                  <p style={{
                    fontFamily: T.fonts.display,
                    fontSize: 'clamp(28px, 3.8vw, 52px)',
                    fontWeight: 300,
                    lineHeight: 1.18,
                    letterSpacing: '-0.02em',
                    margin: 0,
                    maxWidth: 880,
                  }}>
                    {lead || `About ${c.business.display_name}`}
                  </p>
                </div>
              </section>

              {/* Image bleeding to the right edge, facts stacked against it.
                  Gives the page a spine rather than a column of prose. */}
              <section style={{ padding: 'clamp(40px, 6vw, 72px) 0 clamp(48px, 7vw, 88px) clamp(24px, 5vw, 96px)' }}>
                <div style={{
                  maxWidth: 1500,
                  margin: '0 auto',
                  display: 'grid',
                  gridTemplateColumns: img ? 'minmax(0, 5fr) minmax(0, 6fr)' : '1fr',
                  gap: 'clamp(32px, 5vw, 72px)',
                  alignItems: 'center',
                }}>
                  <div style={{ maxWidth: 560 }}>
                    <div style={{ fontSize: T.type.base, lineHeight: 1.85, color: T.colors.textDim }}>
                      {body.slice(0, 3).map((s, i) => <p key={i} style={{ margin: '0 0 20px' }}>{s}</p>)}
                    </div>

                    {/* A fact sheet: one fact per row, label left and value right,
                        in the reading size. Mixed three-, two- and one-across rows
                        in the display face read as cluttered. */}
                    {facts.length > 0 && (
                      <dl className="sr-facts" style={{ margin: '40px 0 0', borderTop: `1px solid ${T.colors.borderLight}` }}>
                        {facts.map(f => (
                          <div key={f.k} style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 30%) minmax(0, 1fr)', gap: 20, alignItems: 'baseline', padding: '14px 0', borderBottom: `1px solid ${T.colors.borderLight}` }}>
                            <dt style={{ fontSize: T.type.xs, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.colors.textMuted }}>{f.k}</dt>
                            <dd style={{ margin: 0, fontSize: T.type.base, lineHeight: 1.6, color: T.colors.text }}>
                              {Array.isArray(f.v) ? f.v.map((l, i) => <span key={i} style={{ display: 'block' }}>{l}</span>) : f.v}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>

                  {img && (
                    <div style={{ aspectRatio: '5/4', overflow: 'hidden' }}>
                      <img {...imgAttrs(img.url, { sizes: SIZES.half })} alt={img.alt || c.business.display_name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </div>
                  )}
                </div>
              </section>
            </>
          )
        })()}

        {/* Approach as numbered points */}
        {gen['about|our_approach'] && (
          <section style={{ background: T.colors.bgAlt, padding: 'clamp(56px, 8vw, 96px) clamp(24px, 5vw, 96px)' }}>
            <div style={{ maxWidth: 1400, margin: '0 auto' }}>
              <h2 style={{
                fontFamily: T.fonts.display,
                fontSize: 'clamp(26px, 3.4vw, 42px)',
                fontWeight: 300,
                letterSpacing: '-0.015em',
                margin: '0 0 56px',
                maxWidth: 620,
              }}>
                How we work
              </h2>

              {/* One step per row, number beside it: four sentences of very
                  different lengths side by side ended at ragged heights. */}
              <ol style={{ listStyle: 'none', margin: 0, padding: 0, maxWidth: 880 }}>
                {(() => {
                  const steps = gen['about|our_approach']
                    .replace(/\s+/g, ' ')
                    .split(/(?<=[.!?])\s+/)
                    .filter(s => s.length > 40)
                    .slice(0, 4)
                  return steps.map((s, i) => (
                    <li key={i} style={{ display: 'flex', gap: 'clamp(20px, 3vw, 40px)', alignItems: 'baseline', borderTop: `1px solid ${T.colors.border}`, padding: '22px 0' }}>
                      <span style={{ fontFamily: T.fonts.display, fontSize: 28, fontWeight: 300, color: T.colors.accent, lineHeight: 1, flex: 'none', width: 44 }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <p style={{ fontSize: T.type.base, lineHeight: 1.8, color: T.colors.textDim, margin: 0 }}>{s}</p>
                    </li>
                  ))
                })()}
              </ol>
            </div>
          </section>
        )}

        <FillCSS />
        <TrustBar T={T} c={c} />
        {/* The equipment and product lines they named in the questionnaire,
            in their order and spelling, with nothing said about any of them.
            For this buyer the brand on the device is a reason to book. */}
        {(() => {
          const raw = c.medical?.devices_used
          const devices = [...new Set((Array.isArray(raw) ? raw : String(raw || '').split(/[,;\n]+/))
            .map(d => String(d || '').trim()).filter(Boolean))]
          if (!devices.length) return null
          return (
            <section style={{ padding: 'clamp(48px, 7vw, 96px) clamp(24px, 5vw, 96px)', borderTop: `1px solid ${T.colors.borderLight}` }}>
              <div style={{ maxWidth: 1400, margin: '0 auto', display: 'grid', gap: 24 }}>
                <h2 style={{ fontFamily: T.fonts.display, fontWeight: 300, fontSize: 'clamp(26px, 3vw, 40px)', letterSpacing: '-0.01em', margin: 0 }}>
                  Technology and products we use
                </h2>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {devices.map(d => (
                    <li key={d} style={{ border: `1px solid ${T.colors.border}`, borderRadius: 999, padding: '8px 16px', fontSize: 15, color: T.colors.text }}>{d}</li>
                  ))}
                </ul>
              </div>
            </section>
          )
        })()}

        <SereneCTA T={T} c={c} />
        </main>
        <SereneFooter T={T} c={c} base={base} />
        <StickyBooking T={T} c={c} />
      </div>
    </>
  )
}
