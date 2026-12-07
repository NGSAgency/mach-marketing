// JSON-LD schema.org generators for home services websites
// One function per schema type; templates compose these

import { slugify } from './metadata.js'

function buildAddress(config) {
  const b = config.business
  // A location page (multi-location business) has the address in parts
  const loc = config.current_location
  if (loc) return postalAddress(loc)
  // The business address is kept as one line ("6302 NW Barry Road, Kansas
  // City, MO 64154"). Google and the AI assistants read the town, state and
  // ZIP from their own fields, so split it when it has that shape.
  const parts = splitAddressLine(b.address_line)
  if (parts) return postalAddress(parts)
  return {
    "@type": "PostalAddress",
    "streetAddress": b.address_line || '',
  }
}

// "Street, City, ST 12345" (or with the street and town on two lines) into
// its parts; null when the line has another shape, so nothing is guessed
export function splitAddressLine(line) {
  const t = String(line || '').replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ').trim()
  const m = /^(.+?),\s*([^,\d][^,]*?),?\s+([A-Z]{2})\.?(?:\s+(\d{5}(?:-\d{4})?))?(?:,?\s*(?:USA|US|United States))?$/.exec(t)
  if (!m) return null
  return { street: m[1].trim(), city: m[2].trim(), state: m[3], zip: m[4] || undefined }
}

function postalAddress(loc) {
  const a = {
    "@type": "PostalAddress",
    "streetAddress": loc.street || (!loc.city ? loc.address_line : undefined) || undefined,
    "addressLocality": loc.city || undefined,
    "addressRegion": loc.state || undefined,
    "postalCode": loc.zip || undefined,
    "addressCountry": loc.city ? 'US' : undefined,
  }
  Object.keys(a).forEach(k => a[k] === undefined && delete a[k])
  return a
}

/** One location of a multi-location business, as its own LocalBusiness. */
function locationNode(config, loc) {
  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')
  const url = `${canonical}/contact/${loc.slug}`
  const node = {
    "@type": businessSchemaType(config),
    "@id": `${url}#location`,
    "name": `${config.business.display_name} – ${loc.name}`,
    "url": url,
    "telephone": loc.phone || undefined,
    "address": postalAddress(loc),
    "parentOrganization": { "@id": `${canonical}#business` },
  }
  Object.keys(node).forEach(k => node[k] === undefined && delete node[k])
  return node
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const dayOf = (t) => DAYS.findIndex(d => d.slice(0, 3).toLowerCase() === String(t).slice(0, 3).toLowerCase())
const clock = (h, m, ap) => {
  let hr = parseInt(h, 10) % 12
  if (/p/i.test(ap)) hr += 12
  return `${String(hr).padStart(2, '0')}:${m || '00'}`
}

/** "Mon–Fri 10am-6pm · Sat By Appointment Only · Sun Closed" → the set hours only. */
export function openingHours(display) {
  if (!display) return undefined
  const out = []
  for (const part of String(display).split(/\s*[·|;\n]\s*/)) {
    const m = part.trim().match(/^([A-Za-z]{3})[a-z]*(?:\s*[–-]\s*([A-Za-z]{3})[a-z]*)?\s*:?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i)
    if (!m) continue
    const a = dayOf(m[1]), b = m[2] ? dayOf(m[2]) : a
    if (a < 0 || b < a) continue
    out.push({
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": DAYS.slice(a, b + 1),
      "opens": clock(m[3], m[4], m[5]),
      "closes": clock(m[6], m[7], m[8]),
    })
  }
  return out.length ? out : undefined
}

function buildAreasServed(config) {
  return (config.service_areas || []).map(a => ({ "@type": "City", "name": a }))
}

/**
 * LocalBusiness schema - use on home page + include on all pages in footer
 */
/**
 * Schema.org type for the business, derived from the industry profile.
 *
 * Medical and aesthetic practices should declare MedicalBusiness rather than
 * the generic LocalBusiness, which is what Google expects for health services
 * and what competitors in those verticals use.
 */
function businessSchemaType(config) {
  const level = config?.profile?.compliance_level
  if (level === 'medical') return ['MedicalBusiness', 'HealthAndBeautyBusiness']

  const key = config?.profile?.key
  if (key === 'auto_detailing') return ['LocalBusiness', 'AutoWash']
  if (key === 'auto_body') return ['LocalBusiness', 'AutoBodyShop']
  return 'LocalBusiness'
}

export function buildLocalBusinessSchema(config) {
  const b = config.business
  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')
  const reviews = config.reviews || {}

  // A location's own page describes that location, tied to the business
  if (config.current_location) {
    return { "@context": "https://schema.org", ...locationNode(config, config.current_location), "areaServed": buildAreasServed(config) }
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": businessSchemaType(config),
    "@id": `${canonical}#business`,
    "name": b.display_name,
    "legalName": b.legal_name,
    "url": canonical,
    "telephone": b.phone,
    "email": b.email,
    "address": buildAddress(config),
    "areaServed": buildAreasServed(config),
    // Year only: the data has no founding month or day. No priceRange: it
    // isn't in the data, and schema must not assert it.
    "foundingDate": b.established_year ? String(b.established_year) : undefined,
    // Only the set hours the site already shows ("Mon–Fri 10am-6pm"); "By
    // appointment" and anything else that doesn't read cleanly is left out.
    "openingHoursSpecification": openingHours(b.hours_display),
    // sameAs is how a search engine ties this site to the profiles it already
    // knows: the Google Business Profile, the Facebook page. Only what the
    // client gave us, and only when they gave us something.
    "sameAs": Object.values(b.social || {}).filter(Boolean).length > 0
      ? Object.values(b.social).filter(Boolean)
      : undefined,
  }

  // Only a Google rating with its count. A rating the business states on its
  // own site is not a third-party aggregate.
  if (reviews.source !== 'their_site' && reviews.google_rating && reviews.google_count) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      "ratingValue": reviews.google_rating,
      "reviewCount": reviews.google_count,
      "bestRating": 5,
      "worstRating": 1,
    }
  }

  // Every shop or office of a multi-location business, each with its own page
  const locs = Array.isArray(config.locations) && config.locations.length > 1 ? config.locations : null
  if (locs) schema.department = locs.map(l => locationNode(config, l))

  if (config.services && config.services.length > 0) {
    schema.hasOfferCatalog = {
      "@type": "OfferCatalog",
      "name": "Services",
      "itemListElement": config.services.map(s => ({
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": s.name,
          "description": s.description || s.short || undefined,
        },
      })),
    }
  }

  return schema
}

