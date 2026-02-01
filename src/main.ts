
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
    useConstituencyToPartyListRatio: true
  });
  printResult(`1. New Voter 1.6M, MF ${p}%`, res);
});

// 2. PL
[50, 60, 70].forEach(p => {
  const res = run({ partyListToConstituencyConversion: p });
  printResult(`2. PL->Const Conversion ${p}%`, res);
});

// 3. PT->MF
[5, 10].forEach(p => {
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
[5].forEach(p => {
  const res = run({ generalIncreasePercent: p });
  printResult(`5. General Increase ${p}%`, res);
});

console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);
console.log(`| Compound Scenarios (Complete Tree)                                     |              |              |              |`);
console.log(`|------------------------------------------------------------------------|--------------|--------------|--------------|`);

// COMPOUND GENERATION (Full Combinatorial Tree)

// Sets (0 or specific values)
// Sets (0 or specific values)
const opts_mf = [60, 70, 80];
const opts_pl = [50, 60, 70, 0];
const opts_pt = [5, 10, 0];
const opts_vol = [2, 3, 0];
const opts_gen = [5, 0];

let idx = 1;

interface TreeItem {
  label: string;
  opts: ScenarioOptions;
}

for (const mf of opts_mf) {
  let prevActive: string[] = [];

  // Implicit Root Params
  const rootOpts: ScenarioOptions = {
    newVotersKaoKlaiPercent: mf,
    newVotersCount: 1600000,
    useConstituencyToPartyListRatio: true
  };
  const mfLabel = `${idx}. MF${mf}%`;
  idx++;

  for (const pl of opts_pl) {
    for (const pt of opts_pt) {
      for (const vol of opts_vol) {
        for (const gen of opts_gen) {

          // Construct current path with incremental options
          const currentPath: TreeItem[] = [];

          // 1. Root
          currentPath.push({ label: mfLabel, opts: { ...rootOpts } });
          let runningOpts = { ...rootOpts };

          // 2. PL
          if (pl > 0) {
            runningOpts = { ...runningOpts, partyListToConstituencyConversion: pl };
            currentPath.push({ label: `+ PL${pl}`, opts: { ...runningOpts } });
          }

          // 3. PT
          if (pt > 0) {
            runningOpts = { ...runningOpts, pheuThaiToKaoKlaiTransfer: pt };
            currentPath.push({ label: `+ PT${pt}`, opts: { ...runningOpts } });
          }

          // 4. Vol
          if (vol > 0) {
            runningOpts = { ...runningOpts, variableNewVoterCount: vol * 1000000 };
            currentPath.push({ label: `+ V${vol}M`, opts: { ...runningOpts } });
          }

          // 5. Gen
          if (gen > 0) {
            runningOpts = { ...runningOpts, generalIncreasePercent: gen };
            currentPath.push({ label: `+ G${gen}%`, opts: { ...runningOpts } });
          }

          // Compare with prevActive (labels only) to find divergence
          const currentLabels = currentPath.map(i => i.label);

          let diffIndex = 0;
          while (diffIndex < currentLabels.length && diffIndex < prevActive.length && currentLabels[diffIndex] === prevActive[diffIndex]) {
            diffIndex++;
          }

          // Print new branches
          for (let i = diffIndex; i < currentPath.length; i++) {
            const item = currentPath[i];
            const indent = '   '.repeat(i);
            const res = run(item.opts); // Run specific scenario for this node
            printResult(`${indent}${item.label}`, res);
          }

          prevActive = currentLabels;
        }
      }
    }
  }
}
