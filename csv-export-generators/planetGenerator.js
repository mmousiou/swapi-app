import { writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import planets from '../data/planets.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// go up to the project root: swapi-app/
const ROOT = path.resolve(__dirname, "..")

const OUT_DIR = path.join(ROOT, 'csv-exports')
const OUT_FILE = path.join(OUT_DIR, 'planets.csv')


let header = 'Name,Climate__c,Diameter__c,ExternalId__c,Gravity__c,OrbitalPeriod__c,Url__c,RotationPeriod__c,Population__c,Terrain__c,SurfaceWater__c'

// RFC-4180 style escape
function csvEscape(val) {
  if (val == null) return '';
  if (val === 'unknown') return '';
  const s = String(val);
  // wrap in quotes if it has comma, quote, or newline; double any quotes
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

let lines = [header];

planets.forEach((planet) => {
  const row = [
    planet.name,
    planet.climate,
    planet.diameter,
    planet.externalId,
    planet.gravity,
    planet.orbital_period,
    planet.url,
    planet.rotation_period,
    planet.population,
    planet.terrain,
    planet.surface_water,
  ].map(csvEscape).join(',');

  lines.push(row);
});

;(async () => {
  try {
    console.log('Creating Planets CSV file...');
    await writeFile(OUT_FILE, lines.join('\r\n'), 'utf8');
    console.log('🚀 Planets CSV file created successfully.');
  } catch (err) {
    console.error('💥Error creating Planets CSV file:', err);
  }
})();