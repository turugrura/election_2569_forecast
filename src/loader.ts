
import * as fs from 'fs';
import { Candidate, CandidateRaw, ElectionData, Party, PartyRaw, Zone, ZoneScoreRaw } from './types';

export class DataLoader {
  private rawData: any;

  constructor(private filePath: string) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    this.rawData = JSON.parse(raw);
  }

  public load(): ElectionData {
    const masterStore = this.rawData.pageProps.initialState.masterStore;
    const scoreStore = this.rawData.pageProps.initialState.scoreStore;

    const partiesRaw = Object.values(masterStore.parties) as PartyRaw[];
    const candidatesRaw = Object.values(masterStore.candidates) as CandidateRaw[];
    const zonesRaw = Object.values(masterStore.zones) as any[]; // Zone metadata
    const zonesScoreMap = scoreStore.zoneScore as Record<string, ZoneScoreRaw>;

    // 1. Parse Parties
    const parties: Party[] = [];
    const partiesMap = new Map<string, Party>(); // Map ID -> Party
    const partiesByNoMap = new Map<string, Party>(); // Map PartyNo -> Party (for scores)

    // Iterate object keys to be safe and capture the Key as ID
    for (const [key, val] of Object.entries(masterStore.parties as Record<string, PartyRaw>)) {
      const p = val;
      const party: Party = {
        id: key, // Use the object key as ID
        code: p.partyCode,
        name: p.partyName,
        no: p.partyNo
      };
      parties.push(party);
      partiesMap.set(key, party);
      if (p.partyNo) {
        partiesByNoMap.set(String(p.partyNo), party);
      }
    }

    // 2. Parse Zones
    const zones: Zone[] = [];

    for (const zoneMeta of zonesRaw) {
      const zId = String(zoneMeta.zoneId);
      const zScore = zonesScoreMap[zId];

      if (!zScore) continue;

      // Process Candidates in this Zone
      const zoneCandidates: Candidate[] = candidatesRaw
        .filter(c => String(c.zone) === zId)
        .map(c => {
          // Find score
          const cScoreObj = zScore.candidatesZoneScore.find(s => String(s.candidateId) === String(c.candidateId));
          return {
            id: String(c.candidateId),
            name: c.fullName,
            no: c.candidateNo,
            partyId: String(c.party),
            zoneId: zId,
            scoreConstituency: cScoreObj ? cScoreObj.totalVotes : 0
          };
        });

      // Process Party List Scores
      const partyScores = zScore.partiesZoneScore.map(ps => {
        // ps has partyId directly
        return {
          partyId: String(ps.partyId),
          score: ps.totalVotes
        };
      });

      // Calc Totals
      const totalC = zoneCandidates.reduce((sum, c) => sum + c.scoreConstituency, 0);
      const totalPL = partyScores.reduce((sum, p) => sum + p.score, 0);

      zones.push({
        id: zId,
        provinceId: String(zoneMeta.provinceId), // Assuming this exists
        zoneNo: zoneMeta.zoneNo,
        candidates: zoneCandidates,
        partyScores: partyScores,
        totalVotesConstituency: totalC,
        totalVotesPartyList: totalPL
      });
    }

    return {
      parties,
      zones
    };
  }
}
