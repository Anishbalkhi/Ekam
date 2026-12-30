/*
  The site's own address, for the share picture's full link, the sitemap and robots.txt.
  Set SITE_URL on Vercel (e.g. https://ekamrealty.in) once the domain is connected; until then
  it is the Vercel production address, and on this computer localhost.
*/
export const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:4190")
).replace(/\/$/, "");
