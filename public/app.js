// Frontend JavaScript for Election Forecast UI

// Global state
let forecastResult = null;
let regions = {};
let provinces = {};
let baselineResult = null;
let isAllCollapsed = false;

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


function handleRunForecast() {
    console.log('Run Forecast button clicked!');
    const btn = document.getElementById('forecastBtn');
    btn.disabled = true;
    btn.textContent = 'Calculating...';
    
    // Get scenario options from form
    const plVal = parseInt(document.getElementById('plConversion').value);
    const ptVal = parseInt(document.getElementById('ptTransfer').value);
    const genVal = parseInt(document.getElementById('generalIncrease').value);
    
    const options = {
        newVotersKaoKlaiPercent: parseInt(document.getElementById('newVoterPercent').value),
        variableNewVoterCount: parseInt(document.getElementById('newVoterCount').value),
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
    
    const provinces = document.querySelectorAll('.province');
    provinces.forEach(p => {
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
    
    const summaryHTML = `
        <div class="summary-card">
            <h3>Total Seats</h3>
            <div class="value">${mfResult.totalSeats}</div>
            <div class="diff">${totalDiff >= 0 ? '+' : ''}${totalDiff}</div>
        </div>
        <div class="summary-card">
            <h3>Constituency Seats</h3>
            <div class="value">${mfResult.constituencySeats}</div>
            <div class="diff">${constDiff >= 0 ? '+' : ''}${constDiff}</div>
        </div>
        <div class="summary-card">
            <h3>Party List Seats</h3>
            <div class="value">${mfResult.partyListSeats}</div>
            <div class="diff">${plDiff >= 0 ? '+' : ''}${plDiff}</div>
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
        const regionDetails = regionalData[regionId] || { totalSeats: 0, provinces: {} };
        
        regionsHTML += `
            <div class="region-column">
                <div class="region-header">
                    ${region.regionNameTH}
                    <span class="seat-pill">${regionDetails.totalSeats} เขต</span>
                </div>
                ${renderProvincesList(regionDetails.provinces)}
            </div>
        `;
    }
    
    document.getElementById('regionsGrid').innerHTML = regionsHTML;
    
    // Add event listeners for province toggles
    document.querySelectorAll('.province-header').forEach(header => {
        header.addEventListener('click', () => {
            header.parentElement.classList.toggle('collapsed');
        });
    });
}

function organizeByRegion(result, baseline) {
    const data = window.electionData;
    const regionalData = {};
    
    // Create winner map for quick lookup
    const winnerMap = {};
    result.zonesWinner.forEach(w => {
        winnerMap[w.zoneId] = w;
    });
    
    // Organize zones
    data.zones.forEach(zone => {
        const provinceId = zone.provinceId;
        const province = provinces[provinceId];
        if (!province) return;
        
        const regionId = province.regionId;
        
        if (!regionalData[regionId]) {
            regionalData[regionId] = { totalSeats: 0, provinces: {} };
        }
        if (!regionalData[regionId].provinces[provinceId]) {
            regionalData[regionId].provinces[provinceId] = { totalSeats: 0, zones: [] };
        }
        
        // Get MF candidate info
        const mfCandidate = zone.candidates.find(c => c.partyId === window.MF_ID);
        if (!mfCandidate) return;
        
        // Get rank
        const sortedCandidates = [...zone.candidates].sort((a, b) => b.scoreConstituency - a.scoreConstituency);
        const rank = sortedCandidates.findIndex(c => c.partyId === window.MF_ID) + 1;
        const winner = winnerMap[zone.id];
        const isWinner = winner && winner.partyId === window.MF_ID;
        
        // Update seat counts
        if (isWinner) {
            regionalData[regionId].totalSeats++;
            regionalData[regionId].provinces[provinceId].totalSeats++;
        }
        
        // Get score difference
        let scoreDiff = 0;
        if (!isWinner && sortedCandidates.length > 0) {
            scoreDiff = Math.round(sortedCandidates[0].scoreConstituency - mfCandidate.scoreConstituency);
        }
        
        // Get party list score
        const mfPl = zone.partyScores.find(p => p.partyId === window.MF_ID);
        const plScore = mfPl ? Math.round(mfPl.score) : 0;
        
        regionalData[regionId].provinces[provinceId].zones.push({
            zoneId: zone.id,
            zoneNo: zone.zoneNo,
            score: Math.round(mfCandidate.scoreConstituency),
            rank,
            isWinner,
            scoreDiff,
            plScore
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
        const provinceInfo = provincesData[provinceId];
        const zones = provinceInfo.zones;
        
        // Sort zones by zoneNo
        zones.sort((a, b) => a.zoneNo - b.zoneNo);
        
        html += `
            <div class="province ${isAllCollapsed ? 'collapsed' : ''}">
                <div class="province-header">
                    <div class="province-name">${province.provinceNameTH}</div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="seat-pill" style="background: ${provinceInfo.totalSeats > 0 ? '#10b981' : '#f0f0f0'}; color: ${provinceInfo.totalSeats > 0 ? 'white' : '#666'};">
                            ${provinceInfo.totalSeats}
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
    
    let diffHTML = '';
    if (!zone.isWinner) {
        diffHTML = `<div class="score-diff">Gap: -${zone.scoreDiff.toLocaleString()}</div>`;
    }
    
    return `
        <div class="zone ${zoneClass}">
            <div class="zone-header">เขต ${zone.zoneNo}</div>
            <div class="zone-info">
                <div>สส.เขต: ${zone.score.toLocaleString()}</div>
                <div class="rank ${rankClass}">Rank: #${zone.rank}</div>
                ${diffHTML}
                <div>สส.บัญชี: ${zone.plScore.toLocaleString()}</div>
            </div>
        </div>
    `;
}
