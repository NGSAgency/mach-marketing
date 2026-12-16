import { sereneTokens } from '../../../templates/serene/tokens.js'
import { applyBrand, brandFrom } from '../../../../lib/templates/shared/brand.js'
import {
  buildBreadcrumbSchema,
  buildFAQSchema,
  buildMedicalProcedureSchema,
  breadcrumbsForCombo,
  urlCombo,
  JsonLd,
} from '../../../../lib/templates/shared/seo/index.js'
import { SereneHeader, SereneCTA, SereneFooter, navLabels } from './SereneServices.js'
import SereneResponsive from '../../../../lib/templates/shared/components/SereneResponsive.js'
import { pageCopy, faqList, asText } from '../../../../lib/templates/shared/pageCopy.js'
import { pickCols, fillRows, FillCSS } from '../../../../lib/templates/shared/fill.js'
import { imgAttrs, SIZES } from '../../../../lib/templates/shared/imagery/responsive.js'

/**
 * Service + area page. This is the highest-intent page type we generate and the
 * one most competitors in this vertical do not build at all: they publish a
 * treatment page and stop, leaving every "treatment in city" query uncontested.
 */
export default function SereneCombo({ config: c, siteSlug, service, area }) {
  const T = applyBrand(sereneTokens, brandFrom(c))
  // Mockups render the same pages under /mockup/<token>, so the base path
  // comes from the config when present rather than being hardcoded.
  const base = c.base_path || `/site/${siteSlug}`
  const labels = navLabels(c)
  const copy = pageCopy(c, 'combo')
  const subhead = copy('hero_subheadline')
  const intro = asText(copy('intro'))
  const local = asText(copy('local_considerations'))
  const hero = (c.images || {}).combo_hero || (c.images || {})[`service_${service.slug}`]

  const faqs = faqList(copy('faq'))

  const schemas = [
    buildBreadcrumbSchema(c, breadcrumbsForCombo(service, area, c)),
    buildMedicalProcedureSchema(c, service),
    faqs.length > 0 ? buildFAQSchema(faqs) : null,
  ].filter(Boolean)

  return (
    <>
      <SereneResponsive border={T.colors.border} />
      {schemas.map((s, i) => <JsonLd key={i} data={s} />)}

      <div style={{ background: T.colors.bg, color: T.colors.text, fontFamily: T.fonts.body, minHeight: '100vh' }}>
        <SereneHeader T={T} c={c} logo={c.brand?.logo_url} base={base} />
        <main>

        {hero && (
          <section style={{ position: 'relative', height: 'clamp(360px, 48vh, 520px)', overflow: 'hidden' }}>
            <img
              {...imgAttrs(hero.url, { sizes: SIZES.full, lazy: false })}
              alt={hero.alt || `${service.name} in ${area}`}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${T.colors.overlayLight} 0%, ${T.colors.overlayStrong} 100%)` }} />
            <div data-on-image="" style={{ '--on-image': T.colors.textOnImage, '--on-image-dim': T.colors.textOnImageDim, color: T.colors.textOnImage, position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', padding: 'clamp(28px, 5vw, 64px)' }}>
              <div>
                <div style={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: T.colors.textOnImageDim, marginBottom: 14 }}>{area}</div>
                <h1 style={{ fontFamily: T.fonts.display, fontSize: 'clamp(32px, 6vw, 58px)', fontWeight: 400, letterSpacing: 0.5, lineHeight: 1.1, margin: 0, color: T.colors.textOnImage }}>
                  {service.name} in {area}
                </h1>
              </div>
            </div>
          </section>
        )}

        <section style={{ padding: hero ? 'clamp(40px, 6vw, 72px) 32px clamp(32px, 5vw, 56px)' : 'clamp(64px, 10vw, 130px) 32px clamp(40px, 6vw, 72px)' }}>
          <div style={{ maxWidth: 'min(860px, 100%)', margin: '0 auto' }}>
            {!hero && (
              <div style={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: T.colors.accentDim, marginBottom: 20 }}>
                {area}
              </div>
            )}
            {!hero && (
              <h1 style={{ fontFamily: T.fonts.display, fontSize: 'clamp(36px, 6.5vw, 62px)', fontWeight: 400, letterSpacing: 0.5, lineHeight: 1.12, margin: 0, color: T.colors.text }}>
                {service.name} in {area}
              </h1>
            )}
            {subhead && (
              <p style={{ fontSize: 'clamp(17px, 2.2vw, 20px)', color: T.colors.textDim, marginTop: 22, lineHeight: 1.7, maxWidth: 640 }}>
                {subhead}
              </p>
            )}
            {c.business.phone_display && (
              <a
                href={`tel:${c.business.phone}`}
                style={{
                  display: 'inline-block',
                  marginTop: 32,
                  background: T.colors.accent,
                  color: T.colors.onAccent,
                  padding: '15px 38px',
                  borderRadius: T.radius.full,
                  textDecoration: 'none',
                  fontSize: 15,
                  letterSpacing: 0.4,
                }}
              >
                {c.business.phone_display}
              </a>
            )}
          </div>
        </section>

        {intro && (
          <section style={{ padding: '0 32px clamp(48px, 7vw, 88px)' }}>
            <div style={{ maxWidth: 720, margin: '0 auto', fontSize: 17, lineHeight: 1.85, color: T.colors.textDim }}>
              {intro.split('\n\n').map((p, i) => (
                <p key={i} style={{ margin: '0 0 20px' }}>{p}</p>
              ))}
            </div>
          </section>
        )}

        {local && (
          <section style={{ background: T.colors.bgAlt, padding: 'clamp(56px, 8vw, 100px) 32px' }}>
            <div style={{ maxWidth: 720, margin: '0 auto' }}>
              <h2 style={{ fontFamily: T.fonts.display, fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 400, margin: '0 0 24px', color: T.colors.text }}>
                {service.name} in {area}
              </h2>
              <div style={{ fontSize: 17, lineHeight: 1.85, color: T.colors.textDim }}>
                {local.split('\n\n').map((p, i) => (
                  <p key={i} style={{ margin: '0 0 20px' }}>{p}</p>
                ))}
              </div>
            </div>
          </section>
        )}

        {faqs.length > 0 && (
          <section style={{ padding: 'clamp(56px, 8vw, 100px) 32px' }}>
            <div style={{ maxWidth: 720, margin: '0 auto' }}>
              <h2 style={{ fontFamily: T.fonts.display, fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 400, margin: '0 0 32px', color: T.colors.text }}>
                Common questions
              </h2>
              {faqs.map((f, i) => (
                <div key={i} style={{ marginBottom: 28, paddingBottom: 28, borderBottom: i < faqs.length - 1 ? `1px solid ${T.colors.borderLight}` : 'none' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 10px', color: T.colors.text }}>{f.question}</h3>
                  <p style={{ fontSize: 16, lineHeight: 1.8, color: T.colors.textDim, margin: 0 }}>{f.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {(c.service_areas || []).length > 1 && (
          <section style={{ padding: '0 32px clamp(56px, 8vw, 100px)' }}>
            <div style={{ maxWidth: 720, margin: '0 auto' }}>
              <div style={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: T.colors.textMuted, marginBottom: 14 }}>
                Also serving
              </div>
              <div style={{ fontSize: 15, lineHeight: 2, color: T.colors.textDim }}>
                {c.service_areas.filter(a => a !== area).join(' · ')}
              </div>
            </div>
          </section>
        )}

        {/* Other treatments in this area. Gives the page imagery it did not
            have and cross-links every combo page for this location, which is
            how they get crawled. */}
        {(c.services || []).length > 1 && (
          <section style={{ padding: 'clamp(56px, 8vw, 104px) clamp(24px, 5vw, 96px)', borderTop: `1px solid ${T.colors.borderLight}` }}>
            <div style={{ maxWidth: 1400, margin: '0 auto' }}>
              <h2 style={{
                fontFamily: T.fonts.display,
                fontSize: 'clamp(24px, 3.2vw, 38px)',
                fontWeight: 300,
                letterSpacing: '-0.015em',
                margin: '0 0 40px',
              }}>
                Also available in {area}
              </h2>

              {/* Six go three by two; four across left two over */}
              <FillCSS />
              <div className="sr-fill" style={{ '--g': '8px' }}>
                {(() => { const others = (c.services || []).filter(s => s.slug !== service.slug).slice(0, 6); const cell = fillRows(others.length, pickCols(others.length, 3)); return others.map((s, i) => {
                  const img = (c.images || {})[`service_${s.slug}`]
                  return (
                    <a
                      key={s.slug}
                      className="sr-cell"
                      href={`${base}${urlCombo(s, area, c)}`}
                      style={{
                        ...cell(i),
                        position: 'relative',
                        display: 'block',
                        minHeight: 220,
                        overflow: 'hidden',
                        textDecoration: 'none',
                        color: T.colors.text,
                        background: T.colors.surface,
                      }}
                    >
                      {img && (
                        <img {...imgAttrs(img.url, { sizes: SIZES.card })} alt={img.alt || s.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.5 }} />
                      )}
                      <div style={{ position: 'absolute', inset: 0, background: img ? `linear-gradient(180deg, ${T.colors.overlayFaint} 0%, ${T.colors.overlayStrong} 100%)` : 'none' }} />
                      <div data-on-image={img ? '' : undefined} style={{ '--on-image': T.colors.textOnImage, '--on-image-dim': T.colors.textOnImageDim, color: img ? T.colors.textOnImage : T.colors.text, position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', padding: 24, minHeight: 220 }}>
                        <div style={{ fontFamily: T.fonts.display, fontSize: 'clamp(17px, 1.9vw, 22px)', fontWeight: 300, lineHeight: 1.2 }}>
                          {s.name} in {area}
                        </div>
                      </div>
                    </a>
                  )
                }) })()}
              </div>
            </div>
          </section>
        )}

        <SereneCTA T={T} c={c} headline={`${service.name} in ${area}`} bookUrl={service.booking_url} />
        </main>
        <SereneFooter T={T} c={c} base={base} />
      </div>
    </>
  )
}
