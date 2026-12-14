import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'

// POST { slug } from Command Center, server to server, after it changes
// something on a client's site (an approved recommendation, a price, a
// post). Drops this site's saved settings and blog copy (lib/site/fetch.js)
// so the next page load shows the change.
export const dynamic = 'force-dynamic'

export async function POST(req) {
  const secret = process.env.INTERNAL_API_SECRET
  if (!secret || req.headers.get('x-internal-secret') !== secret) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 401 })
  }
  let body
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
  const slug = String(body?.slug || '').trim()
  if (!/^[a-z0-9-]+$/.test(slug)) return NextResponse.json({ error: 'A site slug is required.' }, { status: 400 })
  // expire: 0 drops it now; the next page load fetches fresh settings
  revalidateTag(`site:${slug}`, { expire: 0 })
  return NextResponse.json({ ok: true, slug })
}
