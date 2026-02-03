// Frontend JavaScript for Election Forecast UI

// Global state
let forecastResult = null;
let regions = {};
let provinces = {};
let baselineResult = null;
let isAllCollapsed = true;
let collapsedProvinceIds = new Set();

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, waiting for forecaster...');
    
    // Check if forecaster is already ready
    if (typeof window.runForecast === 'function') {
        console.log('Forecaster already ready, initializing immediately...');
        initializeUI();
    } else {
        console.log('Forecaster not ready yet, waiting for event...');
        // Wait for forecaster to be ready
        window.addEventListener('forecasterReady', initializeUI);
    }
});

function initializeUI() {
    console.log('Initializing Election Forecast UI...');
    
    // Check if runForecast is available
    if (typeof window.runForecast !== 'function') {
        console.error('ERROR: window.runForecast is not defined! Bundle may not have loaded.');
        document.getElementById('summaryCards').innerHTML = '<div style="color:red; padding:20px;">Error: Forecast engine not loaded. Please check browser console.</div>';
        return;
    }
    
    // Extract regions and provinces from raw data
    try {
        const rawDataEl = document.getElementById('rawData');
        if (!rawDataEl || !rawDataEl.textContent) {
            throw new Error('rawData element not found or empty');
        }
        const rawData = JSON.parse(rawDataEl.textContent);
        regions = rawData.pageProps.initialState.masterStore.regions;
        provinces = rawData.pageProps.initialState.masterStore.provinces;
        console.log(`Loaded ${Object.keys(regions).length} regions, ${Object.keys(provinces).length} provinces`);
        
        // Initially collapse all
        Object.keys(provinces).forEach(id => collapsedProvinceIds.add(String(id)));
    } catch (err) {
        console.error('Error loading region/province data:', err);
        document.getElementById('summaryCards').innerHTML = '<div style="color:red; padding:20px;">Error loading metadata: ' + err.message + '</div>';
        return;
    }
    
    // Run baseline
    try {
        console.log('Running baseline forecast...');
        baselineResult = window.runForecast({});
        if (!baselineResult) {
            throw new Error('Forecast returned undefined');
        }
        console.log('Baseline result:', baselineResult);
    } catch (err) {
        console.error('Error running baseline forecast:', err);
        document.getElementById('summaryCards').innerHTML = '<div style="color:red; padding:20px;">Error running forecast: ' + err.message + '</div>';
        return;
    }
    
    // Attach event listeners
    document.getElementById('forecastBtn').addEventListener('click', handleRunForecast);
    document.getElementById('toggleAllBtn').addEventListener('click', toggleAllProvinces);
    
    // Initial display
    displayResults(baselineResult, baselineResult);
}

function getRadioValue(name) {
    const radios = document.getElementsByName(name);
    for (let r of radios) {
        if (r.checked) return r.value;
    }
    return null;
}

function handleRunForecast() {
    console.log('Run Forecast button clicked!');
    const btn = document.getElementById('forecastBtn');
    btn.disabled = true;
    btn.textContent = 'Calculating...';
    
    // Get scenario options from radio groups
    const plVal = parseInt(getRadioValue('plConversion'));
    const ptVal = parseInt(getRadioValue('ptTransfer'));
    const genVal = parseInt(getRadioValue('generalIncrease'));
    
    const options = {
        newVotersKaoKlaiPercent: parseInt(getRadioValue('newVoterPercent')),
        variableNewVoterCount: parseInt(getRadioValue('newVoterCount')),
        useConstituencyToPartyListRatio: true
    };
    
    // Only add optional parameters if they're > 0
    if (plVal > 0) options.partyListToConstituencyConversion = plVal;
    if (ptVal > 0) options.pheuThaiToKaoKlaiTransfer = ptVal;
    if (genVal > 0) options.generalIncreasePercent = genVal;
    
    console.log('Running forecast engine with options:', options);
    
    // Run forecast
    setTimeout(() => {
        try {
            forecastResult = window.runForecast(options);
            console.log('Forecast result from engine:', forecastResult);
            if (!forecastResult) {
                throw new Error('Forecast engine returned null or undefined');
            }
            displayResults(forecastResult, baselineResult);
        } catch (err) {
            console.error('Error in handleRunForecast:', err);
            alert('Error running forecast: ' + err.message);
        }
        
        btn.disabled = false;
        btn.textContent = 'Run Forecast';
    }, 100);
}

