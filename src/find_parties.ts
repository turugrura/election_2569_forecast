
import * as path from 'path';
import { DataLoader } from './loader';

const dataPath = path.join(__dirname, '../election_result_2566.json');
const loader = new DataLoader(dataPath);
const data = loader.load();

const pt = data.parties.find(p => p.name.includes('เพื่อไทย'));
const mfp = data.parties.find(p => p.name.includes('ก้าวไกล'));

if (pt) console.log(`Pheu Thai ID: ${pt.id}`);
if (mfp) console.log(`Move Forward ID: ${mfp.id}`);
