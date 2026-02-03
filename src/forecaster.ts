
import { Candidate, ElectionData, ElectionResult, PartyResult, ScenarioOptions } from './types';

export class ElectionForecaster {
  constructor(private baseData: ElectionData) { }

  public runScenario(options: ScenarioOptions): ElectionResult {
    // Deep clone data to avoid mutating base state
    const data: ElectionData = JSON.parse(JSON.stringify(this.baseData));

    const PT_ID = '34';
    const MF_ID = '164'; // Kao Klai

    const totalVotes2566 = data.zones.reduce((sum, z) => sum + z.totalVotesConstituency, 0); // Approx total turnout base

    // 1 & 4. New Voters
    const newVotersCount = options.variableNewVoterCount !== undefined ? options.variableNewVoterCount : (options.newVotersCount || 1600000);
    const newVoterMfPercent = options.newVotersKaoKlaiPercent || 0; // e.g. 60

    // Distribute New Voters
    if (newVotersCount > 0 && newVoterMfPercent > 0) {
      for (const zone of data.zones) {
        // Proportional distribution based on zone size relative to total
        // (ZoneVotes / TotalVotes) * NewVoters
        const zoneWeight = zone.totalVotesConstituency / totalVotes2566;
        const newVotersInZone = newVotersCount * zoneWeight;

        // Base MF Votes (Party List Goal)
        const mfVotesPl = newVotersInZone * (newVoterMfPercent / 100);

        // Calculate Constituency ratio
        let ratio = 1.0;
        const plToConstPercent = options.partyListToConstituencyConversion || 0;

        // Rule: If Scenario 2 is active (Percentage > 0), use that as the ratio.
        // Else if useConstituencyToPartyListRatio is true, calculate from base data.
        if (plToConstPercent > 0) {
          ratio = plToConstPercent / 100;
        } else if (options.useConstituencyToPartyListRatio) {
          const existingMfCandidate = zone.candidates.find(c => c.partyId === MF_ID);
          const existingMfPl = zone.partyScores.find(p => p.partyId === MF_ID);

          const cScore = existingMfCandidate ? existingMfCandidate.scoreConstituency : 0;
          const pScore = existingMfPl ? existingMfPl.score : 0;

          if (pScore > 0) {
            ratio = cScore / pScore;
          } else {
            ratio = 0;
          }
        }

        const mfVotesConst = mfVotesPl * ratio;

        // Update Candidate
        const mfCandidate = zone.candidates.find(c => c.partyId === MF_ID);
        if (mfCandidate) {
          mfCandidate.scoreConstituency += mfVotesConst;
        }

        // Update Party List - MF
        let mfPl = zone.partyScores.find(p => p.partyId === MF_ID);
        if (!mfPl) {
          mfPl = { partyId: MF_ID, score: 0 };
          zone.partyScores.push(mfPl);
        }
        mfPl.score += mfVotesPl;

        // FEATURE: Configurable % of rest of new voters to 2nd place if MF is 1st
        const restPercent = options.newVotersRestToSecondPercent || 0;
        if (restPercent > 0 && mfCandidate) {
          // Check if MF is 1st (AFTER adding votes)
          // Sort candidates descending
          const sorted = [...zone.candidates].sort((a, b) => b.scoreConstituency - a.scoreConstituency);
          if (sorted.length > 1 && sorted[0].partyId === MF_ID) {
            // MF is 1st
            const second = sorted[1]; // Runner up

            // Rest of new voters (Note: using remaining constituency votes from the block)
            const restVotes = newVotersInZone - mfVotesConst;
            const validRest = Math.max(0, restVotes);
            const gainForSecond = validRest * (restPercent / 100);

            // Assign to 2nd place
            // Note: Only to constituency
            const originalSecond = zone.candidates.find(c => c.id === second.id);
            if (originalSecond) {
              originalSecond.scoreConstituency += gainForSecond;
            }
          }
        }
      }
    }

    // 3. Pheu Thai -> Kao Klai Transfer
    // Do this BEFORE PartyList->Constituency conversion? Or After?
    // Prompt says "Overlapping". The order matters.
    // Usually Transfer happens on existing base + new voters.
    const ptTransferPercent = options.pheuThaiToKaoKlaiTransfer || 0;
    if (ptTransferPercent > 0) {
      for (const zone of data.zones) {
        // Constituency Transfer
        const ptCandidate = zone.candidates.find(c => c.partyId === PT_ID);
        const mfCandidate = zone.candidates.find(c => c.partyId === MF_ID);

        if (ptCandidate && mfCandidate) {
          const transfer = ptCandidate.scoreConstituency * (ptTransferPercent / 100);
          ptCandidate.scoreConstituency -= transfer;
          mfCandidate.scoreConstituency += transfer;
        }

        // Party List Transfer
        const ptPl = zone.partyScores.find(p => p.partyId === PT_ID);
        let mfPl = zone.partyScores.find(p => p.partyId === MF_ID);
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

    // 2. Party List -> Constituency Conversion
    // NOTE: If this scenario is active, it might have been used for the Ratio above.
    // But it ALSO applies to the BASE votes (existing votes).
    const plToConstPercent = options.partyListToConstituencyConversion || 0;
    if (plToConstPercent > 0) {
      for (const zone of data.zones) {
        const mfCandidate = zone.candidates.find(c => c.partyId === MF_ID);
        const mfPl = zone.partyScores.find(p => p.partyId === MF_ID);

        if (mfCandidate && mfPl) {
          if (mfPl.score > mfCandidate.scoreConstituency) {
            const diff = mfPl.score - mfCandidate.scoreConstituency;
            const increase = diff * (plToConstPercent / 100);
            mfCandidate.scoreConstituency += increase;
          }
        }
      }
    }

    // 5. General Increase & Equal Reduction (excluding Pheu Thai)
    const generalIncPercent = options.generalIncreasePercent || 0;
    if (generalIncPercent > 0) {
      for (const zone of data.zones) {
        // Constituency
        const mfCandidate = zone.candidates.find(c => c.partyId === MF_ID);
        if (mfCandidate) {
          const gain = mfCandidate.scoreConstituency * (generalIncPercent / 100);
          mfCandidate.scoreConstituency += gain;

          // Equal reduction from others (excluding MF and Pheu Thai)
          const otherCandidates = zone.candidates.filter(c => c.partyId !== MF_ID && c.partyId !== PT_ID);
          const numOthers = otherCandidates.length;

          if (numOthers > 0) {
            const reductionPerCandidate = gain / numOthers;
            for (const other of otherCandidates) {
              other.scoreConstituency -= reductionPerCandidate;
            }
          }
        }

        // Party List
        let mfPl = zone.partyScores.find(p => p.partyId === MF_ID);
        if (!mfPl) {
          mfPl = { partyId: MF_ID, score: 0 };
          zone.partyScores.push(mfPl);
        }

        const gainPl = mfPl.score * (generalIncPercent / 100);
        mfPl.score += gainPl;

        const otherPls = zone.partyScores.filter(p => p.partyId !== MF_ID && p.partyId !== PT_ID);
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

  public calculateSeats(data: ElectionData): ElectionResult {
    const partyResultsMap = new Map<string, PartyResult>();

    // Init results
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

    const zonesWinner: { zoneId: string; candidateId: string; partyId: string; votes: number; }[] = [];
    let grandTotalConstituency = 0;
    let grandTotalPartyList = 0;

    const zoneScores: Record<string, { candidates: { candidateId: string; score: number; }[]; }> = {};
    const partyListScores: Record<string, { partyId: string; score: number; }[]> = {};

    // 1. Calculate Constituency Costs & Winners
    for (const zone of data.zones) {
      zoneScores[zone.id] = {
        candidates: zone.candidates.map(c => ({ candidateId: c.id, score: c.scoreConstituency }))
      };
      partyListScores[zone.id] = zone.partyScores.map(ps => ({ partyId: ps.partyId, score: ps.score }));

      // Find Winner
      let winner: Candidate | null = null;
      let maxScore = -1;

      // Sort candidates by score descending
      // If tie, first one wins (simplification)
      for (const c of zone.candidates) {
        // Tally votes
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

      // Tally Party List Votes in Zone
      for (const ps of zone.partyScores) {
        const pRes = partyResultsMap.get(ps.partyId);
        if (pRes) {
          pRes.totalPartyListVotes += ps.score;
        }
        grandTotalPartyList += ps.score;
      }
    }

    // 2. Calculate Party List Seats (Legacy approx: 100 seats)
    // System: 100 seats, Parallel. Largest Remainder.
    // Step A: Calculate Quota
    const totalSeats = 100;
    const quota = grandTotalPartyList / totalSeats;

    // Step B: Initial distribution
    const remainders: { partyId: string; remainder: number; }[] = [];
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

    // Step C: Dsitribute remaining
    const remainingSeats = totalSeats - allocatedSeats;
    if (remainingSeats > 0) {
      // Sort by remainder descending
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

    // Final Totals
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
}
