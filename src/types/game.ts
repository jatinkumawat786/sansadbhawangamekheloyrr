export type StartingMode = 'PM' | 'LOP' | 'MINISTER' | 'MP';

export type Ideology =
  | 'Nationalist Reformer'
  | 'Social Democrat'
  | 'Economic Liberal'
  | 'Federal Populist'
  | 'Agrarian Socialist';

export type MinistryId =
  | 'finance'
  | 'home'
  | 'railways'
  | 'defense'
  | 'health'
  | 'education'
  | 'agriculture'
  | 'infrastructure';

export type ParliamentSession = 'Budget' | 'Monsoon' | 'Winter' | 'Special' | 'Recess';

export type AIModelId = 'gemini-4-hydrogen' | 'gemini-3.8-flash' | 'gemini-4-neon';

export type NavTabId =
  | 'overview'
  | 'sansad'
  | 'governance'
  | 'geography'
  | 'backroom'
  | 'business'
  | 'courts'
  | 'media'
  | 'elections';

export interface Party {
  id: string;
  name: string;
  shortName: string;
  archetype: 'National Ruling' | 'National Opposition' | 'Regional Powerhouse' | 'Ideological Front' | 'Independent / New';
  ideology: Ideology;
  color: string;
  seats: number;
  treasury: number; // In ₹ Crores
  allianceId: 'NDA_EQ' | 'INDIA_EQ' | 'THIRD' | 'NONE';
  leaderName: string;
  strongStates: string[];
  description: string;
}

export interface StateData {
  id: string;
  name: string;
  code: string;
  totalSeats: number;
  rulingPartyId: string;
  playerStatePop: number; // 0-100
  partyStrength: Record<string, number>; // partyId -> 0-100 vote share weight
  developmentIndex: number; // 0-100
  unrestLevel: number; // 0-100
  keyIssue: string;
}

export interface Constituency {
  id: string;
  name: string;
  stateId: string;
  stateName: string;
  incumbentPartyId: string;
  mpName: string;
  seatPopularity: number; // Player's personal standing if contested/home
  marginPercent: number;
  urbanShare: number; // 0-100
  keyDemand: string;
}

export interface Ministry {
  id: MinistryId;
  name: string;
  ministerName: string;
  ministerPartyId: string;
  isPlayerControlled: boolean;
  budgetCrores: number;
  budgetSlider: number; // 0-100 policy intensity
  performanceIndex: number; // 0-100
  publicApproval: number; // 0-100
  corruptionExposure: number; // 0-100
  activeScheme: string;
  pendingTenders: number;
}

export type BillStage = 'Draft' | 'Cabinet' | 'Introduced' | 'Debate' | 'Voted' | 'Passed' | 'Defeated' | 'Struck Down';

export interface BillImpacts {
  gdp?: number;
  inflation?: number;
  unemployment?: number;
  socialHarmony?: number;
  security?: number;
  environment?: number;
  fiscalDeficit?: number;
  nationalPop?: number;
  partyTrust?: number;
  blocs?: Partial<VoterBlocs>;
}

export interface Bill {
  id: string;
  title: string;
  shortCode: string;
  category: 'Constitutional' | 'Economic' | 'Social' | 'Governance' | 'Security' | 'Custom';
  summary: string;
  sponsorPartyId: string;
  stage: BillStage;
  isCustom?: boolean;
  whipIssued: boolean;
  amendmentsAccepted: number;
  debateLog: { speaker: string; party: string; stance: 'For' | 'Against' | 'Neutral'; text: string }[];
  ayes?: number;
  noes?: number;
  impacts: BillImpacts;
}

export interface NPCLeader {
  id: string;
  name: string;
  role: string;
  partyId: string;
  stateId: string;
  ideology: Ideology;
  ambition: number; // 0-100
  greed: number; // 0-100
  loyalty: number; // 0-100 (to player/current leadership)
  cleanliness: number; // 0-100
  seatStrength: number; // Number of MPs under their direct sway
  isPoached?: boolean;
  isInCoalition?: boolean;
}

export interface SecretDeal {
  id: string;
  title: string;
  senderName: string;
  senderOrg: string;
  description: string;
  category: 'Kickback' | 'CrossVote' | 'TenderRig' | 'StrategyLeak' | 'Defection' | 'BillDilution';
  slushOfferCr: number;
  whiteOfferCr: number;
  exposureDelta: number;
  loyaltyDelta: number;
  popDelta: number;
  expiresTurn: number;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Exposed';
}

export interface BusinessAsset {
  id: string;
  name: string;
  sector: 'Real Estate' | 'Infra Contracting' | 'Private News Channel' | 'Agro-Logistics' | 'Renewable Energy' | 'Benami Shell';
  owned: boolean;
  level: number; // 1-3
  purchaseCostCr: number;
  monthlyWhiteCr: number;
  monthlySlushCr: number;
  conflictRisk: number; // Added per turn when in govt
  mediaBoost: number; // Boosts pro-player media slant
  underRaid: boolean;
  description: string;
}

