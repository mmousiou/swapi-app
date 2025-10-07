import { writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import people from '../data/people.js'
import speciesDB from '../data/species.js'
import starshipsDB from '../data/starships.js'
import vehiclesDB from '../data/vehicles.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// go up to the project root: swapi-app/
const ROOT = path.resolve(__dirname, "..")

const OUT_DIR = path.join(ROOT, 'csv-exports')
const OUT_FILE = path.join(OUT_DIR, 'lifeForms.csv')

// ⚡ Homeworld is a lookup, we have to insert the Hubs / Planets first
let header = 'Name,ExternalId__c,Gender__c,BirthYear__c,Height__c,SkinColor__c,HairColor__c,EyeColor__c,Mass__c,Homeworld__r:Hub__c:ExternalId__c,Url__c, SpeciesIds__c, SpeciesNames__c, CraftsPiloted__c, CraftsPilotedDisplayed__c';

// RFC-4180 style escape
function csvEscape(val) {
  const s = String(val);
  // wrap in quotes if it has comma, quote, or newline; double any quotes
  return /[',\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

let lines = [header];

const generateExternalId = (url) => url?.split('/').filter(Boolean).slice(-2).join('_') ?? '';

people.forEach((p) => {
  const starships = p.starships?.length ? p.starships.map(s => generateExternalId(s)) : []
  const starshipNames = starships.map(s => {
    const starship = starshipsDB.find(st => st.externalId === s)
    return starship ? starship.name : ''
  })
  const vehicles = p.vehicles?.length ? p.vehicles.map(s => generateExternalId(s)) : []
  const vehicleNames = vehicles.map(s => {
    const vehicle = vehiclesDB.find(v => v.externalId === s)
    return vehicle ? vehicle.name : ''
  })  
  const species = p.species?.length ? p.species.map(s => generateExternalId(s)) : []
  const speciesNames = species.map(s => {
    const sp = speciesDB.find(sp => sp.externalId === s)
    return sp ? sp.name : ''
  })

  const row = [
    p.name,
    p.externalId,
    p.gender,
    p.birth_year,
    (isNaN(p.height) || !p.height) ? '' : p.height,
    p.skin_color,
    p.hair_color,
    p.eye_color,
    (isNaN(p.mass) || !p.mass) ? '' : p.mass,
    generateExternalId(p.homeworld),
    p.url,
    species.join(';'),
    speciesNames.join(', '),
    [...starships, ...vehicles].join(';'),
    [...starshipNames, ...vehicleNames].join(', ')
  ].map(csvEscape).join(',');

  lines.push(row);
});

;(async () => {
  try {
    console.log('Creating Life Forms CSV file...');
    await writeFile(OUT_FILE, lines.join('\r\n'), 'utf8');
    console.log('💫 Life Forms CSV file created successfully.');
  } catch (err) {
    console.error('💥Error creating Life Forms CSV file:', err);
  }
})();