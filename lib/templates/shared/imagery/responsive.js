// Photos sized to where they're shown. A 300px card was downloading a 1600px
// photo, which is most of what makes a page slow on a phone, and phone speed
// is what Google ranks on. Unsplash resizes on request, so stock photos get a
// set of widths and the browser picks the smallest that fills the space.
// The client's own photos (Supabase storage) can't be resized on our plan;
// they only get lazy loading. Below-the-fold images wait until they're near
// the screen; a page's top image is passed lazy: false so it isn't delayed.
const UNSPLASH = /^https:\/\/images\.unsplash\.com\//
const WIDTHS = [480, 800, 1200, 1600]

function atWidth(url, w) {
  const u = new URL(url)
  u.searchParams.set('w', String(w))
  if (!u.searchParams.has('q')) u.searchParams.set('q', '80')
  if (!u.searchParams.has('auto')) u.searchParams.set('auto', 'format')
  return u.toString()
}

export function imgAttrs(url, { sizes = '100vw', lazy = true } = {}) {
  const out = { src: url, decoding: 'async' }
  if (lazy) out.loading = 'lazy'
  if (url && UNSPLASH.test(url)) {
    try {
      out.srcSet = WIDTHS.map(w => `${atWidth(url, w)} ${w}w`).join(', ')
      out.sizes = sizes
      out.src = atWidth(url, 1200)
    } catch { /* leave the original address */ }
  }
  return out
}

// Common "sizes" for the tiles and cards the families use
export const SIZES = {
  card: '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw',
  half: '(max-width: 900px) 100vw, 50vw',
  full: '100vw',
}
