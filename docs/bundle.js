"use strict";
(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // src/forecaster.ts
  var ElectionForecaster;
  var init_forecaster = __esm({
    "src/forecaster.ts"() {
      "use strict";
      ElectionForecaster = class {
        constructor(baseData) {
          this.baseData = baseData;
        }
        runScenario(options) {
          const data = JSON.parse(JSON.stringify(this.baseData));
          const PT_ID = "34";
          const MF_ID = "164";
          const totalVotes2566 = data.zones.reduce((sum, z) => sum + z.totalVotesConstituency, 0);
          const newVotersCount = options.variableNewVoterCount !== void 0 ? options.variableNewVoterCount : options.newVotersCount || 16e5;
          const newVoterMfPercent = options.newVotersKaoKlaiPercent || 0;
          if (newVotersCount > 0 && newVoterMfPercent > 0) {
            for (const zone of data.zones) {
              const zoneWeight = zone.totalVotesConstituency / totalVotes2566;
              const newVotersInZone = newVotersCount * zoneWeight;
              const mfVotesPl = newVotersInZone * (newVoterMfPercent / 100);
              let ratio = 1;
              const plToConstPercent2 = options.partyListToConstituencyConversion || 0;
              if (plToConstPercent2 > 0) {
                ratio = plToConstPercent2 / 100;
              } else if (options.useConstituencyToPartyListRatio) {
                const existingMfCandidate = zone.candidates.find((c) => c.partyId === MF_ID);
                const existingMfPl = zone.partyScores.find((p) => p.partyId === MF_ID);
                const cScore = existingMfCandidate ? existingMfCandidate.scoreConstituency : 0;
                const pScore = existingMfPl ? existingMfPl.score : 0;
                if (pScore > 0) {
                  ratio = cScore / pScore;
                } else {
                  ratio = 0;
                }
              }
              const mfVotesConst = mfVotesPl * ratio;
              const mfCandidate = zone.candidates.find((c) => c.partyId === MF_ID);
              if (mfCandidate) {
                mfCandidate.scoreConstituency += mfVotesConst;
              }
              let mfPl = zone.partyScores.find((p) => p.partyId === MF_ID);
              if (!mfPl) {
                mfPl = { partyId: MF_ID, score: 0 };
                zone.partyScores.push(mfPl);
              }
              mfPl.score += mfVotesPl;
              const restPercent = options.newVotersRestToSecondPercent || 0;
              if (restPercent > 0 && mfCandidate) {
                const sorted = [...zone.candidates].sort((a, b) => b.scoreConstituency - a.scoreConstituency);
                if (sorted.length > 1 && sorted[0].partyId === MF_ID) {
                  const second = sorted[1];
                  const restVotes = newVotersInZone - mfVotesConst;
                  const validRest = Math.max(0, restVotes);
                  const gainForSecond = validRest * (restPercent / 100);
                  const originalSecond = zone.candidates.find((c) => c.id === second.id);
                  if (originalSecond) {
                    originalSecond.scoreConstituency += gainForSecond;
                  }
                }
              }
            }
          }
          const ptTransferPercent = options.pheuThaiToKaoKlaiTransfer || 0;
          if (ptTransferPercent > 0) {
            for (const zone of data.zones) {
              const ptCandidate = zone.candidates.find((c) => c.partyId === PT_ID);
              const mfCandidate = zone.candidates.find((c) => c.partyId === MF_ID);
              if (ptCandidate && mfCandidate) {
                const transfer = ptCandidate.scoreConstituency * (ptTransferPercent / 100);
                ptCandidate.scoreConstituency -= transfer;
                mfCandidate.scoreConstituency += transfer;
              }
              const ptPl = zone.partyScores.find((p) => p.partyId === PT_ID);
              let mfPl = zone.partyScores.find((p) => p.partyId === MF_ID);
              if (!mfPl) {
                mfPl = { partyId: MF_ID, score: 0 };
                zone.partyScores.push(mfPl);
              }
              if (ptPl) {
                const transferPl = ptPl.score * (ptTransferPercent / 100);
                ptPl.score -= transferPl;
                mfPl.score += transferPl;
              }
            }
          }
          const plToConstPercent = options.partyListToConstituencyConversion || 0;
          if (plToConstPercent > 0) {
            for (const zone of data.zones) {
              const mfCandidate = zone.candidates.find((c) => c.partyId === MF_ID);
              const mfPl = zone.partyScores.find((p) => p.partyId === MF_ID);
              if (mfCandidate && mfPl) {
                if (mfPl.score > mfCandidate.scoreConstituency) {
                  const diff = mfPl.score - mfCandidate.scoreConstituency;
                  const increase = diff * (plToConstPercent / 100);
                  mfCandidate.scoreConstituency += increase;
                }
              }
            }
          }
          const generalIncPercent = options.generalIncreasePercent || 0;
          if (generalIncPercent > 0) {
            for (const zone of data.zones) {
              const mfCandidate = zone.candidates.find((c) => c.partyId === MF_ID);
              if (mfCandidate) {
                const gain = mfCandidate.scoreConstituency * (generalIncPercent / 100);
                mfCandidate.scoreConstituency += gain;
                const otherCandidates = zone.candidates.filter((c) => c.partyId !== MF_ID && c.partyId !== PT_ID);
                const numOthers = otherCandidates.length;
                if (numOthers > 0) {
                  const reductionPerCandidate = gain / numOthers;
                  for (const other of otherCandidates) {
                    other.scoreConstituency -= reductionPerCandidate;
                  }
                }
              }
              let mfPl = zone.partyScores.find((p) => p.partyId === MF_ID);
              if (!mfPl) {
                mfPl = { partyId: MF_ID, score: 0 };
                zone.partyScores.push(mfPl);
              }
              const gainPl = mfPl.score * (generalIncPercent / 100);
              mfPl.score += gainPl;
              const otherPls = zone.partyScores.filter((p) => p.partyId !== MF_ID && p.partyId !== PT_ID);
              const numOthersPl = otherPls.length;
              if (numOthersPl > 0) {
                const reductionPerParty = gainPl / numOthersPl;
                for (const other of otherPls) {
                  other.score -= reductionPerParty;
                }
              }
            }
          }
          return this.calculateSeats(data);
        }
        calculateSeats(data) {
          const partyResultsMap = /* @__PURE__ */ new Map();
          for (const p of data.parties) {
            partyResultsMap.set(p.id, {
              partyId: p.id,
              partyName: p.name,
              constituencySeats: 0,
              partyListSeats: 0,
              totalSeats: 0,
              totalConstituencyVotes: 0,
              totalPartyListVotes: 0
            });
          }
          const zonesWinner = [];
          let grandTotalConstituency = 0;
          let grandTotalPartyList = 0;
          const zoneScores = {};
          const partyListScores = {};
          for (const zone of data.zones) {
            zoneScores[zone.id] = {
              candidates: zone.candidates.map((c) => ({ candidateId: c.id, score: c.scoreConstituency }))
            };
            partyListScores[zone.id] = zone.partyScores.map((ps) => ({ partyId: ps.partyId, score: ps.score }));
            let winner = null;
            let maxScore = -1;
            for (const c of zone.candidates) {
              const pRes = partyResultsMap.get(c.partyId);
              if (pRes) {
                pRes.totalConstituencyVotes += c.scoreConstituency;
              }
              grandTotalConstituency += c.scoreConstituency;
              if (c.scoreConstituency > maxScore) {
                maxScore = c.scoreConstituency;
                winner = c;
              }
            }
            if (winner) {
              zonesWinner.push({
                zoneId: zone.id,
                candidateId: winner.id,
                partyId: winner.partyId,
                votes: maxScore
              });
              const wRes = partyResultsMap.get(winner.partyId);
              if (wRes) {
                wRes.constituencySeats++;
              }
            }
            for (const ps of zone.partyScores) {
              const pRes = partyResultsMap.get(ps.partyId);
              if (pRes) {
                pRes.totalPartyListVotes += ps.score;
              }
              grandTotalPartyList += ps.score;
            }
          }
          const totalSeats = 100;
          const quota = grandTotalPartyList / totalSeats;
          const remainders = [];
          let allocatedSeats = 0;
          for (const pRes of partyResultsMap.values()) {
            const seats = Math.floor(pRes.totalPartyListVotes / quota);
            pRes.partyListSeats = seats;
            allocatedSeats += seats;
            remainders.push({
              partyId: pRes.partyId,
              remainder: pRes.totalPartyListVotes % quota
            });
          }
          const remainingSeats = totalSeats - allocatedSeats;
          if (remainingSeats > 0) {
            remainders.sort((a, b) => b.remainder - a.remainder);
            for (let i = 0; i < remainingSeats; i++) {
              if (i < remainders.length) {
                const r = remainders[i];
                const pRes = partyResultsMap.get(r.partyId);
                if (pRes) {
                  pRes.partyListSeats++;
                }
              }
            }
          }
          for (const pRes of partyResultsMap.values()) {
            pRes.totalSeats = pRes.constituencySeats + pRes.partyListSeats;
          }
          return {
            partyResults: Array.from(partyResultsMap.values()).sort((a, b) => b.totalSeats - a.totalSeats),
            totalVotesConstituency: grandTotalConstituency,
            totalVotesPartyList: grandTotalPartyList,
            zonesWinner,
            zoneScores,
            partyListScores
          };
        }
      };
    }
  });

  // src/browser.ts
  var require_browser = __commonJS({
    "src/browser.ts"() {
      init_forecaster();
      console.log("Loading Election Forecaster...");
      var ELECTION_DATA = window.ELECTION_DATA;
      console.log("ELECTION_DATA available:", typeof ELECTION_DATA !== "undefined");
      if (typeof ELECTION_DATA === "undefined" || !ELECTION_DATA) {
        console.error("CRITICAL ERROR: ELECTION_DATA is not defined!");
        window.runForecast = () => {
          console.error("Cannot run forecast: No data loaded");
          return null;
        };
      } else {
        console.log(`ELECTION_DATA loaded: ${ELECTION_DATA.zones.length} zones, ${ELECTION_DATA.parties.length} parties`);
        const forecaster = new ElectionForecaster(ELECTION_DATA);
        const MF_ID = "164";
        const PT_ID = "34";
        window.runForecast = function(options) {
          console.log("runForecast called with options:", options);
          const defaultOpts = { newVotersRestToSecondPercent: 50 };
          const merged = { ...defaultOpts, ...options };
          if (merged.variableNewVoterCount && !merged.newVotersKaoKlaiPercent) {
            merged.newVotersKaoKlaiPercent = 60;
          }
          console.log("Merged options:", merged);
          console.log("About to call forecaster.runScenario...");
          try {
            const result = forecaster.runScenario(merged);
            console.log("forecaster.runScenario returned:", result);
            if (!result) {
              console.error("ERROR: runScenario returned null/undefined!");
              return null;
            }
            console.log("Forecast result has partyResults:", !!result.partyResults);
            console.log("Number of party results:", result.partyResults?.length);
            return result;
          } catch (err) {
            console.error("EXCEPTION in forecaster.runScenario:", err);
            console.error("Stack trace:", err.stack);
            throw err;
          }
        };
        window.electionData = ELECTION_DATA;
        window.MF_ID = MF_ID;
        window.PT_ID = PT_ID;
        console.log("\u2713 Election Forecaster loaded successfully!");
        window.dispatchEvent(new Event("forecasterReady"));
      }
    }
  });
  require_browser();
})();
