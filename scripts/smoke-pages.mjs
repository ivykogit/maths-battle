// Smoke test for a production build served under the GitHub Pages path.
// 1. npm.cmd run build   2. npm.cmd run preview   3. node scripts/smoke-pages.mjs
// Checks that every asset referenced by index.html, the manifest and the service worker
// precache list loads from under the base path. Exits non-zero on any failure.
const origin = process.env.SMOKE_ORIGIN ?? 'http://localhost:4173';
const base = process.env.BASE_PATH ?? '/maths-battle/';
const failures = [];
const report = [];

async function get(path) {
  const url = new URL(path, origin + base);
  const res = await fetch(url);
  const body = await res.text();
  report.push(`${res.status} ${url.pathname}`);
  if (!res.ok) failures.push(`${url.pathname} returned ${res.status}`);
  if (!url.pathname.startsWith(base)) failures.push(`${url.pathname} is outside ${base}`);
  return { res, body };
}

const { body: html } = await get('');
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
for (const ref of refs) {
  if (!ref.startsWith(base)) failures.push(`index.html reference "${ref}" does not start with ${base}`);
  else await get(ref);
}

if (!html.includes('http-equiv="Content-Security-Policy"')) failures.push('no Content-Security-Policy meta tag');
// The CSP has no 'unsafe-inline' for scripts, so any inline script would be blocked at runtime.
if (/<script(?![^>]*\bsrc=)[^>]*>/.test(html)) failures.push('index.html contains an inline script');

const scripts = refs.filter((r) => r.endsWith('.js'));
const bundles = await Promise.all(scripts.map((s) => get(s).then((r) => r.body)));
if (!bundles.some((js) => js.includes(`${base}sw.js`))) {
  failures.push(`app bundle does not register the service worker at ${base}sw.js`);
}

const manifestRef = refs.find((r) => r.endsWith('.webmanifest'));
if (!manifestRef) failures.push('index.html does not link a web manifest');
else {
  const manifest = JSON.parse((await get(manifestRef)).body);
  for (const key of ['id', 'start_url', 'scope']) {
    if (manifest[key] !== base) failures.push(`manifest ${key} is "${manifest[key]}", expected "${base}"`);
  }
  const manifestUrl = new URL(manifestRef, origin);
  for (const icon of manifest.icons) await get(new URL(icon.src, manifestUrl).pathname);
  if (!manifest.icons.some((i) => i.purpose === 'maskable')) failures.push('no maskable icon');
}

const { body: sw } = await get('sw.js');
const precached = [...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]);
if (precached.length === 0) failures.push('service worker precache list is empty');
for (const entry of precached) await get(entry);
if (!/createHandlerBoundToURL\("index\.html"\)/.test(sw)) failures.push('no offline navigation fallback');

console.log(report.join('\n'));
if (failures.length) {
  console.error(`\nFAILED (${failures.length}):\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`\nPASS: ${report.length} requests, all under ${base}`);
}
