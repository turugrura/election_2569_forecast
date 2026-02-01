
import * as fs from 'fs';
import * as path from 'path';

const dataPath = path.join(__dirname, '../election_result_2566.json');

try {
  console.log('Reading file...');
  const rawData = fs.readFileSync(dataPath, 'utf-8');
  console.log('Parsing JSON...');
  const data = JSON.parse(rawData);

  const masterStore = data.pageProps?.initialState?.masterStore;
  if (masterStore) {
    console.log('masterStore keys:', Object.keys(masterStore));

    // Check for candidates
    if (masterStore.candidates) {
      console.log('Found candidates key!');
      const candidates = Object.values(masterStore.candidates) as any[];
      console.log('Number of candidates:', candidates.length);
      console.log('Sample candidate:', JSON.stringify(candidates[0], null, 2));

      // Search for Weeranan
      const weeranan = candidates.find((c: any) => JSON.stringify(c).includes('วีรนันท์') || c.id === 'วีรนันท์');
      if (weeranan) {
        console.log('Found Weeranan:', weeranan);
      }
    } else {
      console.log('No candidates key found directly in masterStore.');
    }

    // Check for zone stats or results
    // Let's look for the score 39046
    console.log('Searching for 39046 in the entire object...');
    const searchRecursive = (obj: any, path: string = ''): void => {
      if (typeof obj !== 'object' || obj === null) {
        if (String(obj).includes('39046')) {
          console.log(`Found 39046 at: ${path} = ${obj}`);
        }
        return;
      }
      for (const key in obj) {
        searchRecursive(obj[key], path ? `${path}.${key}` : key);
      }
    };
    // Limit search depth or scope if possible, but for now specific search might be slow on full object.
    // Let's just search top level keys of masterStore deeply.
    for (const key of Object.keys(masterStore)) {
      // Recursive search on each top key to see where it hides
      // We might not want to recurse too deep if it's huge.
      // Let's just inspect the first item of each collection
      if (typeof masterStore[key] === 'object') {
        const keys = Object.keys(masterStore[key]);
        if (keys.length > 0) {
          console.log(`Sample item in ${key}:`, JSON.stringify(masterStore[key][keys[0]], null, 2).slice(0, 200));
        }
      }
    }
  } else {
    console.log('Structure is different than expected.');
    console.log('Top keys:', Object.keys(data));
  }

} catch (e) {
  console.error(e);
}