function toggleAllProvinces() {
    isAllCollapsed = !isAllCollapsed;
    const btn = document.getElementById('toggleAllBtn');
    btn.textContent = isAllCollapsed ? 'Expand All' : 'Collapse All';
    
    if (isAllCollapsed) {
        Object.keys(provinces).forEach(id => collapsedProvinceIds.add(String(id)));
    } else {
        collapsedProvinceIds.clear();
    }
    
    // Update existing elements instead of full re-render for better perf and feel
    const currentProvinces = document.querySelectorAll('.province');
    currentProvinces.forEach(p => {
        const id = p.getAttribute('data-id');
        if (isAllCollapsed) {
            p.classList.add('collapsed');
        } else {
            p.classList.remove('collapsed');
        }
    });
}

function displayResults(result, baseline) {
    displaySummary(result, baseline);
    displayRegionalResults(result, baseline);
}

function displaySummary(result, baseline) {
    const mfResult = result.partyResults.find(p => p.partyId === window.MF_ID);
    const mfBaseline = baseline.partyResults.find(p => p.partyId === window.MF_ID);
    
    const totalDiff = mfResult.totalSeats - mfBaseline.totalSeats;
    const constDiff = mfResult.constituencySeats - mfBaseline.constituencySeats;
    const plDiff = mfResult.partyListSeats - mfBaseline.partyListSeats;
    
    const constVotes = Math.round(mfResult.totalConstituencyVotes);
    const constVotesBase = Math.round(mfBaseline.totalConstituencyVotes);
    const constVotesDiff = constVotes - constVotesBase;
    
    const plVotes = Math.round(mfResult.totalPartyListVotes);
    const plVotesBase = Math.round(mfBaseline.totalPartyListVotes);
    const plVotesDiff = plVotes - plVotesBase;
    
    const totalVotes = plVotes;
    const totalVotesBase = plVotesBase;
    const totalVotesDiff = totalVotes - totalVotesBase;

    const summaryHTML = `
        <div class="summary-card">
            <h3>Total Seats</h3>
            <div class="value">
                ${mfResult.totalSeats} 
                <span class="diff">${totalDiff >= 0 ? '+' : ''}${totalDiff}</span>
            </div>
            <div class="vote-info">
                Total Votes: ${totalVotes.toLocaleString()}
                <span class="vote-diff">(${totalVotesDiff >= 0 ? '+' : ''}${totalVotesDiff.toLocaleString()})</span>
            </div>
        </div>
        <div class="summary-card">
            <h3>Constituency Seats</h3>
            <div class="value">
                ${mfResult.constituencySeats} 
                <span class="diff">${constDiff >= 0 ? '+' : ''}${constDiff}</span>
            </div>
            <div class="vote-info">
                Votes: ${constVotes.toLocaleString()}
                <span class="vote-diff">(${constVotesDiff >= 0 ? '+' : ''}${constVotesDiff.toLocaleString()})</span>
            </div>
        </div>
        <div class="summary-card">
            <h3>Party List Seats</h3>
            <div class="value">
                ${mfResult.partyListSeats} 
                <span class="diff">${plDiff >= 0 ? '+' : ''}${plDiff}</span>
            </div>
            <div class="vote-info">
                Votes: ${plVotes.toLocaleString()}
                <span class="vote-diff">(${plVotesDiff >= 0 ? '+' : ''}${plVotesDiff.toLocaleString()})</span>
            </div>
        </div>
    `;
    
    document.getElementById('summaryCards').innerHTML = summaryHTML;
}

