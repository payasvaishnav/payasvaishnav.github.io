#!/usr/bin/env node
// Runs after deploy. Tells search engines the sitemap changed.
//  - Google: resubmits the sitemap via the Search Console API (needs GSC_SERVICE_ACCOUNT_JSON)
//  - Bing/Yandex etc.: IndexNow ping for every URL in the sitemap (needs INDEXNOW_KEY)
import crypto from "node:crypto";

const SITE = (process.env.SITE_URL || "https://payasvaishnav.xyz").replace(/\/$/, "");
const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");

async function googleSubmitSitemap(saJson) {
  const sa = JSON.parse(saJson);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/webmasters",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = crypto.sign("RSA-SHA256", Buffer.from(unsigned), sa.private_key).toString("base64url");
  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${sig}`,
    }),
  }).then((r) => r.json());
  if (!tok.access_token) throw new Error(`Google auth failed: ${JSON.stringify(tok)}`);

  // URL-prefix property; for a Domain property use `sc-domain:example.com` instead.
  const property = process.env.GSC_PROPERTY || `${SITE}/`;
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/sitemaps/${encodeURIComponent(`${SITE}/sitemap.xml`)}`;
  const res = await fetch(url, { method: "PUT", headers: { Authorization: `Bearer ${tok.access_token}` } });
  console.log(`Google sitemap submit: ${res.status}`);
  if (!res.ok) throw new Error(await res.text());
}

async function indexNow(key) {
  const xml = await fetch(`${SITE}/sitemap.xml`).then((r) => r.text());
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList }),
  });
  console.log(`IndexNow (${urlList.length} urls): ${res.status}`);
}

let failed = false;
for (const [name, secret, fn] of [
  ["Google", "GSC_SERVICE_ACCOUNT_JSON", googleSubmitSitemap],
  ["IndexNow", "INDEXNOW_KEY", indexNow],
]) {
  const value = process.env[secret];
  if (!value) {
    // "::warning::" makes GitHub Actions show this on the run's summary page.
    console.log(`::warning title=${name} skipped::${secret} is not set, so ${name} was not told about this deploy.`);
    continue;
  }
  try { await fn(value); } catch (e) { failed = true; console.error(`${name} failed:`, e.message); }
}
process.exit(failed ? 1 : 0);
