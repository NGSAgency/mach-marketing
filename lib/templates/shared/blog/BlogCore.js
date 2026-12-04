// =========================================================
// SHARED BLOG CORE
//
// Owns article structure and every SEO-critical concern: Article schema,
// FAQ schema, breadcrumbs, and heading hierarchy. Template families supply
// only tokens and their header/footer chrome.
//
// Adding a new template family means passing different tokens and chrome —
// never reimplementing this file. That keeps SEO from drifting between
// families or being forgotten when a family is added.
// =========================================================

import { RelatedLinks } from '../related.js'
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildFAQSchema,
  buildSchemaBlock,
  JsonLd,
  breadcrumbsForBlogIndex,
  breadcrumbsForBlogPost,
} from '../seo/index.js'

function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  } catch {
    return ''
  }
}

function readingTime(words) {
  if (!words) return null
  return Math.max(1, Math.round(words / 225))
}

/**
 * Blog index.
 *
 * @param {Object}   props.T        - family design tokens
 * @param {Object}   props.config   - client site config
 * @param {Array}    props.posts    - published posts
 * @param {string}   props.base     - route base, e.g. /site/acme
 * @param {Function} props.Chrome   - family wrapper supplying header + footer
 */
export function BlogIndexCore({ T, config: c, posts = [], base = '', Chrome }) {
  const crumbs = breadcrumbsForBlogIndex()
  const colors = T.colors
  const fonts = T.fonts

  const body = (
    <>
      <JsonLd data={buildBreadcrumbSchema(c, crumbs)} />

      <section style={{ background: colors.bgAlt, padding: 'clamp(48px, 8vw, 80px) 24px', borderBottom: `1px solid ${colors.border}` }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ fontFamily: fonts.display, fontSize: 12, color: colors.accent, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 16 }}>
            Blog
          </div>
          <h1 style={{ fontFamily: fonts.display, fontSize: 'clamp(28px, 6vw, 56px)', fontWeight: 800, letterSpacing: -1, margin: 0, color: colors.text }}>
            Guides, tips, and answers
          </h1>
          <p style={{ fontSize: 18, color: colors.textDim, marginTop: 16, maxWidth: 640 }}>
            Practical advice from the team at {c.business?.display_name}.
          </p>
        </div>
      </section>

      <section style={{ background: colors.bg, padding: 'clamp(40px, 6vw, 72px) 24px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          {posts.length === 0 ? (
            <p style={{ color: colors.textDim, fontSize: 16 }}>New articles are on the way. Check back soon.</p>
          ) : (
            <div style={{ display: 'grid', gap: 20 }}>
              {posts.map(p => (
                <a
                  key={p.slug}
                  href={`${base}/blog/${p.slug}`}
                  style={{
                    display: 'block',
                    background: colors.surface,
                    border: `1px solid ${colors.border}`,
                    borderLeft: `4px solid ${colors.accent}`,
                    padding: 'clamp(20px, 3vw, 28px)',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <h2 style={{ fontFamily: fonts.display, fontSize: 'clamp(19px, 2.6vw, 24px)', fontWeight: 700, margin: 0, color: colors.text, lineHeight: 1.25 }}>
                    {p.title}
                  </h2>
                  {p.excerpt && (
                    <p style={{ fontSize: 16, color: colors.textDim, marginTop: 10, lineHeight: 1.6 }}>{p.excerpt}</p>
                  )}
                  <div style={{ fontSize: 13, color: colors.textDim, marginTop: 14, opacity: 0.85 }}>
                    {formatDate(p.published_at)}
                    {readingTime(p.word_count) ? ` · ${readingTime(p.word_count)} min read` : ''}
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )

  return <Chrome>{body}</Chrome>
}

/**
 * Single blog post.
 */
export function BlogPostCore({ T, config: c, post, prev, next, base = '', Chrome, variant = null }) {
  const crumbs = breadcrumbsForBlogPost(post)
  const colors = T.colors
  const fonts = T.fonts

  const faqs = Array.isArray(post.schema_faq) ? post.schema_faq : []

  const schemas = [
    buildArticleSchema(c, post),
    buildBreadcrumbSchema(c, crumbs),
    faqs.length > 0 ? buildFAQSchema(faqs) : null,
  ].filter(Boolean)

  const body = (
    <>
      {schemas.map((s, i) => <JsonLd key={i} data={s} />)}

      <article>
        <header style={{ background: colors.bgAlt, padding: 'clamp(48px, 8vw, 80px) 24px 40px', borderBottom: `1px solid ${colors.border}` }}>
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <a href={`${base}/blog`} style={{ fontFamily: fonts.display, fontSize: 12, color: colors.accent, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', textDecoration: 'none' }}>
              ← Blog
            </a>
            <h1 style={{ fontFamily: fonts.display, fontSize: 'clamp(26px, 5.5vw, 46px)', fontWeight: 800, letterSpacing: -0.5, margin: '20px 0 0', color: colors.text, lineHeight: 1.15 }}>
              {post.title}
            </h1>
            <div style={{ fontSize: 14, color: colors.textDim, marginTop: 16, opacity: 0.85 }}>
              {formatDate(post.published_at)}
              {readingTime(post.word_count) ? ` · ${readingTime(post.word_count)} min read` : ''}
            </div>
          </div>
        </header>

        <div style={{ background: colors.bg, padding: 'clamp(36px, 5vw, 56px) 24px' }}>
          <div
            className="mach-article"
            style={{ maxWidth: 720, margin: '0 auto', color: colors.text, fontSize: 17, lineHeight: 1.75 }}
            dangerouslySetInnerHTML={{ __html: post.body_html || '' }}
          />
        </div>

        {/* The treatments this article is about, linked back to their pages */}
        <RelatedLinks c={c} base={base} kind="post" slug={post.slug} C={colors} F={fonts}
          wrap={{ maxWidth: 720, margin: '0 auto', paddingInline: 24, boxSizing: 'content-box' }} />

        {(prev || next) && (
          <nav style={{ background: colors.bgAlt, padding: '40px 24px', borderTop: `1px solid ${colors.border}` }}>
            <div style={{ maxWidth: 720, margin: '0 auto', display: 'grid', gap: 16, gridTemplateColumns: prev && next ? '1fr 1fr' : '1fr' }}>
              {prev && (
                <a href={`${base}/blog/${prev.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ fontSize: 12, color: colors.textDim, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 6 }}>Previous</div>
                  <div style={{ fontFamily: fonts.display, fontSize: 16, fontWeight: 700, color: colors.text }}>{prev.title}</div>
                </a>
              )}
              {next && (
                <a href={`${base}/blog/${next.slug}`} style={{ textDecoration: 'none', color: 'inherit', textAlign: prev ? 'right' : 'left' }}>
                  <div style={{ fontSize: 12, color: colors.textDim, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 6 }}>Next</div>
                  <div style={{ fontFamily: fonts.display, fontSize: 16, fontWeight: 700, color: colors.text }}>{next.title}</div>
                </a>
              )}
            </div>
          </nav>
        )}
      </article>

      {/* Article body styling. Scoped so it cannot leak into family chrome. */}
      <style dangerouslySetInnerHTML={{ __html: `
        .mach-article h2 { font-family: ${fonts.display}; font-size: clamp(21px, 3.2vw, 28px); font-weight: 800; line-height: 1.25; margin: 40px 0 14px; color: ${colors.text}; }
        .mach-article h3 { font-family: ${fonts.display}; font-size: clamp(17px, 2.4vw, 20px); font-weight: 700; margin: 28px 0 10px; color: ${colors.text}; }
        .mach-article p { margin: 0 0 18px; color: ${colors.textDim}; }
        .mach-article ul, .mach-article ol { margin: 0 0 18px; padding-left: 22px; color: ${colors.textDim}; }
        .mach-article li { margin-bottom: 8px; }
        .mach-article a { color: ${colors.accent}; text-decoration: underline; }
        .mach-article strong { color: ${colors.text}; font-weight: 700; }
        .mach-article > *:first-child { margin-top: 0; }
        .mach-article h2[id] { scroll-margin-top: 90px; }
        .mach-takeaways, .mach-toc, .mach-cta { border-radius: 12px; padding: 18px 22px; margin: 0 0 26px; }
        .mach-takeaways { background: ${colors.bgAlt}; border-left: 4px solid ${colors.accent}; }
        .mach-takeaways p, .mach-toc p, .mach-cta p { margin: 0 0 8px; }
        .mach-takeaways ul, .mach-toc ol { margin: 0; }
        .mach-toc { border: 1px solid ${colors.border}; }
        .mach-toc a { text-decoration: none; }
        .mach-cta { background: ${colors.bgAlt}; border: 1px solid ${colors.border}; margin-top: 34px; }
        .mach-cta p:last-child { margin-bottom: 0; }
        .mach-table { overflow-x: auto; margin: 0 0 22px; }
        .mach-article table { width: 100%; border-collapse: collapse; font-size: 15px; line-height: 1.5; }
        .mach-article th { text-align: left; font-family: ${fonts.display}; font-weight: 700; color: ${colors.text}; border-bottom: 2px solid ${colors.border}; padding: 10px 12px 10px 0; }
        .mach-article td { color: ${colors.textDim}; border-bottom: 1px solid ${colors.border}; padding: 10px 12px 10px 0; vertical-align: top; }
        .mach-check { list-style: none; padding-left: 0 !important; }
        .mach-check label { display: flex; gap: 10px; align-items: flex-start; cursor: pointer; }
        .mach-check input { width: 18px; height: 18px; margin-top: 4px; flex-shrink: 0; accent-color: ${colors.accent}; }
        .mach-check input:checked + * , .mach-check label:has(input:checked) { color: ${colors.text}; }
        .mach-article details { border: 1px solid ${colors.border}; border-radius: 10px; margin: 0 0 12px; padding: 0 18px; }
        .mach-article summary { cursor: pointer; font-weight: 700; color: ${colors.text}; padding: 14px 0; list-style-position: outside; }
        .mach-article details[open] summary { border-bottom: 1px solid ${colors.border}; margin-bottom: 12px; }
        .mach-article details > p:last-child { margin-bottom: 14px; }
        .mach-reveal { background: ${colors.bgAlt}; }
        .mach-article summary:focus-visible, .mach-check input:focus-visible { outline: 2px solid ${colors.accent}; outline-offset: 2px; }
        .mach-btn { display: inline-block; background: ${colors.accent}; color: ${colors.onAccent || colors.bg} !important; text-decoration: none !important; padding: 12px 28px; border-radius: 9999px; font-weight: 600; }
        ${variant === 'editorial' ? editorialCSS(T) : ''}
      ` }} />
    </>
  )

  return <Chrome>{body}</Chrome>
}

// The article's blocks in an editorial family's own language (Serene): no
// filled panels or coloured side bars, which appear nowhere else on those
// sites. Hairline rules, small spaced capitals in the accent for labels, the
// display serif at a light weight for questions, a pill for the one button.
// The same shapes the treatment pages use for their questions and labels.
function editorialCSS(T) {
  const C = T.colors
  const F = T.fonts
  const label = `font-family: ${F.body}; font-size: 12px; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase; color: ${C.accent};`
  return `
        .mach-article h2 { font-weight: 400; letter-spacing: -0.01em; font-size: clamp(26px, 3.4vw, 34px); line-height: 1.15; margin: 56px 0 18px; }
        .mach-article h3 { font-weight: 500; }
        .mach-takeaways, .mach-toc, .mach-cta { background: none; border: 0; border-left: 0; border-radius: 0; border-top: 1px solid ${C.border}; padding: 24px 0 8px; margin: 0 0 32px; }
        .mach-toc { border-bottom: 1px solid ${C.border}; padding-bottom: 20px; }
        .mach-takeaways > p:first-child strong, .mach-toc > p:first-child strong { ${label} display: block; margin-bottom: 6px; }
        .mach-takeaways ul { list-style: none; padding-left: 0; }
        .mach-takeaways li { position: relative; padding-left: 26px; margin-bottom: 12px; }
        .mach-takeaways li::before { content: ""; position: absolute; left: 0; top: 0.85em; width: 14px; height: 1px; background: ${C.accent}; }
        .mach-toc ol { padding-left: 22px; list-style: decimal; }
        .mach-toc li::marker { color: ${C.accent}; font-family: ${F.display}; }
        .mach-toc a { color: ${C.text}; text-decoration: none; border-bottom: 1px solid ${C.borderLight || C.border}; }
        .mach-toc a:hover { color: ${C.accent}; border-bottom-color: ${C.accent}; }
        .mach-article table { font-size: 15px; }
        .mach-article th { ${label} border-bottom: 1px solid ${C.border}; padding: 12px 16px 12px 0; }
        .mach-article td { border-bottom: 1px solid ${C.borderLight || C.border}; padding: 16px 16px 16px 0; }
        .mach-check input { appearance: none; -webkit-appearance: none; width: 18px; height: 18px; border: 1px solid ${C.accent}; border-radius: 2px; background: transparent; margin-top: 5px; display: grid; place-content: center; }
        .mach-check input::before { content: ""; width: 10px; height: 10px; background: ${C.accent}; transform: scale(0); transition: transform 120ms ease; }
        .mach-check input:checked::before { transform: scale(1); }
        .mach-check li { margin-bottom: 12px; }
        .mach-article details { border: 0; border-radius: 0; border-top: 1px solid ${C.borderLight || C.border}; padding: 0; margin: 0; }
        .mach-article details:last-of-type { border-bottom: 1px solid ${C.borderLight || C.border}; }
        .mach-article summary { list-style: none; display: flex; justify-content: space-between; gap: 16px; align-items: baseline; font-family: ${F.display}; font-size: 21px; font-weight: 400; line-height: 1.4; padding: 20px 0; }
        .mach-article summary::-webkit-details-marker { display: none; }
        .mach-article summary::after { content: "+"; font-family: ${F.body}; font-weight: 300; font-size: 22px; color: ${C.accent}; transition: transform 160ms ease; flex-shrink: 0; }
        .mach-article details[open] summary { border-bottom: 0; margin-bottom: 0; }
        .mach-article details[open] summary::after { transform: rotate(45deg); }
        .mach-article details > p { margin: 0 0 16px; }
        .mach-article details > p:last-child { margin-bottom: 22px; }
        .mach-reveal { background: none; margin: 8px 0 32px !important; border-bottom: 1px solid ${C.borderLight || C.border}; }
        .mach-reveal summary { font-size: 19px; color: ${C.accent}; }
        .mach-cta { border-bottom: 1px solid ${C.border}; padding: 32px 0; margin-top: 48px; }
        .mach-cta > p:first-child { font-family: ${F.display}; font-size: clamp(22px, 2.6vw, 28px); line-height: 1.3; color: ${C.text}; }
        .mach-cta > p:first-child strong { font-weight: 500; }
        .mach-cta p:last-child { margin-top: 16px; }
        .mach-btn { font-family: ${F.body}; font-weight: 400; font-size: 15px; letter-spacing: 0.04em; padding: 14px 36px; }
        @media (prefers-reduced-motion: reduce) { .mach-check input::before, .mach-article summary::after { transition: none; } }
  `
}
