const SITE_NAME = 'The RS Guide'
const SITE_SUFFIX = ` | ${SITE_NAME}`

// Link previews lead with the site name ("The RS Guide | Page"), while browser
// tabs keep the page name first so it stays visible in narrow tabs.
const socialTitle = (title) => {
  const value = String(title).trim()
  if (value.startsWith(`${SITE_NAME} | `) || value === SITE_NAME) return value
  const page = value.endsWith(SITE_SUFFIX) ? value.slice(0, -SITE_SUFFIX.length).trim() : value
  return page ? `${SITE_NAME} | ${page}` : SITE_NAME
}

export { socialTitle }
