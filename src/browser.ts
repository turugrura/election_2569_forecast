import { ElectionForecaster } from './forecaster';
import { ElectionResult, ScenarioOptions } from './types';

// Data is loaded from data.js as window.ELECTION_DATA
console.log('Loading Election Forecaster...');

const ELECTION_DATA = (window as any).ELECTION_DATA;

console.log('ELECTION_DATA available:', typeof ELECTION_DATA !== 'undefined');

// Check if data is available
if (typeof ELECTION_DATA === 'undefined' || !ELECTION_DATA) {
  console.error('CRITICAL ERROR: ELECTION_DATA is not defined!');
  (window as any).runForecast = () => {
    console.error('Cannot run forecast: No data loaded');
    return null;
  };
} else {
  console.log(`ELECTION_DATA loaded: ${ELECTION_DATA.zones.length} zones, ${ELECTION_DATA.parties.length} parties`);

  // Create forecaster with embedded data
  const forecaster = new ElectionForecaster(ELECTION_DATA);

  const MF_ID = '164';
  const PT_ID = '34';

  // Make available globally
  (window as any).runForecast = function (options: ScenarioOptions): ElectionResult {
    console.log('runForecast called with options:', options);
    const defaultOpts = { newVotersRestToSecondPercent: 50 };
    const merged = { ...defaultOpts, ...options };

    // Apply defaults for new voters if applicable
    if (merged.variableNewVoterCount && !merged.newVotersKaoKlaiPercent) {
      merged.newVotersKaoKlaiPercent = 60;
    }

    console.log('Merged options:', merged);
    console.log('About to call forecaster.runScenario...');

    try {
      const result = forecaster.runScenario(merged);
      console.log('forecaster.runScenario returned:', result);

      if (!result) {
        console.error('ERROR: runScenario returned null/undefined!');
        return null as any;
      }

      console.log('Forecast result has partyResults:', !!result.partyResults);
      console.log('Number of party results:', result.partyResults?.length);

      return result;
    } catch (err) {
      console.error('EXCEPTION in forecaster.runScenario:', err);
      console.error('Stack trace:', (err as Error).stack);
      throw err;
    }
  };

  // Expose data for UI
  (window as any).electionData = ELECTION_DATA;
  (window as any).MF_ID = MF_ID;
  (window as any).PT_ID = PT_ID;

  console.log('✓ Election Forecaster loaded successfully!');

  // Dispatch event to signal forecaster is ready
  window.dispatchEvent(new Event('forecasterReady'));
}
