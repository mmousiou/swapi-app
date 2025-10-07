import { writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import starships from '../data/starships.js'
import vehicles from '../data/vehicles.js' 

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// go up to the project root: swapi-app/
const ROOT = path.resolve(__dirname, "..")

const OUT_DIR = path.join(ROOT, 'csv-exports')
const OUT_FILE = path.join(OUT_DIR, 'crafts.csv')

// ✅ no extra space before SurfaceWater__c
let header = 'Name,ExternalId__c,Type__c,Model__c,CraftClass__c,Length__c,Manufacturer__c,CostInCredits__c,CrewCapacity__c,PassengerCapacity__c,MaxAtmosphericSpeed__c,CargoCapacity__c,Consumables__c,HyperdriveRating__c,MGLT__c,Url__c'

// RFC-4180 style escape
function csvEscape(val) {
  const s = String(val)
  // wrap in quotes if it has comma, quote, or newline double any quotes
  return /[',\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

let lines = [header]

// CR90 corvette has error in CrewCapacity__c, Star Destroyer has error in Length__c
starships.filter((starship) => !['Death Star', 'Star Destroyer', 'CR90 corvette', 'Executor'].includes(starship.name)).forEach((starship) => {
  const row = [
    starship.name,
    starship.externalId,
    'Starship',
    starship.model,
    starship.starship_class,
    (isNaN(starship.length) || !starship.length) ? '' : starship.length,
    starship.manufacturer,
    (isNaN(starship.cost_in_credits) || !starship.cost_in_credits) ? '' : starship.cost_in_credits,
    (isNaN(starship.crew) || !starship.crew) ? '' : starship.crew,
    (isNaN(starship.passengers) || !starship.passengers) ? '' : starship.passengers,
    (isNaN(starship.max_atmosphering_speed) || !starship.max_atmosphering_speed) ? '' : starship.max_atmosphering_speed,
    (isNaN(starship.cargo_capacity) || !starship.cargo_capacity) ? '' : starship.cargo_capacity,
    starship.consumables,
    starship.hyperdrive_rating,
    starship.MGLT,
    starship.url
  ].map(csvEscape).join(',')

  lines.push(row)
})

vehicles.forEach((vehicle) => {
  const row = [
    vehicle.name,
    vehicle.externalId,
    'Vehicle',
    vehicle.model,
    vehicle.vehicle_class,
    (isNaN(vehicle.length) || !vehicle.length) ? '' : vehicle.length,
    vehicle.manufacturer,
    (isNaN(vehicle.cost_in_credits) || !vehicle.cost_in_credits) ? '' : vehicle.cost_in_credits,
    (isNaN(vehicle.crew) || !vehicle.crew) ? '' : vehicle.crew,
    (isNaN(vehicle.passengers) || !vehicle.passengers) ? '' : vehicle.passengers,
    (isNaN(vehicle.max_atmosphering_speed) || !vehicle.max_atmosphering_speed) ? '' : vehicle.max_atmosphering_speed,
    (isNaN(vehicle.cargo_capacity) || !vehicle.cargo_capacity) ? '' : vehicle.cargo_capacity,
    vehicle.consumables,
    '',
    '',
    vehicle.url
  ].map(csvEscape).join(',')

  lines.push(row)
})

;(async () => {
  try {
    console.log('Creating Crafts CSV file...')
    await writeFile(OUT_FILE, lines.join('\r\n'), 'utf8')
    console.log('🚀 Crafts CSV file created successfully.')
  } catch (err) {
    console.error('💥Error creating Crafts CSV file:', err)
  }
})()