function displayRegionalResults(result, baseline) {
    // Organize zones by region and province
    const regionalData = organizeByRegion(result, baseline);
    
    // Build HTML for each region column
    let regionsHTML = '';
    
    for (let regionId = 1; regionId <= 5; regionId++) {
        const region = regions[String(regionId)];
        const rd = regionalData[regionId] || { forecastSeats: 0, baselineSeats: 0, totalZones: 0, provinces: {} };
        
        const seatDiff = rd.forecastSeats - rd.baselineSeats;
        const diffText = seatDiff !== 0 ? ` (<span class="diff-bracket">${seatDiff >= 0 ? '+' : ''}${seatDiff}</span>)` : '';
        
        regionsHTML += `
            <div class="region-column">
                <div class="region-header" style="flex-direction: column; gap: 4px;">
                    <div>${region.regionNameTH}</div>
                    <div class="seat-pill">${rd.forecastSeats}${diffText} / ${rd.totalZones}</div>
                </div>
                ${renderProvincesList(rd.provinces)}
            </div>
        `;
    }
    
    document.getElementById('regionsGrid').innerHTML = regionsHTML;
    
    // Add event listeners for province toggles
    document.querySelectorAll('.province-header').forEach(header => {
        header.addEventListener('click', () => {
            const provinceEl = header.parentElement;
            const provinceId = provinceEl.getAttribute('data-id');
            const isNowCollapsed = provinceEl.classList.toggle('collapsed');
            
            if (isNowCollapsed) {
                collapsedProvinceIds.add(provinceId);
            } else {
                collapsedProvinceIds.delete(provinceId);
            }
        });
    });
}

function organizeByRegion(result, baseline) {
    const data = window.electionData;
    const regionalData = {};
    
    // Create winner maps
    const fwMap = {};
    result.zonesWinner.forEach(w => fwMap[w.zoneId] = w);
    const bwMap = {};
    baseline.zonesWinner.forEach(w => bwMap[w.zoneId] = w);
    
    // Organize zones
    data.zones.forEach(zone => {
        const provinceId = zone.provinceId;
        const province = provinces[provinceId];
        if (!province) return;
        
        const regionId = province.regionId;
        
        if (!regionalData[regionId]) {
            regionalData[regionId] = { forecastSeats: 0, baselineSeats: 0, totalZones: 0, provinces: {} };
        }
        if (!regionalData[regionId].provinces[provinceId]) {
            regionalData[regionId].provinces[provinceId] = { forecastSeats: 0, baselineSeats: 0, totalZones: 0, zones: [] };
        }
        
        regionalData[regionId].totalZones++;
        regionalData[regionId].provinces[provinceId].totalZones++;
        
        // --- Current Forecast Data ---
        const mfCandidate = zone.candidates.find(c => c.partyId === window.MF_ID);
        if (!mfCandidate) return;
        
        // Find current rank
        const curZScore = result.zoneScores[zone.id];
        const sortedCandidates = [...curZScore.candidates].sort((a, b) => b.score - a.score);
        const rank = sortedCandidates.findIndex(c => c.candidateId === mfCandidate.id) + 1;
        const isWinner = fwMap[zone.id]?.partyId === window.MF_ID;
        
        if (isWinner) {
            regionalData[regionId].forecastSeats++;
            regionalData[regionId].provinces[provinceId].forecastSeats++;
        }
        
        // Current Scores
        const curScore = curZScore.candidates.find(c => c.candidateId === mfCandidate.id).score;
        const curPLScore = result.partyListScores[zone.id].find(p => p.partyId === window.MF_ID).score;
        
        // Current Gap
        let gap = 0;
        if (sortedCandidates.length > 1) {
            if (isWinner) {
                // Gap to second place (Positive)
                gap = Math.round(curScore - sortedCandidates[1].score);
            } else {
                // Gap to winner (Negative)
                gap = Math.round(curScore - sortedCandidates[0].score);
            }
        }
        
        // --- Baseline Data ---
        const baseZScore = baseline.zoneScores[zone.id];
        const sortedBaseline = [...baseZScore.candidates].sort((a, b) => b.score - a.score);
        const baselineRank = sortedBaseline.findIndex(c => c.candidateId === mfCandidate.id) + 1;
        const wasWinner = bwMap[zone.id]?.partyId === window.MF_ID;
        
        if (wasWinner) {
            regionalData[regionId].baselineSeats++;
            regionalData[regionId].provinces[provinceId].baselineSeats++;
        }
        
        const baseScore = baseZScore.candidates.find(c => c.candidateId === mfCandidate.id).score;
        const basePLScore = baseline.partyListScores[zone.id].find(p => p.partyId === window.MF_ID).score;
        
        // --- Calculate Diffs ---
        const scoreDiff = Math.round(curScore - baseScore);
        const plDiff = Math.round(curPLScore - basePLScore);
        
        regionalData[regionId].provinces[provinceId].zones.push({
            zoneId: zone.id,
            zoneNo: zone.zoneNo,
            score: Math.round(curScore),
            scoreDiff,
            rank,
            baselineRank,
            isWinner,
            gap,
            plScore: Math.round(curPLScore),
            plDiff
        });
    });
    
    return regionalData;
}