/**
 * Service schema - use on individual service pages
 */
export function buildServiceSchema(config, service) {
  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')
  const url = `${canonical}/${config?.profile?.nouns?.offering_url || 'services'}/${service.slug}`
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    "url": url,
    "name": service.name,
    "description": service.description || service.short || undefined,
    // The same business node every page carries (buildBusinessNode), so a
    // search engine ties the service to the business, not to a lookalike.
    "provider": {
      "@type": "LocalBusiness",
      "@id": `${canonical}#business`,
      "name": config.business.display_name,
      "telephone": config.business.phone,
      "url": canonical,
    },
    "areaServed": buildAreasServed(config),
    "serviceType": service.category,
  }
}

/**
 * BreadcrumbList schema - use on all nested pages
 */
export function buildBreadcrumbSchema(config, crumbs) {
  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": crumbs.map((c, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": c.name,
      "item": c.url.startsWith('http') ? c.url : `${canonical}${c.url}`,
    })),
  }
}

/**
 * FAQPage schema - use on FAQ pages and pages with FAQ sections
 */
export function buildFAQSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(f => ({
      "@type": "Question",
      "name": f.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": f.answer,
      },
    })),
  }
}

/**
 * WebPage schema - generic wrapper for any page
 */
export function buildWebPageSchema(config, page) {
  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonical}${page.path}#webpage`,
    "url": `${canonical}${page.path}`,
    "name": page.title,
    "description": page.description,
    "isPartOf": { "@id": `${canonical}#website` },
    "about": { "@id": `${canonical}#business` },
  }
}

/**
 * Combined schema block - inject as one <script type="application/ld+json">
 */
export function buildSchemaBlock(schemas) {
  return schemas.filter(Boolean)
}

/**
 * Article schema for a blog post. Publisher is the client business, so posts
 * accrue authority to them rather than to MACH.
 */
export function buildArticleSchema(config, post) {
  if (!post) return null
  const name = config?.business?.display_name
  const base = config?.meta?.canonical || ''
  const url = base && post.slug ? `${base}/blog/${post.slug}` : undefined

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.meta_description || post.excerpt || undefined,
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at || post.published_at || undefined,
    author: name ? { '@type': 'Organization', name } : undefined,
    publisher: name
      ? {
          '@type': 'Organization',
          name,
          logo: config?.brand?.logo_url
            ? { '@type': 'ImageObject', url: config.brand.logo_url }
            : undefined,
        }
      : undefined,
    mainEntityOfPage: url ? { '@type': 'WebPage', '@id': url } : undefined,
    url,
    wordCount: post.word_count || undefined,
  }

  Object.keys(schema).forEach(k => schema[k] === undefined && delete schema[k])
  return schema
}


/**
 * Person schema for a named provider or practitioner.
 *
 * Medical and aesthetic practices are expected to publish Person schema for
 * every named provider. It is also a genuine trust signal: for these buyers,
 * who performs the treatment matters more than the device used.
 *
 * Only emits fields that are actually present. A fabricated credential on a
 * medical practice's site is a regulatory problem, not a marketing shortcut.
 */
