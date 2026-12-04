// Offering pages (services for a trade, treatments for a med spa), served at
// whichever URL segment the client's industry profile uses. The segment
// folders (services/, treatments/) are thin wrappers around these, so both
// URL shapes share one implementation and a site only answers at its own:
// /services on a med spa is a 404 rather than a duplicate of /treatments.
import { notFound } from 'next/navigation'
import { fetchSiteConfig } from '../../../../lib/site/fetch.js'
import { buildServiceMetadata, buildStaticMetadata } from '../../../../lib/templates/shared/seo/index.js'
import { rendererFor, previewFamily } from '../renderers/registry.js'
import { comboAllowed, slugify } from '../../../../lib/templates/shared/seo/urls.js'
import { townOf } from '../../../../lib/templates/shared/seo/fit.js'

const titleCase = (s) => String(s || '').replace(/\b\w/g, ch => ch.toUpperCase())
const segmentOf = (c) => c?.profile?.nouns?.offering_url || 'services'

async function load(slug, segment, page) {
  const result = await fetchSiteConfig({ slug, ...page })
  if (!result || segmentOf(result.config) !== segment) return null
  return result
}


export async function offeringIndexMetadata({ params }, segment) {
  const { slug } = await params
  const result = await load(slug, segment)
  if (!result) return {}
  const c = result.config
  const plural = titleCase(c.profile?.nouns?.offering?.plural || 'services')
  return buildStaticMetadata(c, {
    slug: segment,
    title: `${plural}${c.primary_service_area ? ` in ${c.primary_service_area}` : ''}`,
    description: [
      `${plural} at ${c.business.display_name}${c.primary_service_area ? ` in ${c.primary_service_area}` : ''}: ${(c.services || []).slice(0, 4).map(s => s.name).join(', ')}${(c.services || []).length > 4 ? ' and more' : ''}.`,
      c.positioning?.tagline || null,
    ].filter(Boolean).join(' '),
  })
}

export async function offeringIndexPage({ params, searchParams }, segment) {
  const { slug } = await params
  const result = await load(slug, segment)
  if (!result) notFound()
  const Renderer = rendererFor(await previewFamily(searchParams) || result.config.template_slug, 'Services')
  return <Renderer config={result.config} siteSlug={slug} />
}

const find = (c, serviceSlug) => (c.services || []).find(s => s.slug === serviceSlug) || null

export async function offeringDetailMetadata({ params }, segment) {
  const { slug, serviceSlug } = await params
  const result = await load(slug, segment, { page: 'service_detail', id: serviceSlug })
  const service = result && find(result.config, serviceSlug)
  if (!service) return {}
  return buildServiceMetadata(result.config, service)
}

// A treatment whose home-town page is switched off: the treatment page is then
// the one page for "[treatment] in [town]", and the old town page redirects to
// it (Command Center adds the redirect). Two pages for one search split it and
// neither ranks. The town page's reviewed copy (the neighbourhoods served,
// where the practice is, the local questions) moves here instead of going
// with it.
async function homeTownCopy(slug, config, service) {
  const town = townOf(config)
  if (!town || !(config.service_areas || []).some(a => slugify(a) === slugify(town))) return null
  if (comboAllowed(config, service, town)) return null
  const r = await fetchSiteConfig({ slug, page: 'combo', id: `${slugify(town)}/${service.slug}` })
  const copy = r?.config?.page_copy
  if (!copy) return null
  return { area: town, copy, text: localParagraphs(config, town, copy) }
}

// The town page's paragraphs about the area itself: the ones naming a
// neighbourhood or landmark the client listed for the town. The rest of that
// page (what the treatment is, how many sessions) the treatment page already
// says in its own words.
function localParagraphs(config, town, copy) {
  const key = Object.keys(config.area_facts || {}).find(k => slugify(k) === slugify(town))
  const facts = key ? config.area_facts[key] : {}
  const clean = (list) => (list || [])
    .map(n => String(n).replace(/^(the\s+greater\s+|near\s+)/i, '').replace(/\s+area$/i, '').trim())
    .filter(n => n.length > 3)
    .map(n => n.toLowerCase().replace(/[’']/g, "'"))
  const places = clean(facts.neighborhoods)
  const landmarks = clean(facts.landmarks)
  if (!places.length && !landmarks.length) return null
  const paras = [copy.intro, copy.local_considerations]
    .flatMap(v => (typeof v === 'string' ? v.split(/\n\s*\n/) : []))
    .map(t => t.trim()).filter(Boolean)
  const picked = []
  for (const t of paras) {
    const l = t.toLowerCase().replace(/[’']/g, "'")
    // A paragraph about the area names a landmark or several places; one
    // passing mention ("clients across the Northland") isn't enough.
    if (!landmarks.some(n => l.includes(n)) && places.filter(n => l.includes(n)).length < 2) continue
    if (picked.some(x => x.slice(0, 60) === t.slice(0, 60))) continue
    picked.push(t)
    if (picked.length === 2) break
  }
  return picked.length ? picked.join('\n\n') : null
}

export async function offeringDetailPage({ params, searchParams }, segment) {
  const { slug, serviceSlug } = await params
  const result = await load(slug, segment, { page: 'service_detail', id: serviceSlug })
  const service = result && find(result.config, serviceSlug)
  if (!service) notFound()
  const Renderer = rendererFor(await previewFamily(searchParams) || result.config.template_slug, 'ServiceDetail')
  const local = await homeTownCopy(slug, result.config, service)
  return <Renderer config={result.config} siteSlug={slug} service={service} local={local} />
}
