
import * as fs from 'fs';
import * as path from 'path';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const rawData = fs.readFileSync(dataPath, 'utf-8');
const data = JSON.parse(rawData);

console.log('Data loaded.');

function findValue(obj: any, target: number | string, pathStr: string = '') {
  if (obj === target || String(obj) === String(target)) {
    console.log(`FOUND ${target} at: ${pathStr}`);
  }
  if (typeof obj === 'object' && obj !== null) {
    for (const key in obj) {
      findValue(obj[key], target, pathStr ? `${pathStr}.${key}` : key);
    }
  }
}

// Optimization: The file structure seems to be pageProps.initialState.masterStore...
// Let's search inside pageProps first.
findValue(data, 39046);
findValue(data, 44819);

// Also check purely string search for "39046" in raw file to be sure
if (rawData.indexOf('39046') !== -1) {
  console.log('Raw string 39046 found in file!');
} else {
  console.log('Raw string 39046 NOT found in file!');
}
