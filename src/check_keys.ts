
import * as fs from 'fs';
import * as path from 'path';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
const score = rawData.pageProps.initialState.scoreStore;
const zScore = score.zoneScore['330'];

if (zScore && zScore.candidatesZoneScore.length > 0) {
  console.log('Candidate Score Sample:', JSON.stringify(zScore.candidatesZoneScore[0]));
}

if (zScore && zScore.partiesZoneScore.length > 0) {
  console.log('Party Score Sample:', JSON.stringify(zScore.partiesZoneScore[0]));
}
