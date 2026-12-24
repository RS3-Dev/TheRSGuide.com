/**
 * Keep staging out of search results. This is a header on every response, and
 * robots.txt must not block crawling, or search engines would never see it.
 */
export function preventIndexing(res, role = process.env.VITE_DEPLOYMENT_ROLE) {
  if (role?.trim().toLowerCase() === 'staging') {
    res.setHeader('x-robots-tag', 'noindex, nofollow')
  }
}
