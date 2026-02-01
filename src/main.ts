
import * as path from 'path';
import { ElectionForecaster } from './forecaster';
import { DataLoader } from './loader';
import { ScenarioOptions } from './types';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const loader = new DataLoader(dataPath);
console.log('Loading Data...');
const data = loader.load();
const forecaster = new ElectionForecaster(data);

const MF_ID = '164';

// DEFAULT OPTION: 50% of rest of new voters to 2nd place
const DEFAULT_OPTS = { newVotersRestToSecondPercent: 50 };

// 0. Base
const base = forecaster.calculateSeats(data);
const baseMf = base.partyResults.find((p: any) => p.partyId === MF_ID);
const baseTotal = baseMf?.totalSeats || 0;
const baseConst = baseMf?.constituencySeats || 0;
const baseList = baseMf?.partyListSeats || 0;

function formatVal(val: number, baseVal: number): string {
  const diff = val - baseVal;
  const sign = diff >= 0 ? '+' : '';
  // Pad for alignment: "165 (+14)" is approx 10 chars
  const mainStr = String(val).padStart(3);
  const diffStr = diff !== 0 ? `(${sign}${diff})` : '';
  return `${mainStr} ${diffStr}`.padEnd(12);
}

function printResult(title: string, res: any) {
  const mf = res.partyResults.find((p: any) => p.partyId === MF_ID);
  const total = mf?.totalSeats || 0;
  const cSeats = mf?.constituencySeats || 0;
  const lSeats = mf?.partyListSeats || 0;

  const totalStr = formatVal(total, baseTotal);
  const cStr = formatVal(cSeats, baseConst);
  const lStr = formatVal(lSeats, baseList);

  console.log(`| ${title.padEnd(70)} | ${totalStr} | ${cStr} | ${lStr} |`);
}

function run(opts: ScenarioOptions) {
  return forecaster.runScenario({ ...DEFAULT_OPTS, ...opts });
}

console.log('Election 2569 Forecast - Move Forward Party (Kao Klai)');
console.log(`| Scenario                                                               | Total        | Khet         | P.List       |`);
console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);

printResult('Baseline (2566 Results)', base);

// 1. New Voter %
[60, 70, 80].forEach(p => {
  const res = run({ newVotersKaoKlaiPercent: p, newVotersCount: 1600000 });
  printResult(`1. New Voter 1.6M, MF ${p}%`, res);
});

// 2. PL
[50, 60, 70].forEach(p => {
  const res = run({ partyListToConstituencyConversion: p });
  printResult(`2. PL->Const Conversion ${p}%`, res);
});

// 3. PT->MF
[10, 15, 20].forEach(p => {
  const res = run({ pheuThaiToKaoKlaiTransfer: p });
  printResult(`3. Pheu Thai -> MF ${p}%`, res);
});

// 4. Volume
[2, 3, 4].forEach(vol => {
  const res = run({ variableNewVoterCount: vol * 1000000, newVotersKaoKlaiPercent: 60 });
  printResult(`4. New Voters ${vol}M (MF 60%)`, res);
});

// 5. Gen
[10, 20, 30].forEach(p => {
  const res = run({ generalIncreasePercent: p });
  printResult(`5. General Increase ${p}%`, res);
});

// 6. REMOVED as requested

console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);
console.log(`| Compound Scenarios (Incremental)                                       |              |              |              |`);
console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);

const opts_newVoterPct = [60, 70, 80];
const opts_pl = [50, 60, 70];
const opts_pt = [10, 15, 20];
const opts_vol = [2, 3, 4];
const opts_gen = [10, 20, 30];

let idx = 1;

for (const pct of opts_newVoterPct) {
  for (const pl of opts_pl) {
    // Level 2: New Voter % + PL
    const res2 = run({
      newVotersKaoKlaiPercent: pct,
      partyListToConstituencyConversion: pl,
      newVotersCount: 1600000 // Default 1.6M for basic calc
    });
    printResult(`${idx}. MF${pct}% PL${pl}`, res2);
    idx++;

    for (const pt of opts_pt) {
      // Level 3: + PT
      const res3 = run({
        newVotersKaoKlaiPercent: pct,
        partyListToConstituencyConversion: pl,
        pheuThaiToKaoKlaiTransfer: pt,
        newVotersCount: 1600000
      });
      printResult(`   + PT${pt}`, res3);

      for (const vol of opts_vol) {
        // Level 4: + Vol (Overrides 1.6M)
        const res4 = run({
          newVotersKaoKlaiPercent: pct,
          partyListToConstituencyConversion: pl,
          pheuThaiToKaoKlaiTransfer: pt,
          variableNewVoterCount: vol * 1000000
        });
        printResult(`      + V${vol}M`, res4);

        for (const gen of opts_gen) {
          // Level 5: + Gen
          const res5 = run({
            newVotersKaoKlaiPercent: pct,
            partyListToConstituencyConversion: pl,
            pheuThaiToKaoKlaiTransfer: pt,
            variableNewVoterCount: vol * 1000000,
            generalIncreasePercent: gen
          });
          printResult(`         + G${gen}%`, res5);
        }
      }
    }
  }
}
