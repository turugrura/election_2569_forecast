
import * as path from 'path';
import { DataLoader } from './loader';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const loader = new DataLoader(dataPath);

console.log('Loading data...');
const data = loader.load();

console.log(`Loaded ${data.parties.length} parties.`);
console.log(`Loaded ${data.zones.length} zones.`);

// Verify specific data points from user request
// เขตแก่น เขต 1 คือ "นายวีรนันท์", เบอร์ 4, ได้ คะแนนสสเขต 39046 คะแนน, สสบัญชีรายชื่อ 44819 คะแนน
// Note: User said "เขตแก่น" probably means "Khon Kaen"? "ขอนแก่น".
// Or "Khet Kaen"?
// Let's search for "วีรนันท์"
let found = false;
for (const zone of data.zones) {
  const c = zone.candidates.find(c => c.no === 4 && zone.zoneNo === 1 && zone.provinceId === "38"); // Search by No 4 in CM Zone 1
  if (c) {
    console.log(`Found Weeranan in Zone ID ${zone.id} (Province ID ${zone.provinceId}, ZoneNo ${zone.zoneNo})`);
    console.log(`Candidate Score: ${c.scoreConstituency}`);

    // Find Party List score for Move Forward (Party ID 164?)
    // We need to know specific party.
    // User said Weeranan is No 4.
    console.log(`Candidate Party ID: ${c.partyId}`);

    // Find Party List score for this party in this zone
    const pl = zone.partyScores.find(p => p.partyId === c.partyId);
    console.log(`Party List Score for Party ${c.partyId}: ${pl?.score}`);

    found = true;
    break;
  }
}

if (!found) {
  console.log('Weeranan not found!');
} 