export interface CourtCase {
  id: string;
  title: string;
  agency: 'ED' | 'CBI' | 'Supreme Court' | 'High Court' | 'Election Commission' | 'Income Tax';
  target: 'Player' | 'Rival';
  targetName: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  stage: 'Preliminary Inquiry' | 'Chargesheet Filed' | 'Trial Hearings' | 'High Court Stay' | 'Supreme Court Appeal' | 'Dismissed' | 'Convicted';
  convictionRisk: number; // 0-100
  advocateTier: 'None' | 'Local Counsel' | 'Senior Advocate' | 'Constitutional Luminary';
  bailStatus: 'Not Required' | 'Anticipatory Bail' | 'Regular Bail' | 'Custody';
  monthsRemaining: number;
}

export interface SocialPost {
  id: string;
  author: string;
  handle: string;
  roleTag: string;
  content: string;
  hashtag: string;
  likes: number;
  reposts: number;
  sentiment: 'Supportive' | 'Hostile' | 'Neutral' | 'Viral';
  timestamp: string;
}

export interface TVNetwork {
  id: string;
  name: string;
  anchor: string;
  slant: 'Pro-Govt Primetime' | 'Fierce Opposition Debate' | 'Independent Investigative' | 'Business News';
  trpRating: number;
  playerFavorability: number; // 0-100
  lastInterviewTurn: number;
}

export interface LiveInterview {
  networkId: string;
  networkName: string;
  anchor: string;
  slant: string;
  currentQuestionIndex: number;
  questions: {
    question: string;
    context: string;
    answered: boolean;
    playerResponse?: string;
    anchorReaction?: string;
    popDelta?: number;
    trpDelta?: number;
  }[];
  completed: boolean;
  totalPopDelta: number;
  totalTrp: number;
}

export interface ConstituencyProject {
  id: string;
  name: string;
  category: 'Roads & Highways' | 'District Hospital' | 'Schools & Colleges' | 'Drinking Water' | 'Industrial Park' | 'Disaster Relief';
  costCr: number;
  progress: number; // 0-100
  status: 'Planned' | 'In Progress' | 'Completed' | 'Scandal Hit';
  skimmedKickback: boolean;
  seatPopReward: number;
}

export interface NationalKPIs {
  gdpGrowth: number; // % e.g. 6.8
  inflation: number; // % e.g. 5.1
  unemployment: number; // % e.g. 7.4
  socialHarmony: number; // 0-100
  security: number; // 0-100
  environment: number; // 0-100
  fiscalDeficit: number; // % of GDP e.g. 5.4
}

export interface VoterBlocs {
  farmers: number; // 0-100
  youth: number; // 0-100
  urbanMiddle: number; // 0-100
  corporate: number; // 0-100
  ruralPoor: number; // 0-100
  minorities: number; // 0-100
}

export interface PolicySliders {
  economyProBusiness: number; // 0-100
  agricultureSubsidy: number; // 0-100
  welfareSpending: number; // 0-100
  infrastructureCapex: number; // 0-100
  defenseBudget: number; // 0-100
  educationHealth: number; // 0-100
  taxationRate: number; // 0-100
}

export interface CrisisEvent {
  id: string;
  title: string;
  severity: 'High' | 'Critical' | 'Constitutional';
  category: 'Economy' | 'Security' | 'Disaster' | 'Scandal' | 'Coalition' | 'Judiciary' | 'Ministry';
  summary: string;
  affectedMinistryId?: MinistryId;
  resolved: boolean;
  turnTriggered: number;
  options: {
    id: string;
    label: string;
    costWhiteCr?: number;
    costPartyCr?: number;
    popDelta: number;
    partyTrustDelta: number;
    exposureDelta?: number;
    kpiDelta?: Partial<NationalKPIs>;
    outcomeText: string;
  }[];
}

export interface NewsItem {
  id: string;
  turn: number;
  dateLabel: string;
  headline: string;
  category: 'Parliament' | 'Politics' | 'Economy' | 'Courts' | 'Media' | 'Crisis' | 'Election';
  impactSummary?: string;
}

export interface IntelEntry {
  id: string;
  actor: string;
  partyShort: string;
  action: string;
  effect: string;
  threatLevel: 'Low' | 'Medium' | 'High';
}

export interface ElectionResult {
  turn: number;
  dateLabel: string;
  reason: 'Scheduled General Election' | 'Snap Election after Floor Test';
  partySeats: Record<string, number>;
  winnerPartyId: string;
  winnerCoalitionSeats: number;
  playerWonSeat: boolean;
  playerPreviousRole: StartingMode;
  playerNewRole: StartingMode;
  summary: string;
}