function renderProvincesList(provincesData) {
    let html = '';
    
    // Sort provinces by ID
    const provinceIds = Object.keys(provincesData).sort((a, b) => parseInt(a) - parseInt(b));
    
    provinceIds.forEach(provinceId => {
        const province = provinces[provinceId];
        const pi = provincesData[provinceId];
        const zones = pi.zones;
        
        // Sort zones by zoneNo
        zones.sort((a, b) => a.zoneNo - b.zoneNo);
        
        const seatDiff = pi.forecastSeats - pi.baselineSeats;
        const diffText = seatDiff !== 0 ? ` (<span class="diff-bracket">${seatDiff >= 0 ? '+' : ''}${seatDiff}</span>)` : '';
        const pillBg = pi.forecastSeats > 0 ? '#10b981' : '#f0f0f0';
        const pillColor = pi.forecastSeats > 0 ? 'white' : '#666';
        
        const isCollapsed = collapsedProvinceIds.has(String(provinceId));
        
        html += `
            <div class="province ${isCollapsed ? 'collapsed' : ''}" data-id="${provinceId}">
                <div class="province-header">
                    <div class="province-name">${province.provinceNameTH}</div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="seat-pill" style="background: ${pillBg}; color: ${pillColor};">
                            ${pi.forecastSeats}${diffText} / ${pi.totalZones}
                        </span>
                        <span class="arrow">▼</span>
                    </div>
                </div>
                <div class="province-zones">
                    ${zones.map(z => renderZone(z)).join('')}
                </div>
            </div>
        `;
    });
    
    return html;
}

function renderZone(zone) {
    const rankClass = zone.rank === 1 ? 'first' : zone.rank === 2 ? 'second' : 'other';
    const zoneClass = zone.isWinner ? 'winner' : zone.rank === 2 ? 'second' : 'other';
    
    const sDiffClass = zone.scoreDiff > 0 ? 'diff-pos' : zone.scoreDiff < 0 ? 'diff-neg' : 'diff-neu';
    const scoreDiffText = zone.scoreDiff !== 0 ? ` (<span class="${sDiffClass}">${zone.scoreDiff >= 0 ? '+' : ''}${zone.scoreDiff.toLocaleString()}</span>)` : '';
    
    const pDiffClass = zone.plDiff > 0 ? 'diff-pos' : zone.plDiff < 0 ? 'diff-neg' : 'diff-neu';
    const plDiffText = zone.plDiff !== 0 ? ` (<span class="${pDiffClass}">${zone.plDiff >= 0 ? '+' : ''}${zone.plDiff.toLocaleString()}</span>)` : '';
    
    const rankText = `Rank: #${zone.rank}`;
    const rankDiffText = zone.rank !== zone.baselineRank ? ` <span class="diff-neu" style="font-weight:normal; font-size:0.8rem;">(previous #${zone.baselineRank})</span>` : '';
    
    const gapColor = zone.gap >= 0 ? '#10b981' : '#888';
    const gapHTML = ` <span class="score-diff" style="margin-left: 8px; color: ${gapColor};">Gap: ${zone.gap >= 0 ? '+' : ''}${zone.gap.toLocaleString()}</span>`;
    
    return `
        <div class="zone ${zoneClass}">
            <div class="zone-header">
                <span>เขต ${zone.zoneNo}</span>
                <span class="rank ${rankClass}" style="font-size: 0.85rem;">${rankText}${rankDiffText}</span>
            </div>
            <div class="zone-info">
                <div>สส.เขต: ${zone.score.toLocaleString()}${scoreDiffText}${gapHTML}</div>
                <div>สส.บัญชี: ${zone.plScore.toLocaleString()}${plDiffText}</div>
            </div>
        </div>
    `;
}
