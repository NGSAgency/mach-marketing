import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { fillStock } from '../templates/shared/imagery/stock.js'
import { PREVIEW_COOKIE } from './preview.js'

// Set by the middleware when the page is served on a client's own domain.
async function siteOrigin() {
  try {
    const v = (await headers()).get('x-mach-site-origin')
    return v && /^https:\/\/[a-z0-9.-]+$/i.test(v) ? v : null
  } catch { return null }
}

// Set on MACH staff browsers (middleware markStaff); passed on so Command
// Center doesn't count our own views of concepts and previews.
async function staffViewer() {
  try { return (await cookies()).get('mach_staff')?.value || null } catch { return null }
}

// The private preview token, when the visitor came in through a preview link.
// Command Center only honours it for the site it belongs to.
async function previewToken() {
  try { return (await cookies()).get(PREVIEW_COOKIE)?.value || null } catch { return null }
}

// Fetch a client's generated site config from command-center
const CONFIG_API = 'https://app.machdigitalsolutions.com/api/site/config'

// The layout (for fonts) and the page both need the config. cache() makes
// them share one request per render; it keys on arguments, so the lookup is
// reduced to a string first.
// page/id ask for one page's reviewed copy as config.page_copy (see Command
// Center api/site/config.js).
export async function fetchSiteConfig({ slug, clientId, domain, page, id }) {
  const params = new URLSearchParams()
  if (slug) params.set('slug', slug)
  else if (clientId) params.set('clientId', clientId)
  else if (domain) params.set('domain', domain)
  if (page) { params.set('page', page); if (id) params.set('id', id) }
  // Command Center skips its own edge copy for us: ours is the one it refreshes
  params.set('src', 'mm')
  const token = await previewToken()
  if (token) params.set('preview', token)
  const result = await fetchSiteConfigCached(params.toString())
  // On the client's own domain the middleware says so, and every link on the
  // page goes to its clean address there (https://kcskin.com/treatments/botox)
  // rather than under /site/<slug>.
  const origin = await siteOrigin()
  return origin && result?.config ? { ...result, config: { ...result.config, base_path: origin } } : result
}

// A published site's config is reused for 5 minutes rather than fetched on
// every page view: each fetch makes Command Center read the client's content
// from Supabase, and doing that for every visitor and crawler took Supabase
// over its monthly data allowance. Edits show on the live site within 5
// minutes. A private preview is never cached.
// Tagged by site, so Command Center can drop one site's copy the moment it
// changes something there (app/api/revalidate/route.js): edits then show on
// the next page load, not up to 5 minutes later.
const LIVE = { next: { revalidate: 300 } }
const live = (slug) => (slug ? { next: { revalidate: 300, tags: [`site:${slug}`] } } : LIVE)
const fresh = (params) => {
  if (/(^|&)preview=/.test(params)) return { cache: 'no-store' }
  return live(new URLSearchParams(params).get('slug'))
}

const fetchSiteConfigCached = cache(async (params) => {
  try {
    const res = await fetch(`${CONFIG_API}?${params}`, fresh(params))
    if (!res.ok) return null
    return withStock(await res.json())
  } catch (e) { return null }
})

// Empty photo slots are filled from the stock library (the business's own
// photos always win). See lib/templates/shared/imagery/stock.js.
function withStock(result) {
  return result?.config ? { ...result, config: fillStock(result.config) } : result
}

const PREVIEW_API = 'https://app.machdigitalsolutions.com/api/site/preview-config'

export async function fetchPreviewConfig(token) {
  try {
    const viewer = await staffViewer()
    const res = await fetch(`${PREVIEW_API}?token=${encodeURIComponent(token)}${viewer ? `&viewer=${encodeURIComponent(viewer)}` : ''}`, { cache: 'no-store' })
    if (!res.ok) return null
    return withStock(await res.json())
  } catch (e) { return null }
}

const BLOG_API = 'https://app.machdigitalsolutions.com/api/blog/public'

export async function fetchBlogIndex(slug) {
  try {
    const token = await previewToken()
    const res = await fetch(`${BLOG_API}?slug=${encodeURIComponent(slug)}${token ? `&preview=${encodeURIComponent(token)}` : ''}`, token ? { cache: 'no-store' } : live(slug))
    if (!res.ok) return null
    return await res.json()
  } catch (e) { return null }
}

export async function fetchBlogPost(slug, postSlug) {
  try {
    const token = await previewToken()
    const res = await fetch(`${BLOG_API}?slug=${encodeURIComponent(slug)}&post=${encodeURIComponent(postSlug)}${token ? `&preview=${encodeURIComponent(token)}` : ''}`, token ? { cache: 'no-store' } : live(slug))
    if (!res.ok) return null
    return await res.json()
  } catch (e) { return null }
}

const MOCKUP_API = 'https://app.machdigitalsolutions.com/api/mockups/public'

export const fetchMockup = cache(async (token) => {
  try {
    const viewer = await staffViewer()
    const res = await fetch(`${MOCKUP_API}?token=${encodeURIComponent(token)}${viewer ? `&viewer=${encodeURIComponent(viewer)}` : ''}`, { cache: 'no-store' })
    if (!res.ok) return { error: res.status === 410 ? 'expired' : 'notfound' }
    return withStock(await res.json())
  } catch (e) {
    return { error: 'notfound' }
  }
})
