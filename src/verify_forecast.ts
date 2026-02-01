
import * as path from 'path';
import { ElectionForecaster } from './forecaster';
import { DataLoader } from './loader';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const loader = new DataLoader(dataPath);
console.log('Loading data...');
const data = loader.load();
const forecaster = new ElectionForecaster(data);

console.log('Calculating Base Results...');
const baseResult = forecaster.calculateSeats(data);
const mfBase = baseResult.partyResults.find(p => p.partyId === '164');
console.log(`Base MF Seats: ${mfBase?.totalSeats} (Const: ${mfBase?.constituencySeats}, PL: ${mfBase?.partyListSeats})`);

// Test Scenario: New 1.6M voters, 60% to MF
console.log('--- Scenario 1 ---');
const res1 = forecaster.runScenario({
  newVotersCount: 1600000,
  newVotersKaoKlaiPercent: 60,
  partyListToConstituencyConversion: 0,
  pheuThaiToKaoKlaiTransfer: 0,
  generalIncreasePercent: 0
});
const mf1 = res1.partyResults.find(p => p.partyId === '164');
console.log(`Scenario 1 MF Seats: ${mf1?.totalSeats} (Const: ${mf1?.constituencySeats}, PL: ${mf1?.partyListSeats})`);

// Test General Increase
console.log('--- Scenario 5 (General Increase 10%) ---');
const res5 = forecaster.runScenario({
  newVotersCount: 0,
  newVotersKaoKlaiPercent: 0,
  partyListToConstituencyConversion: 0,
  pheuThaiToKaoKlaiTransfer: 0,
  generalIncreasePercent: 10
});
const mf5 = res5.partyResults.find(p => p.partyId === '164');
console.log(`Scenario 5 MF Seats: ${mf5?.totalSeats} (Const: ${mf5?.constituencySeats}, PL: ${mf5?.partyListSeats})`);