export function buildPersonSchema(config, provider) {
  if (!provider?.name) return null

  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')
  const businessName = config.business?.display_name

  const schema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": provider.name,
    "jobTitle": provider.title || undefined,
    "description": provider.bio || undefined,
    "image": provider.photo_url || undefined,
    "worksFor": businessName ? {
      "@type": "Organization",
      "name": businessName,
      "@id": canonical ? `${canonical}#business` : undefined,
    } : undefined,
  }

  // Credentials only when the practice actually confirmed them
  if (Array.isArray(provider.credentials) && provider.credentials.length > 0) {
    schema.hasCredential = provider.credentials.map(c => ({
      "@type": "EducationalOccupationalCredential",
      "credentialCategory": c,
    }))
  }

  Object.keys(schema).forEach(k => schema[k] === undefined && delete schema[k])
  return schema
}

/**
 * MedicalProcedure schema for a treatment page.
 *
 * Deliberately conservative: no outcome claims, no efficacy statements, no
 * duration or recovery figures unless the practice supplied them. Schema is
 * machine-readable and unsupported medical claims in it carry the same
 * exposure as unsupported claims in visible copy.
 */
export function buildMedicalProcedureSchema(config, treatment) {
  if (!treatment?.name) return null
  if (config?.profile?.compliance_level !== 'medical') return null

  const canonical = (config.meta?.canonical || '').replace(/\/$/, '')

  const schema = {
    "@context": "https://schema.org",
    "@type": "MedicalProcedure",
    "name": treatment.name,
    "description": treatment.description || treatment.short || undefined,
    "url": canonical && treatment.slug ? `${canonical}/${config.profile.nouns.offering_url}/${treatment.slug}` : undefined,
    "provider": config.business?.display_name ? {
      "@type": "MedicalBusiness",
      "name": config.business.display_name,
      "@id": canonical ? `${canonical}#business` : undefined,
    } : undefined,
  }

  Object.keys(schema).forEach(k => schema[k] === undefined && delete schema[k])
  return schema
}


/**
 * The business, compactly, for every page (the site layout renders it). The
 * home page's full LocalBusiness has the same @id, so the two are one entity;
 * every other page now says whose page it is. No ratings or catalogue here:
 * those stay on the home page.
 */
export function buildBusinessNode(config) {
  const b = config?.business
  const canonical = (config?.meta?.canonical || '').replace(/\/$/, '')
  if (!b?.display_name || !canonical) return null
  const schema = {
    "@context": "https://schema.org",
    "@type": businessSchemaType(config),
    "@id": `${canonical}#business`,
    "name": b.display_name,
    "url": canonical,
    "telephone": b.phone || undefined,
    "address": buildAddress(config),
    "logo": config?.brand?.logo_url || undefined,
    "areaServed": buildAreasServed(config),
    "sameAs": Object.values(b.social || {}).filter(Boolean).length ? Object.values(b.social).filter(Boolean) : undefined,
  }
  Object.keys(schema).forEach(k => schema[k] === undefined && delete schema[k])
  return schema
}

/** The medical director's name, when the practice gave one. */
function medicalDirector(config) {
  const d = config?.medical?.medical_director
  const name = typeof d === 'string' ? d : d?.name
  return name && String(name).trim() ? String(name).trim() : null
}

/**
 * A concern page ("Acne Scarring"): a MedicalWebPage about the condition on
 * a medical site, reviewed by the medical director when the practice named
 * one. Nothing about outcomes. A plain WebPage elsewhere.
 */
export function buildConcernPageSchema(config, concern) {
  if (!concern?.slug) return null
  const canonical = (config?.meta?.canonical || '').replace(/\/$/, '')
  const medical = config?.profile?.compliance_level === 'medical'
  const director = medical ? medicalDirector(config) : null
  const url = `${canonical}/concerns/${concern.slug}`
  const schema = {
    "@context": "https://schema.org",
    "@type": medical ? "MedicalWebPage" : "WebPage",
    "@id": `${url}#webpage`,
    "url": url,
    "name": concern.label,
    "about": medical ? { "@type": "MedicalCondition", "name": concern.label } : undefined,
    "publisher": canonical ? { "@id": `${canonical}#business` } : undefined,
    "reviewedBy": director ? { "@type": "Person", "name": director, "worksFor": { "@id": `${canonical}#business` } } : undefined,
    "mentions": (concern.treatments || []).filter(t => t?.slug).map(t => ({
      "@type": medical ? "MedicalProcedure" : "Service",
      "name": t.name,
      "url": `${canonical}/${config?.profile?.nouns?.offering_url || 'services'}/${t.slug}`,
    })),
  }
  if (!schema.mentions.length) delete schema.mentions
  Object.keys(schema).forEach(k => schema[k] === undefined && delete schema[k])
  return schema
}
