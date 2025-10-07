/** 
 * @author: mmousiou@gmail.com
 * @description Fetches all Star Wars resources from SWAPI (https://swapi.dev) and saves them as JSON files in /data.
 * @use:
 *   * node index.js --all or npm start
 *   * node index.js people planets
 *   * node index.js --force --all or npm run force-start
 *   * node index.js --force species vehicles ==> forces refresh of species and vehicles
 */

import { mkdir, writeFile, readFile, access } from "fs/promises"
import { constants as FS } from "fs"
// In ES Modules, you don’t get __filename and __dirname (which you normally get in CommonJS).
// To recreate them, we use fileURLToPath(import.meta.url)
import path from "path"
import { fileURLToPath } from "url"

const __filename = fileURLToPath(import.meta.url) // absolute path of the current file (index.js)
const __dirname = path.dirname(__filename) // absolute path of the current directory
const DATA_DIR = path.join(__dirname, "data")
const SWAPI_URL = "https://swapi.dev/api/"
const DEFAULT_RESOURCES = ["people", "planets", "starships", "vehicles", "species", "films"]

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function fileExists(path) {
  try {
    await access(path, FS.F_OK) // FS.F_OK: file is visible to the calling process
    return true
  } catch {
    return false
  }
}

async function fetchWithRetry(url, { retries = 5, backoffMs = 500 } = {}) {
  let attempt = 0
  let lastErr
  while (attempt <= retries) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "swapi-app/1.0" } })
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`)
      return res
    } catch (err) {
      lastErr = err
      const wait = backoffMs * Math.pow(2, attempt) // exponential backoff
      const jitter = wait * (0.8 + Math.random() * 0.4) // 80-120% jitter
      // If this was not the last attempt, wait a bit before retrying
      if (attempt < retries) {
        console.warn(`[retry ${attempt + 1}/${retries}] ${err.message}. Waiting ${Math.round(jitter)}ms…`)
        await sleep(jitter)
      }
      attempt++
    }
  }
  throw lastErr
}

async function fetchAllPages(resource, politeDelayMs = 150) {
  let url = `${SWAPI_URL}${resource}/`
  let all = []
  while (url) {
    const res = await fetchWithRetry(url)
    const page = await res.json()
    if (!page || !Array.isArray(page.results)) {
      throw new Error(`Unexpected payload for ${resource}: ${JSON.stringify(page).slice(0, 200)}…`)
    }
    all = all.concat(page.results)
    url = page.next 
    if (url) await sleep(politeDelayMs)
  }
  return all
}

async function loadExisting(resource) {
  const fp = path.join(DATA_DIR, `${resource}.json`)
  if (!(await fileExists(fp))) return null
  const raw = await readFile(fp, "utf8")
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

async function snapshotResource(resource, { force = false } = {}) {
  await mkdir(DATA_DIR, { recursive: true })
  const outJSON = path.join(DATA_DIR, `${resource}.json`)
  const outJs = path.join(DATA_DIR, `${resource}.js`)

  if (!force) {
    const existing = await loadExisting(resource)
    if (existing) {
      console.log(`• ${resource}: found existing cache (${existing.length} records). Use --force to refresh.`)
      return
    }
  }

  console.log(`⬇️  Fetching "${resource}"…`)
  const data = await fetchAllPages(resource)
  // add externalId to all items
  const enriched = data.map(item => ({
    ...item,
    externalId: item.url.split('/').filter(Boolean).slice(-2).join('_') // e.g. "people/1/" → "people_1"
  }))
  // 1) JSON cache (used by loadExisting)
  await writeFile(outJSON, JSON.stringify(enriched, null, 2), "utf8");

  if (['people', 'planets', 'starships', 'vehicles', 'species'].includes(resource)) {
    // 2) JS module (used by csv-export-generators)
    const varName = `${resource}`;
    const jsLines = [
      `/* Auto-generated from ${resource}.json. Do not edit by hand. */`,
      `const ${varName} = ${JSON.stringify(enriched, null, 2)};`,
      ``,
      `export default ${varName};`,
      `` // final newline at EOF
    ]
    await writeFile(outJs, jsLines.join('\n'), "utf8");
  }
  // 
  console.log(`✔️ Saved ${enriched.length} ${resource} ➡️ ${outJSON}`);
}

function parseArgs(argv) {
  const args = new Set(argv.slice(2));   // CLI args after `node index.js`
  const force = args.has("--force");
  const wantAll = args.has("--all");
  const resources = wantAll
    ? DEFAULT_RESOURCES
    : [...args].filter(a => !a.startsWith("--"));
  return { force, resources: resources.length ? resources : DEFAULT_RESOURCES };
}

;(async () => {
  try {
    const { force, resources } = parseArgs(process.argv);
    for (const r of resources) {
      try {
        await snapshotResource(r, { force });
      } catch (e) {
        console.error(`❌ ${r} failed:`, e.message);
      }
    }
    console.log("Done.");
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();


