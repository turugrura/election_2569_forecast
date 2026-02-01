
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
  const merged = { ...DEFAULT_OPTS, ...opts };
  // Fallback if Volume is set but MF% is empty
  if (merged.variableNewVoterCount && !merged.newVotersKaoKlaiPercent) {
    merged.newVotersKaoKlaiPercent = 60;
  }
  return forecaster.runScenario(merged);
}

console.log('Election 2569 Forecast - Move Forward Party (Kao Klai)');
console.log(`| Scenario                                                               | Total        | Khet         | P.List       |`);
console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);

printResult('Baseline (2566 Results)', base);

console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);
console.log(`| Individual Scenarios                                                   |              |              |              |`);
console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);

// 1. New Voter %
[60, 70, 80].forEach(p => {
  const res = run({
    newVotersKaoKlaiPercent: p,
    newVotersCount: 1600000,
    useConstituencyToPartyListRatio: true // ENABLED NEW LOGIC
  });
  printResult(`1. New Voter 1.6M, MF ${p}%`, res);
});

// 2. PL
[50, 60, 70].forEach(p => {
  const res = run({ partyListToConstituencyConversion: p });
  printResult(`2. PL->Const Conversion ${p}%`, res);
});

// 3. PT->MF
[5, 10, 15].forEach(p => {
  const res = run({ pheuThaiToKaoKlaiTransfer: p });
  printResult(`3. Pheu Thai -> MF ${p}%`, res);
});

// 4. Volume
[2, 3].forEach(vol => {
  const res = run({
    variableNewVoterCount: vol * 1000000,
    newVotersKaoKlaiPercent: 60,
    useConstituencyToPartyListRatio: true
  });
  printResult(`4. New Voters ${vol}M (MF 60%)`, res);
});

// 5. Gen
[5, 10].forEach(p => {
  const res = run({ generalIncreasePercent: p });
  printResult(`5. General Increase ${p}%`, res);
});

console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);
console.log(`| Compound Scenarios (Incremental Tree)                                  |              |              |              |`);
console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);

// COMPOUND GENERATION (Tree Structure)

// Options
const opts_nv = [60, 70, 80];
const opts_pl = [50, 60, 70];
const opts_pt = [5, 10, 15];
const opts_vol = [2, 3];
const opts_gen = [5, 10];

let idx = 1;

for (const nv of opts_nv) {
  for (const pl of opts_pl) {

    // Level 1: Base (MF% + PL)
    const opts1 = {
      newVotersKaoKlaiPercent: nv,
      partyListToConstituencyConversion: pl,
      newVotersCount: 1600000,
      useConstituencyToPartyListRatio: true
    };
    const res1 = run(opts1);
    printResult(`${idx}. MF${nv}% PL${pl}`, res1);
    idx++;

    // Level 2: + PT
    for (const pt of opts_pt) {
      const opts2 = { ...opts1, pheuThaiToKaoKlaiTransfer: pt };
      const res2 = run(opts2);
      printResult(`   + PT${pt}`, res2);

      // Level 3: + Volume (Independent Branch from PT)
      for (const vol of opts_vol) {
        const opts3 = { ...opts2, variableNewVoterCount: vol * 1000000 };
        const res3 = run(opts3);
        printResult(`      + V${vol}M`, res3);

        // Level 4: + Gen (Nested under Volume)
        for (const gen of opts_gen) {
          const opts4 = { ...opts3, generalIncreasePercent: gen };
          const res4 = run(opts4);
          printResult(`         + G${gen}%`, res4);
        }
      }

      // Level 3b: + Gen (Directly under PT, without V)
      // Note: The user's snippet in 450 implies:
      // | 1. ...
      // |    + PT
      // |       + V2M
      // |          + G10
      // |       + V3M...
      // It does NOT explicitly show + G10 directly under PT without V.
      // However, "compound scenarios should have all compound posiblility".
      // If I skip this, I miss (Base + PT + Gen).
      // But the tree format usually implies a specific drill-down path.
      // Formatting constraints make showing ALL combinations as a tree tricky without duplication.
      // E.g.
      // Parent
      //   + Child A
      //      + Grandchild X
      //   + Child B
      //      + Grandchild X (Duplication of X logic?) No, X logic combines with B.
      //   + Grandchild X (Directly under Parent?)

      // If I add +G directly under PT, it looks like a sibling of Volume.
      // |    + PT10
      // |       + V2M
      // |       + G5%  <-- This means PT10 + G5% (no V)

      for (const gen of opts_gen) {
        const optsGenOnly = { ...opts2, generalIncreasePercent: gen };
        const resGenOnly = run(optsGenOnly);
        printResult(`      + G${gen}%`, resGenOnly);
      }
    }
  }
}
