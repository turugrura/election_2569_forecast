
import * as fs from 'fs';
import * as path from 'path';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

const master = rawData.pageProps.initialState.masterStore;
const score = rawData.pageProps.initialState.scoreStore;

console.log('--- Parties ---');
// Check Party 164
const p164 = master.parties['164'];
console.log('Party 164:', p164);

// Check Candidate Weeranan
const candidates = Object.values(master.candidates) as any[];
const weeranan = candidates.find(c => c.fullName.includes('วีรนันท์'));
console.log('Weeranan:', weeranan);

if (weeranan) {
  const zoneId = String(weeranan.zone);
  console.log(`Zone ID: ${zoneId}`);

  // Check Zone Raw
  const zScore = score.zoneScore[zoneId];
  console.log('Zone Score Raw Keys:', Object.keys(zScore || {}));

  if (zScore) {
    // Check Candidate Score
    const cScores = zScore.candidatesZoneScore;
    console.log('Candidate Scores Sample:', cScores.slice(0, 3));
    const myScore = cScores.find((s: any) => s.candidateNo === weeranan.candidateNo);
    console.log(`Matching Candidate No: ${weeranan.candidateNo} (Type: ${typeof weeranan.candidateNo})`);
    console.log('Found Score Object:', myScore);

    // Check Party Score
    const pScores = zScore.partiesZoneScore;
    const myPartyScore = pScores.find((s: any) => s.partyNo === p164.partyNo);
    console.log(`Matching Party No: ${p164.partyNo} (Type: ${typeof p164.partyNo})`);
    console.log('Found Party Score Object:', myPartyScore);
  }
}
