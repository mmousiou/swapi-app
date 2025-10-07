import { writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import species from '../data/species.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// go up to the project root: swapi-app/
const ROOT = path.resolve(__dirname, "..")

const OUT_DIR = path.join(ROOT, 'csv-exports')
const OUT_FILE = path.join(OUT_DIR, 'species.csv')

// ⚡ Homeworld is a lookup, we have to insert the Hubs / Planets first
let header = 'Name,ExternalId__c,Classification__c,Designation__c,AverageHeight__c,SkinColors__c,HairColors__c,EyeColors__c,AverageLifespan__c,Language__c,Homeworld__r:Hub__c:ExternalId__c,Url__c';

// RFC-4180 style escape
function csvEscape(val) {
  const s = String(val);
  // wrap in quotes if it has comma, quote, or newline; double any quotes
  return /[',\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

let lines = [header];

const generateExternalId = (url) => url?.split('/').filter(Boolean).slice(-2).join('_') ?? '';

species.forEach((sp) => {
  const row = [
    sp.name,
    sp.externalId,
    sp.classification,
    sp.designation,
    (isNaN(sp.average_height) || !sp.average_height) ? '' : sp.average_height,
    sp.skin_colors,
    sp.hair_colors,
    sp.eye_colors,
    (isNaN(sp.average_lifespan) || !sp.average_lifespan) ? '' : sp.average_lifespan,
    sp.language,
    generateExternalId(sp.homeworld),
    sp.url
  ].map(csvEscape).join(',');

  lines.push(row);
});

;(async () => {
  try {
    console.log('Creating Species CSV file...');
    await writeFile(OUT_FILE, lines.join('\r\n'), 'utf8');
    console.log('💫 Species CSV file created successfully.');
  } catch (err) {
    console.error('💥Error creating Species CSV file:', err);
  }
})();