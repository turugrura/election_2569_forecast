
export interface CandidateRaw {
  candidateId: string;
  fullName: string;
  candidateNo: number;
  party: number; // partyId reference
  zone: number; // zoneId reference
}

export interface PartyRaw {
  partyCode: string; // "1"
  partyName: string;
  partyNo: number; // 26
  partyId: string;
  // ... other fields irrelevant
}

export interface ZoneScoreRaw {
  zoneId: string;
  candidatesZoneScore: CandidateScoreRaw[];
  partiesZoneScore: PartyScoreRaw[];
}

export interface CandidateScoreRaw {
  candidateId: number;
  totalVotes: number;
}

export interface PartyScoreRaw {
  partyId: number;
  totalVotes: number;
}

// Normalized Data Structures

export interface Candidate {
  id: string;
  no: number;
  partyId: string;
  zoneId: string;
  scoreConstituency: number;
}

export interface Party {
  id: string;
  code: string;
  name: string;
  no: number; // The number on the ballot (e.g. 26 for Pheu Thai maybe?) - Wait, partyNo in raw might be it.
}

export interface Zone {
  id: string;
  provinceId: string;
  zoneNo: number;
  candidates: Candidate[];
  partyScores: { partyId: string; score: number; }[]; // Party List scores in this zone
  totalVotesConstituency: number;
  totalVotesPartyList: number;
}

export interface ElectionData {
  parties: Party[];
  zones: Zone[];
}

export interface ScenarioOptions {
  newVotersCount?: number; // Default 1,600,000
  newVotersKaoKlaiPercent?: number; // 0-100
  partyListToConstituencyConversion?: number; // 0-100
  pheuThaiToKaoKlaiTransfer?: number; // 0-100
  generalIncreasePercent?: number; // 0-100, for Kao Klai

  // Internal flags or advanced options?
  variableNewVoterCount?: number; // Override newVotersCount if present
  newVotersRestToSecondPercent?: number; // Configurable % to 2nd place
  useConstituencyToPartyListRatio?: boolean; // Use Const/PL ratio for new voters constituency gain
}

export interface PartyResult {
  partyId: string;
  partyName: string;
  constituencySeats: number;
  partyListSeats: number;
  totalSeats: number;
  totalConstituencyVotes: number;
  totalPartyListVotes: number;
}

export interface ElectionResult {
  partyResults: PartyResult[];
  totalVotesConstituency: number;
  totalVotesPartyList: number;
  zonesWinner: { zoneId: string; candidateId: string; partyId: string; votes: number; }[];
  zoneScores: Record<string, { candidates: { candidateId: string; score: number; }[]; }>;
  partyListScores: Record<string, { partyId: string; score: number; }[]>;
}