export interface PlayerProfile {
  name: string;
  role: StartingMode;
  partyId: string;
  homeStateId: string;
  homeConstituencyId: string;
  ideology: Ideology;
  assignedMinistryId: MinistryId | null;
  seniority: number; // 1-100
  whipFavor: number; // 0-100
  mediaBuzz: number; // 0-100
  cleanImage: number; // 0-100
  corruptionExposure: number; // 0-100
  auditRisk: number; // 0-100
  inCustodyTurns: number; // >0 means judicial custody
  sympathyWave: number; // 0-30 bonus when in custody or targeted
  isSuspendedFromParty: boolean;
  mpladsRemainingCr: number;
}

export interface PlayerMetrics {
  constituencyPop: number; // 0-100
  nationalPop: number; // 0-100
  partyTrust: number; // 0-100
  cadreSupport: number; // 0-100
  loyalMPs: number; // Exact count of MPs personally loyal to player
}

export interface Finances {
  whiteWealthCr: number;
  slushFundCr: number;
  partyTreasuryCr: number;
}

export interface GameState {
  version: number;
  turn: number; // Starts at 1
  month: number; // 1-12
  year: number; // Starts at 2026
  monthsToElection: number; // 60-month cycle (starts at 48 or 60)
  actionPoints: number;
  maxActionPoints: number;
  session: ParliamentSession;
  micGrantedThisTurn: boolean;
  micRequestsThisTurn: number;
  rulingPartyId: string;
  coalitionPartnerIds: string[];
  grandAllianceIds: string[];
  player: PlayerProfile;
  metrics: PlayerMetrics;
  finances: Finances;
  kpis: NationalKPIs;
  voterBlocs: VoterBlocs;
  policies: PolicySliders;
  parties: Party[];
  states: StateData[];
  constituencies: Constituency[];
  ministries: Ministry[];
  bills: Bill[];
  npcs: NPCLeader[];
  secretDeals: SecretDeal[];
  businesses: BusinessAsset[];
  courtCases: CourtCase[];
  socialFeed: SocialPost[];
  tvNetworks: TVNetwork[];
  activeInterview: LiveInterview | null;
  constituencyProjects: ConstituencyProject[];
  crises: CrisisEvent[];
  newsTicker: NewsItem[];
  turnBriefing: IntelEntry[];
  lastElectionResult: ElectionResult | null;
  aiModel: AIModelId;
  aiHistory: { id: string; turn: number; prompt: string; narrative: string; source: 'gemini' | 'fallback'; model: string }[];
}

export interface NewGameConfig {
  leaderName: string;
  mode: StartingMode;
  partyId: string;
  homeStateId: string;
  homeConstituencyId: string;
  ideology: Ideology;
  ministryId?: MinistryId;
}

export interface AIActionResult {
  narrative: string;
  headline: string;
  socialPost: {
    author: string;
    handle: string;
    content: string;
    hashtag: string;
    sentiment: 'Supportive' | 'Hostile' | 'Neutral' | 'Viral';
  };
  deltas: {
    constituencyPop?: number;
    nationalPop?: number;
    partyTrust?: number;
    cadreSupport?: number;
    loyalMPs?: number;
    whiteWealthCr?: number;
    slushFundCr?: number;
    partyTreasuryCr?: number;
    corruptionExposure?: number;
    mediaBuzz?: number;
    gdpGrowth?: number;
    inflation?: number;
    unemployment?: number;
    socialHarmony?: number;
    security?: number;
  };
  newCourtCase?: {
    title: string;
    agency: 'ED' | 'CBI' | 'Supreme Court' | 'High Court' | 'Election Commission' | 'Income Tax';
    severity: 'Low' | 'Medium' | 'High' | 'Critical';
  } | null;
  newBill?: {
    title: string;
    shortCode: string;
    category: 'Constitutional' | 'Economic' | 'Social' | 'Governance' | 'Security' | 'Custom';
    summary: string;
    impacts: BillImpacts;
  } | null;
  newCrisis?: {
    title: string;
    severity: 'High' | 'Critical' | 'Constitutional';
    category: 'Economy' | 'Security' | 'Disaster' | 'Scandal' | 'Coalition' | 'Judiciary' | 'Ministry';
    summary: string;
    options: {
      id: string;
      label: string;
      popDelta: number;
      partyTrustDelta: number;
      exposureDelta?: number;
      outcomeText: string;
    }[];
  } | null;
  interviewQuestions?: { question: string; context: string }[] | null;
  anchorReaction?: string | null;
  source: 'gemini' | 'fallback';
  modelUsed: string;
  errorMessage?: string;
}
