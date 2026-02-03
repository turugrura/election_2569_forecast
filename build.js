const esbuild = require('esbuild');
const fs = require('fs');

// Transform election data (same logic as DataLoader)
function loadElectionData() {
    console.log('Loading election data...');
    const rawData = JSON.parse(fs.readFileSync('./election_result_2566.json', 'utf8'));
    
    const masterStore = rawData.pageProps.initialState.masterStore;
    const scoreStore = rawData.pageProps.initialState.scoreStore;
    
    const candidatesRaw = Object.values(masterStore.candidates);
    const zonesRaw = Object.values(masterStore.zones);
    const zonesScoreMap = scoreStore.zoneScore;
    
    // Transform parties
    const parties = Object.entries(masterStore.parties).map(([key, p]) => ({
        id: key,
        code: p.partyCode,
        name: p.partyName,
        no: p.partyNo
    }));
    
    // Transform zones
    const zones = zonesRaw.map(zoneMeta => {
        const zId = String(zoneMeta.zoneId);
        const zScore = zonesScoreMap[zId];
        
        if (!zScore) return null;
        
        // Process candidates in this zone
        const zoneCandidates = candidatesRaw
            .filter(c => String(c.zone) === zId)
            .map(c => {
                const cScoreObj = zScore.candidatesZoneScore.find(s => String(s.candidateId) === String(c.candidateId));
                return {
                    id: String(c.candidateId),
                    no: c.candidateNo,
                    partyId: String(c.party),
                    zoneId: zId,
                    scoreConstituency: cScoreObj ? cScoreObj.totalVotes : 0
                };
            });
        
        // Process party list scores
        const partyScores = zScore.partiesZoneScore.map(ps => ({
            partyId: String(ps.partyId),
            score: ps.totalVotes
        }));
        
        const totalC = zoneCandidates.reduce((sum, c) => sum + c.scoreConstituency, 0);
        const totalPL = partyScores.reduce((sum, p) => sum + p.score, 0);
        
        return {
            id: zId,
            provinceId: String(zoneMeta.provinceId),
            zoneNo: zoneMeta.zoneNo,
            candidates: zoneCandidates,
            partyScores: partyScores,
            totalVotesConstituency: totalC,
            totalVotesPartyList: totalPL
        };
    }).filter(z => z !== null);
    
    console.log(`Loaded ${zones.length} zones, ${parties.length} parties`);
    
    return { parties, zones };
}

async function build() {
    console.log('Building browser bundle...');
    
    // Load election data
    const electionData = loadElectionData();
    
    // Create standalone data.js file that sets window.ELECTION_DATA
    const dataJs = `// Auto-generated election data
window.ELECTION_DATA = ${JSON.stringify(electionData)};
console.log('Election data loaded:', window.ELECTION_DATA.zones.length, 'zones');
`;
    
    fs.writeFileSync('./public/data.js', dataJs, 'utf8');
    console.log('✓ Created data.js');
    
    // Load raw JSON for regions/provinces metadata
    const rawData = JSON.parse(fs.readFileSync('./election_result_2566.json', 'utf8'));
    const minimalData = {
        pageProps: {
            initialState: {
                masterStore: {
                    regions: rawData.pageProps.initialState.masterStore.regions,
                    provinces: rawData.pageProps.initialState.masterStore.provinces
                }
            }
        }
    };
    
    // Bundle TypeScript to JavaScript WITHOUT embedded data
    await esbuild.build({
        entryPoints: ['src/browser.ts'],
        bundle: true,
        outfile: 'public/bundle.js',
        format: 'iife',
        platform: 'browser',
        target: 'es2020'
    });
    
    console.log('✓ Bundle created: public/bundle.js');
    
    // Inject regions/provinces JSON data into HTML
    let html = fs.readFileSync('./public/index.html', 'utf8');
    html = html.replace(
        '<!-- This will be populated by build script -->',
        JSON.stringify(minimalData)
    );
    fs.writeFileSync('./public/index.html', html, 'utf8');
    
    console.log('✓ JSON data injected into index.html');

    // Sync to docs for GitHub Pages
    if (!fs.existsSync('./docs')) fs.mkdirSync('./docs');
    const filesToSync = fs.readdirSync('./public');
    filesToSync.forEach(file => {
        fs.copyFileSync(`./public/${file}`, `./docs/${file}`);
    });
    console.log('✓ Synced /public to /docs for deployment');

    console.log('\n✓ Build complete! Open public/index.html in a browser.');
}

build().catch(err => {
    console.error('Build failed:', err);
    process.exit(1);
});
