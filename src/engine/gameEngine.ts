import {
  BILLS_SEED,
  BUSINESSES_SEED,
  CONSTITUENCIES_SEED,
  CONSTITUENCY_PROJECTS_SEED,
  COURT_CASES_SEED,
  INITIAL_SOCIAL_FEED,
  MINISTRIES_SEED,
  MONTH_NAMES,
  NPCS_SEED,
  ORGANIC_CRISIS_POOL,
  PARTIES_SEED,
  SECRET_DEALS_SEED,
  STATES_SEED,
  TV_NETWORKS_SEED,
} from '../data/indiaData';
import type {
  AIActionResult,
  Bill,
  CrisisEvent,
  ElectionResult,
  GameState,
  IntelEntry,
  MinistryId,
  NewGameConfig,
  ParliamentSession,
  SecretDeal,
  StartingMode,
} from '../types/game';

export const TOTAL_LOK_SABHA_SEATS = 543;
export const MAJORITY_MARK = 272;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function formatDateLabel(month: number, year: number): string {
  return `${MONTH_NAMES[(month - 1) % 12]} ${year}`;
}

export function getSessionForMonth(month: number): ParliamentSession {
  if (month >= 2 && month <= 4) return 'Budget';
  if (month === 7 || month === 8) return 'Monsoon';
  if (month === 11 || month === 12) return 'Winter';
  return 'Recess';
}

export function getRoleLabel(role: StartingMode, ministryName?: string | null): string {
  switch (role) {
    case 'PM':
      return 'Prime Minister';
    case 'LOP':
      return 'Leader of Opposition';
    case 'MINISTER':
      return ministryName ? `Union Minister (${ministryName.replace('Ministry of ', '')})` : 'Cabinet Minister';
    case 'MP':
      return 'Member of Parliament';
  }
}

export function createInitialGameState(config: NewGameConfig): GameState {
  const parties = structuredClone(PARTIES_SEED);
  const states = structuredClone(STATES_SEED);
  const constituencies = structuredClone(CONSTITUENCIES_SEED);
  const ministries = structuredClone(MINISTRIES_SEED);
  const bills = structuredClone(BILLS_SEED);
  const npcs = structuredClone(NPCS_SEED);
  const secretDeals = structuredClone(SECRET_DEALS_SEED);
  const businesses = structuredClone(BUSINESSES_SEED);
  const courtCases = structuredClone(COURT_CASES_SEED);
  const tvNetworks = structuredClone(TV_NETWORKS_SEED);
  const constituencyProjects = structuredClone(CONSTITUENCY_PROJECTS_SEED);
  const socialFeed = structuredClone(INITIAL_SOCIAL_FEED);

  const chosenParty = parties.find((p) => p.id === config.partyId) ?? parties[0];
  let rulingPartyId = 'brld';
  let coalitionPartnerIds = ['brld', 'sjp'];
  let grandAllianceIds = ['idc', 'sjm', 'nkf'];

  if (config.mode === 'PM') {
    rulingPartyId = chosenParty.id;
    if (chosenParty.id === 'brld') {
      coalitionPartnerIds = ['brld', 'sjp'];
      grandAllianceIds = ['idc', 'sjm', 'nkf'];
    } else if (chosenParty.id === 'idc') {
      coalitionPartnerIds = ['idc', 'sjm', 'nkf'];
      grandAllianceIds = ['brld', 'sjp'];
      // Adjust initial seats so player's ruling coalition holds majority
      parties.forEach((p) => {
        if (p.id === 'idc') p.seats = 165;
        if (p.id === 'sjm') p.seats = 78;
        if (p.id === 'nkf') p.seats = 52;
        if (p.id === 'brld') p.seats = 216;
        if (p.id === 'sjp') p.seats = 32;
      });
    } else {
      // Regional/Ideological/New party leading a coalition government
      coalitionPartnerIds = [chosenParty.id, 'idc', 'sjm'].filter((v, i, a) => a.indexOf(v) === i);
      grandAllianceIds = parties.map((p) => p.id).filter((id) => !coalitionPartnerIds.includes(id));
      parties.forEach((p) => {
        if (p.id === chosenParty.id) p.seats = Math.max(p.seats, 118);
        if (p.id === 'brld' && chosenParty.id !== 'brld') p.seats = 195;
      });
      // Normalize total seats to 543
      normalizePartySeats(parties);
    }
  } else if (config.mode === 'LOP') {
    if (chosenParty.id === 'brld') {
      rulingPartyId = 'idc';
      coalitionPartnerIds = ['idc', 'sjm', 'nkf'];
      grandAllianceIds = ['brld', 'sjp'];
      parties.forEach((p) => {
        if (p.id === 'idc') p.seats = 170;
        if (p.id === 'sjm') p.seats = 76;
        if (p.id === 'nkf') p.seats = 50;
        if (p.id === 'brld') p.seats = 215;
        if (p.id === 'sjp') p.seats = 32;
      });
    } else {
      rulingPartyId = 'brld';
      coalitionPartnerIds = ['brld', 'sjp'];
      grandAllianceIds = [chosenParty.id, ...['idc', 'sjm', 'nkf'].filter((id) => id !== chosenParty.id)];
    }
  } else if (config.mode === 'MINISTER') {
    // Minister must belong to ruling coalition
    if (!coalitionPartnerIds.includes(chosenParty.id)) {
      coalitionPartnerIds = [rulingPartyId, chosenParty.id];
      grandAllianceIds = parties.map((p) => p.id).filter((id) => !coalitionPartnerIds.includes(id));
    }
  }

  // Configure Ministry control based on role
  const assignedMinistryId: MinistryId | null =
    config.mode === 'MINISTER' ? config.ministryId ?? 'railways' : null;

  ministries.forEach((m) => {
    if (config.mode === 'PM') {
      m.isPlayerControlled = true;
      m.ministerPartyId = coalitionPartnerIds.includes(m.ministerPartyId) ? m.ministerPartyId : rulingPartyId;
    } else if (config.mode === 'MINISTER' && m.id === assignedMinistryId) {
      m.isPlayerControlled = true;
      m.ministerName = config.leaderName;
      m.ministerPartyId = chosenParty.id;
    } else {
      m.isPlayerControlled = false;
    }
  });

  // Assign player as MP of home constituency
  const homeConst = constituencies.find((c) => c.id === config.homeConstituencyId) ?? constituencies[0];
  homeConst.mpName = config.leaderName;
  homeConst.incumbentPartyId = chosenParty.id;
  homeConst.seatPopularity = config.mode === 'PM' ? 68 : config.mode === 'LOP' ? 63 : config.mode === 'MINISTER' ? 60 : 54;

  // Adjust starting metrics & finances by role
  const startingMetrics = {
    PM: { constituencyPop: 68, nationalPop: 58, partyTrust: 78, cadreSupport: 74, loyalMPs: Math.round(chosenParty.seats * 0.55) },
    LOP: { constituencyPop: 63, nationalPop: 51, partyTrust: 72, cadreSupport: 66, loyalMPs: Math.round(chosenParty.seats * 0.48) },
    MINISTER: { constituencyPop: 60, nationalPop: 46, partyTrust: 64, cadreSupport: 54, loyalMPs: 14 },
    MP: { constituencyPop: 54, nationalPop: 29, partyTrust: 48, cadreSupport: 46, loyalMPs: 3 },
  }[config.mode];

  const startingFinances = {
    PM: { whiteWealthCr: 45, slushFundCr: 65, partyTreasuryCr: chosenParty.treasury },
    LOP: { whiteWealthCr: 32, slushFundCr: 40, partyTreasuryCr: chosenParty.treasury },
    MINISTER: { whiteWealthCr: 28, slushFundCr: 30, partyTreasuryCr: Math.round(chosenParty.treasury * 0.35) },
    MP: { whiteWealthCr: 14, slushFundCr: 12, partyTreasuryCr: 45 },
  }[config.mode];

  const startingSeniority = { PM: 92, LOP: 84, MINISTER: 62, MP: 28 }[config.mode];
  const startingWhipFavor = { PM: 95, LOP: 90, MINISTER: 65, MP: 42 }[config.mode];
  const startingMediaBuzz = { PM: 82, LOP: 74, MINISTER: 55, MP: 30 }[config.mode];

  // Ensure home state reflects player's standing
  const homeState = states.find((s) => s.id === config.homeStateId) ?? states[0];
  homeState.playerStatePop = clamp(startingMetrics.constituencyPop - 4, 30, 85);

  const initialCrisis: CrisisEvent = {
    id: 'crisis_init_1',
    title: 'Parliamentary Floor Deadlock Over Agricultural Market Reform',
    severity: 'High',
    category: 'Economy',
    affectedMinistryId: 'agriculture',
    summary:
      'State farm unions and opposition benches are demanding a binding MSP clause before letting the Budget Session legislative list proceed.',
    resolved: false,
    turnTriggered: 1,
    options: [
      {
        id: 'init_opt_talks',
        label: 'Invite farm leaders & Opposition floor chiefs for structured talks',
        popDelta: 3,
        partyTrustDelta: 1,
        kpiDelta: { socialHarmony: 4 },
        outcomeText: 'Your conciliatory opening wins editorial praise and lowers temperature in the Well of the House.',
      },
      {
        id: 'init_opt_push',
        label: 'Push hard for market reform & whip party MPs to stand firm',
        popDelta: 1,
        partyTrustDelta: 4,
        kpiDelta: { gdpGrowth: 0.2, socialHarmony: -3 },
        outcomeText: 'Corporate India cheers decisive reformism while rural booths grow vocal.',
      },
    ],
  };

  const month = 2; // Start in February (Budget Session!)
  const year = 2026;
  const dateLabel = formatDateLabel(month, year);

  return {
    version: 1,
    turn: 1,
    month,
    year,
    monthsToElection: 48,
    actionPoints: 5,
    maxActionPoints: 5,
    session: getSessionForMonth(month),
    micGrantedThisTurn: config.mode === 'PM' || config.mode === 'LOP',
    micRequestsThisTurn: 0,
    rulingPartyId,
    coalitionPartnerIds,
    grandAllianceIds,
    player: {
      name: config.leaderName.trim() || 'Aarav Kulkarni',
      role: config.mode,
      partyId: chosenParty.id,
      homeStateId: homeState.id,
      homeConstituencyId: homeConst.id,
      ideology: config.ideology,
      assignedMinistryId,
      seniority: startingSeniority,
      whipFavor: startingWhipFavor,
      mediaBuzz: startingMediaBuzz,
      cleanImage: 74,
      corruptionExposure: 12,
      auditRisk: 10,
      inCustodyTurns: 0,
      sympathyWave: 0,
      isSuspendedFromParty: false,
      mpladsRemainingCr: 15,
    },
    metrics: startingMetrics,
    finances: startingFinances,
    kpis: {
      gdpGrowth: 6.8,
      inflation: 5.1,
      unemployment: 7.4,
      socialHarmony: 62,
      security: 71,
      environment: 49,
      fiscalDeficit: 5.3,
    },
    voterBlocs: {
      farmers: 50,
      youth: 52,
      urbanMiddle: 55,
      corporate: 61,
      ruralPoor: 54,
      minorities: 46,
    },
    policies: {
      economyProBusiness: 62,
      agricultureSubsidy: 54,
      welfareSpending: 58,
      infrastructureCapex: 70,
      defenseBudget: 66,
      educationHealth: 52,
      taxationRate: 50,
    },
    parties,
    states,
    constituencies,
    ministries,
    bills,
    npcs,
    secretDeals,
    businesses,
    courtCases,
    socialFeed,
    tvNetworks,
    activeInterview: null,
    constituencyProjects,
    crises: [initialCrisis],
    newsTicker: [
      {
        id: 'news_init_1',
        turn: 1,
        dateLabel,
        headline: `Budget Session opens in Sansad Bhavan; ${config.leaderName} takes floor as ${getRoleLabel(
          config.mode,
          assignedMinistryId ? ministries.find((m) => m.id === assignedMinistryId)?.name : null
        )}.`,
        category: 'Parliament',
        impactSummary: 'Budget Session active · 543-seat Lok Sabha in session',
      },
      {
        id: 'news_init_2',
        turn: 1,
        dateLabel,
        headline: 'Election Commission releases preliminary delimitation & voter roll schedule for next national cycle.',
        category: 'Election',
      },
    ],
    turnBriefing: [
      {
        id: 'intel_init_1',
        actor: 'Siddharth Vardhan',
        partyShort: 'IDC',
        action: 'Coordinating joint opposition floor strategy across regional allies.',
        effect: 'Watch floor margin on upcoming economic bills.',
        threatLevel: 'Medium',
      },
      {
        id: 'intel_init_2',
        actor: 'Vikramaditya Deshmukh',
        partyShort: 'SJP',
        action: 'Sounding out regional MPs on special Maharashtra & Andhra infrastructure packages.',
        effect: 'Coalition leverage rising in western & southern benches.',
        threatLevel: 'Low',
      },
    ],
    lastElectionResult: null,
    aiModel: 'gemini-4-hydrogen',
    aiHistory: [],
  };
}

function normalizePartySeats(parties: { seats: number }[]): void {
  const sum = parties.reduce((acc, p) => acc + p.seats, 0);
  if (sum === TOTAL_LOK_SABHA_SEATS || sum === 0) return;
  const scaled = parties.map((p) => (p.seats / sum) * TOTAL_LOK_SABHA_SEATS);
  const floors = scaled.map((v) => Math.floor(v));
  let remainder = TOTAL_LOK_SABHA_SEATS - floors.reduce((a, b) => a + b, 0);
  const indices = scaled
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder; k++) {
    floors[indices[k].i] += 1;
  }
  parties.forEach((p, idx) => {
    p.seats = floors[idx];
  });
}

/**
 * Projects 543 Lok Sabha seats proportionally from all 17 major states,
 * incorporating player popularity, party strength, cadre support, and sympathy wave.
 */
export function calculateLokSabhaProjection(state: GameState): {
  byParty: Record<string, number>;
  byState: Record<string, Record<string, number>>;
  rulingCoalitionSeats: number;
  oppositionAllianceSeats: number;
  playerPartySeats: number;
} {
  const rawPartySeats: Record<string, number> = {};
  state.parties.forEach((p) => {
    rawPartySeats[p.id] = 0;
  });

  const byState: Record<string, Record<string, number>> = {};
  const playerBoost =
    (state.metrics.nationalPop - 50) * 0.25 +
    (state.metrics.cadreSupport - 50) * 0.12 +
    state.player.sympathyWave * 0.35 -
    Math.max(0, state.player.corruptionExposure - 45) * 0.2;

  for (const st of state.states) {
    const adjustedWeights: Record<string, number> = {};
    let totalWeight = 0;
    for (const p of state.parties) {
      let base = st.partyStrength[p.id] ?? 5;
      if (p.id === state.player.partyId) {
        const stateBonus = (st.playerStatePop - 50) * 0.28 + playerBoost;
        base = Math.max(3, base + stateBonus);
      }
      // First-past-the-post amplification (exponent 1.45) simulates Indian Lok Sabha wave dynamics
      const fptpScore = Math.pow(Math.max(1, base), 1.45);
      adjustedWeights[p.id] = fptpScore;
      totalWeight += fptpScore;
    }

    const stateSeatMap: Record<string, number> = {};
    const exacts = state.parties.map((p) => ({
      id: p.id,
      exact: (adjustedWeights[p.id] / totalWeight) * st.totalSeats,
    }));
    const floors = exacts.map((e) => ({ id: e.id, seats: Math.floor(e.exact), frac: e.exact - Math.floor(e.exact) }));
    let rem = st.totalSeats - floors.reduce((a, b) => a + b.seats, 0);
    floors.sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < rem; i++) {
      floors[i].seats += 1;
    }
    floors.forEach((f) => {
      stateSeatMap[f.id] = f.seats;
      rawPartySeats[f.id] = (rawPartySeats[f.id] ?? 0) + f.seats;
    });
    byState[st.id] = stateSeatMap;
  }

  // Scale 490 tracked seats proportionally to 543 Lok Sabha seats
  const sumRaw = Object.values(rawPartySeats).reduce((a, b) => a + b, 0);
  const scaledList = state.parties.map((p) => {
    const exact = (rawPartySeats[p.id] / Math.max(1, sumRaw)) * TOTAL_LOK_SABHA_SEATS;
    return { id: p.id, seats: Math.floor(exact), frac: exact - Math.floor(exact) };
  });
  let rem543 = TOTAL_LOK_SABHA_SEATS - scaledList.reduce((a, b) => a + b.seats, 0);
  scaledList.sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < rem543; i++) {
    scaledList[i].seats += 1;
  }

  const byParty: Record<string, number> = {};
  scaledList.forEach((item) => {
    byParty[item.id] = item.seats;
  });

  const rulingCoalitionSeats = state.coalitionPartnerIds.reduce((sum, id) => sum + (byParty[id] ?? 0), 0);
  const oppositionAllianceSeats = state.grandAllianceIds.reduce((sum, id) => sum + (byParty[id] ?? 0), 0);
  const playerPartySeats = byParty[state.player.partyId] ?? 0;

  return {
    byParty,
    byState,
    rulingCoalitionSeats,
    oppositionAllianceSeats,
    playerPartySeats,
  };
}

export function calculateSpeakerMicChance(state: GameState): number {
  if (state.player.role === 'PM' || state.player.role === 'LOP') return 100;
  if (state.player.role === 'MINISTER') {
    return clamp(Math.round(58 + state.player.seniority * 0.25 + state.player.whipFavor * 0.2), 45, 96);
  }
  // Local MP / backbencher
  return clamp(
    Math.round(
      20 +
        state.player.seniority * 0.25 +
        state.player.whipFavor * 0.35 +
        state.player.mediaBuzz * 0.25 +
        state.micRequestsThisTurn * 10
    ),
    18,
    92
  );
}

export function getTenthScheduleStatus(state: GameState): {
  partySeats: number;
  requiredForSplit: number;
  loyalMPs: number;
  canLegallySplit: boolean;
} {
  const party = state.parties.find((p) => p.id === state.player.partyId);
  const partySeats = Math.max(1, party?.seats ?? 1);
  const requiredForSplit = Math.ceil((partySeats * 2) / 3);
  return {
    partySeats,
    requiredForSplit,
    loyalMPs: state.metrics.loyalMPs,
    canLegallySplit: state.metrics.loyalMPs >= requiredForSplit,
  };
}

export function evaluateBillVote(
  state: GameState,
  billId: string,
  playerVote: 'Aye' | 'No' | 'Abstain'
): {
  nextState: GameState;
  passed: boolean;
  ayes: number;
  noes: number;
  whipDefied: boolean;
  disqualificationWarning: string | null;
} {
  const next = structuredClone(state);
  const bill = next.bills.find((b) => b.id === billId);
  if (!bill) {
    return { nextState: state, passed: false, ayes: 0, noes: 0, whipDefied: false, disqualificationWarning: null };
  }

  const rulingSeats = next.coalitionPartnerIds.reduce(
    (sum, id) => sum + (next.parties.find((p) => p.id === id)?.seats ?? 0),
    0
  );
  const isRulingBill = next.coalitionPartnerIds.includes(bill.sponsorPartyId);
  const expectedPartyVote: 'Aye' | 'No' =
    bill.sponsorPartyId === next.player.partyId ||
    (isRulingBill && next.coalitionPartnerIds.includes(next.player.partyId))
      ? 'Aye'
      : 'No';

  const whipDefied = bill.whipIssued && playerVote !== expectedPartyVote && next.player.role !== 'PM';
  let disqualificationWarning: string | null = null;

  const tenth = getTenthScheduleStatus(next);
  if (whipDefied) {
    if (tenth.canLegallySplit) {
      disqualificationWarning =
        'You defied the Party Whip, but your 2/3rds faction strength shields you under the 10th Schedule!';
      next.metrics.partyTrust = clamp(next.metrics.partyTrust - 12, 0, 100);
    } else {
      disqualificationWarning =
        '10th Schedule Violation! Party Whip issued a show-cause notice for defying the floor whip without a 2/3rds faction.';
      next.metrics.partyTrust = clamp(next.metrics.partyTrust - 22, 0, 100);
      next.player.whipFavor = clamp(next.player.whipFavor - 30, 0, 100);
      if (next.metrics.partyTrust < 25) {
        next.player.isSuspendedFromParty = true;
      }
    }
  }

  // Calculate floor tally
  const poachedBonus = next.npcs.filter((n) => n.isPoached).reduce((s, n) => s + n.seatStrength, 0);
  const amendmentBonus = bill.amendmentsAccepted * 16;
  const playerFactionSwing =
    playerVote === 'Aye' ? next.metrics.loyalMPs : playerVote === 'No' ? -next.metrics.loyalMPs : 0;

  let baseAyes = isRulingBill ? rulingSeats - 10 + amendmentBonus : TOTAL_LOK_SABHA_SEATS - rulingSeats - 14 + amendmentBonus;
  if (next.player.role === 'PM' && playerVote === 'Aye') baseAyes += 14 + poachedBonus;
  if (next.player.role === 'LOP' && playerVote === 'No') baseAyes -= 12 + poachedBonus;
  baseAyes += Math.round(playerFactionSwing * 0.6);

  const ayes = clamp(Math.round(baseAyes), 65, TOTAL_LOK_SABHA_SEATS - 40);
  const noes = clamp(TOTAL_LOK_SABHA_SEATS - ayes - 18, 30, TOTAL_LOK_SABHA_SEATS - ayes);
  const passed = ayes > noes;

  bill.ayes = ayes;
  bill.noes = noes;
  bill.stage = passed ? 'Passed' : 'Defeated';

  if (passed) {
    if (bill.impacts.gdp) next.kpis.gdpGrowth = round1(clamp(next.kpis.gdpGrowth + bill.impacts.gdp, 1.5, 11.5));
    if (bill.impacts.inflation) next.kpis.inflation = round1(clamp(next.kpis.inflation + bill.impacts.inflation, 1.5, 14));
    if (bill.impacts.unemployment)
      next.kpis.unemployment = round1(clamp(next.kpis.unemployment + bill.impacts.unemployment, 2, 16));
    if (bill.impacts.socialHarmony)
      next.kpis.socialHarmony = clamp(next.kpis.socialHarmony + bill.impacts.socialHarmony, 10, 100);
    if (bill.impacts.security) next.kpis.security = clamp(next.kpis.security + bill.impacts.security, 10, 100);
    if (bill.impacts.environment)
      next.kpis.environment = clamp(next.kpis.environment + bill.impacts.environment, 10, 100);
    if (bill.impacts.fiscalDeficit)
      next.kpis.fiscalDeficit = round1(clamp(next.kpis.fiscalDeficit + bill.impacts.fiscalDeficit, 2.5, 9.5));
    if (bill.impacts.nationalPop) {
      const sign = playerVote === 'No' ? -0.5 : 1;
      next.metrics.nationalPop = clamp(Math.round(next.metrics.nationalPop + bill.impacts.nationalPop * sign), 0, 100);
    }
    if (bill.impacts.blocs) {
      (Object.keys(bill.impacts.blocs) as (keyof typeof next.voterBlocs)[]).forEach((k) => {
        const delta = bill.impacts.blocs?.[k] ?? 0;
        next.voterBlocs[k] = clamp(next.voterBlocs[k] + delta, 5, 100);
      });
    }
  }

  next.newsTicker.unshift({
    id: `news_bill_${Date.now()}`,
    turn: next.turn,
    dateLabel: formatDateLabel(next.month, next.year),
    headline: `Sansad Division: "${bill.title}" ${passed ? 'PASSED' : 'DEFEATED'} (${ayes} Ayes – ${noes} Noes).`,
    category: 'Parliament',
    impactSummary: whipDefied ? 'Whip defiance recorded under 10th Schedule' : 'Recorded in Lok Sabha Bulletin',
  });

  return { nextState: next, passed, ayes, noes, whipDefied, disqualificationWarning };
}

export function resolveElection(
  state: GameState,
  reason: 'Scheduled General Election' | 'Snap Election after Floor Test'
): GameState {
  const next = structuredClone(state);
  const projection = calculateLokSabhaProjection(next);

  // Update party seat counts from live projection
  next.parties.forEach((p) => {
    p.seats = projection.byParty[p.id] ?? p.seats;
  });

  const rulingSeats = next.coalitionPartnerIds.reduce((s, id) => s + (projection.byParty[id] ?? 0), 0);
  const oppSeats = next.grandAllianceIds.reduce((s, id) => s + (projection.byParty[id] ?? 0), 0);

  const playerWonSeat = next.metrics.constituencyPop >= 40;
  const previousRole = next.player.role;
  const playerInOldRuling = next.coalitionPartnerIds.includes(next.player.partyId);

  let winnerPartyId: string;
  let winnerCoalitionSeats: number;
  let newRulingIds: string[];
  let newOppIds: string[];

  if (rulingSeats >= oppSeats) {
    winnerCoalitionSeats = rulingSeats;
    newRulingIds = [...next.coalitionPartnerIds];
    newOppIds = [...next.grandAllianceIds];
  } else {
    winnerCoalitionSeats = oppSeats;
    newRulingIds = [...next.grandAllianceIds];
    newOppIds = [...next.coalitionPartnerIds];
  }

  // Largest party in winning coalition forms government
  const sortedWinners = [...newRulingIds].sort((a, b) => (projection.byParty[b] ?? 0) - (projection.byParty[a] ?? 0));
  winnerPartyId = sortedWinners[0] ?? next.parties[0].id;

  next.rulingPartyId = winnerPartyId;
  next.coalitionPartnerIds = newRulingIds;
  next.grandAllianceIds = newOppIds;

  const playerCoalitionWon = newRulingIds.includes(next.player.partyId);
  let newRole: StartingMode = previousRole;

  if (!playerWonSeat) {
    // Lost own Lok Sabha seat -> transition to Rajya Sabha / Opposition MP rebuild (NEVER Game Over!)
    newRole = 'MP';
    next.player.assignedMinistryId = null;
    next.metrics.constituencyPop = Math.max(38, next.metrics.constituencyPop);
  } else if (playerCoalitionWon) {
    if (previousRole === 'PM' || previousRole === 'LOP') {
      newRole = 'PM';
      next.player.assignedMinistryId = null;
    } else if (previousRole === 'MINISTER') {
      newRole = 'MINISTER';
    } else {
      // Backbencher MP whose party won & has high party trust gets elevated to Minister
      if (next.metrics.partyTrust >= 70) {
        newRole = 'MINISTER';
        next.player.assignedMinistryId = 'railways';
      } else {
        newRole = 'MP';
      }
    }
  } else {
    // Player's side lost power -> seamless transition into Opposition!
    if (previousRole === 'PM' || previousRole === 'LOP' || next.metrics.partyTrust >= 65) {
      newRole = 'LOP';
    } else {
      newRole = 'MP';
    }
    next.player.assignedMinistryId = null;
  }

  next.player.role = newRole;
  // Sync ministry control to new role
  next.ministries.forEach((m) => {
    if (newRole === 'PM') {
      m.isPlayerControlled = true;
    } else if (newRole === 'MINISTER' && m.id === next.player.assignedMinistryId) {
      m.isPlayerControlled = true;
      m.ministerName = next.player.name;
    } else {
      m.isPlayerControlled = false;
    }
  });

  const winnerParty = next.parties.find((p) => p.id === winnerPartyId);
  const summary = playerCoalitionWon
    ? playerWonSeat
      ? `${winnerParty?.name} alliance captured ${winnerCoalitionSeats}/543 seats. You retained your seat and take oath as ${getRoleLabel(newRole)}.`
      : `Your alliance won ${winnerCoalitionSeats} seats, but you lost your home constituency and re-enter Parliament via Rajya Sabha to rebuild.`
    : `Power shifts in New Delhi! ${winnerParty?.name} alliance won ${winnerCoalitionSeats}/543 seats. You seamlessly transition to ${getRoleLabel(newRole)} to challenge the new government.`;

  const result: ElectionResult = {
    turn: next.turn,
    dateLabel: formatDateLabel(next.month, next.year),
    reason,
    partySeats: projection.byParty,
    winnerPartyId,
    winnerCoalitionSeats,
    playerWonSeat,
    playerPreviousRole: previousRole,
    playerNewRole: newRole,
    summary,
  };

  next.lastElectionResult = result;
  next.monthsToElection = 60;
  next.newsTicker.unshift({
    id: `news_elec_${Date.now()}`,
    turn: next.turn,
    dateLabel: result.dateLabel,
    headline: `ELECTION VERDICT: ${winnerParty?.shortName} Alliance wins ${winnerCoalitionSeats}/543 seats!`,
    category: 'Election',
    impactSummary: playerInOldRuling && !playerCoalitionWon ? 'Seamless transition to Opposition bench' : summary,
  });

  return next;
}

export function processTurnAdvance(state: GameState): GameState {
  let next = structuredClone(state);

  // 1. Advance calendar & parliament session
  next.turn += 1;
  next.month += 1;
  if (next.month > 12) {
    next.month = 1;
    next.year += 1;
    next.player.mpladsRemainingCr = Math.min(25, next.player.mpladsRemainingCr + 5);
  }
  next.monthsToElection = Math.max(0, next.monthsToElection - 1);
  next.session = getSessionForMonth(next.month);
  next.micRequestsThisTurn = 0;

  // Handle judicial custody countdown
  if (next.player.inCustodyTurns > 0) {
    next.player.inCustodyTurns -= 1;
    next.maxActionPoints = next.player.inCustodyTurns > 0 ? 3 : 5;
    next.player.sympathyWave = clamp(next.player.sympathyWave + 3, 0, 24);
  } else {
    next.maxActionPoints = 5;
    next.player.sympathyWave = Math.max(0, next.player.sympathyWave - 2);
  }
  next.actionPoints = next.maxActionPoints;
  next.micGrantedThisTurn = next.player.role === 'PM' || next.player.role === 'LOP';

  const dateLabel = formatDateLabel(next.month, next.year);

  // 2. Policy & Governance Macro Effects
  const p = next.policies;
  const gdpDelta = (p.economyProBusiness - 55) * 0.008 + (p.infrastructureCapex - 60) * 0.007 - (p.taxationRate - 55) * 0.006;
  const infDelta = (p.welfareSpending - 55) * 0.01 - (p.agricultureSubsidy - 50) * 0.006;
  const unempDelta = -(p.infrastructureCapex - 55) * 0.008 - (p.educationHealth - 50) * 0.005;
  const fiscalDelta =
    (p.welfareSpending + p.agricultureSubsidy + p.infrastructureCapex + p.defenseBudget + p.educationHealth - 285) *
      0.004 -
    (p.taxationRate - 50) * 0.008;

  next.kpis.gdpGrowth = round1(clamp(next.kpis.gdpGrowth + gdpDelta, 2.0, 11.0));
  next.kpis.inflation = round1(clamp(next.kpis.inflation + infDelta, 2.0, 13.5));
  next.kpis.unemployment = round1(clamp(next.kpis.unemployment + unempDelta, 2.5, 15.0));
  next.kpis.fiscalDeficit = round1(clamp(next.kpis.fiscalDeficit + fiscalDelta, 2.8, 9.5));

  // Voter bloc drift from KPIs
  if (next.kpis.inflation > 6.2) {
    next.voterBlocs.urbanMiddle = clamp(next.voterBlocs.urbanMiddle - 2, 10, 100);
    next.voterBlocs.ruralPoor = clamp(next.voterBlocs.ruralPoor - 2, 10, 100);
  } else if (next.kpis.inflation < 4.5) {
    next.voterBlocs.urbanMiddle = clamp(next.voterBlocs.urbanMiddle + 1, 10, 100);
  }
  if (next.kpis.gdpGrowth >= 7.0) {
    next.voterBlocs.corporate = clamp(next.voterBlocs.corporate + 2, 10, 100);
    next.voterBlocs.youth = clamp(next.voterBlocs.youth + 1, 10, 100);
  }

  // 3. Ministry Scorecard & Cabinet Reshuffle Logic (for Cabinet Minister mode)
  next.ministries.forEach((m) => {
    if (m.isPlayerControlled && next.player.role === 'MINISTER') {
      const perfDelta = (m.budgetSlider - 55) * 0.08 - (m.corruptionExposure > 40 ? 2 : 0);
      m.performanceIndex = clamp(Math.round(m.performanceIndex + perfDelta), 10, 100);
      m.publicApproval = clamp(Math.round(m.publicApproval + (m.performanceIndex - 55) * 0.07), 10, 100);
    } else if (!m.isPlayerControlled) {
      // Deterministic AI minister variance
      const drift = ((next.turn * 7 + m.name.length) % 5) - 2;
      m.performanceIndex = clamp(m.performanceIndex + drift, 35, 92);
      m.publicApproval = clamp(m.publicApproval + Math.sign(drift), 32, 88);
    }
  });

  if (next.player.role === 'MINISTER' && next.player.assignedMinistryId) {
    const myMin = next.ministries.find((m) => m.id === next.player.assignedMinistryId);
    if (myMin) {
      const sortedByPerf = [...next.ministries].sort((a, b) => b.performanceIndex - a.performanceIndex);
      const rank = sortedByPerf.findIndex((m) => m.id === myMin.id) + 1;
      if (rank === 1 && next.metrics.partyTrust >= 76 && myMin.id !== 'finance' && myMin.id !== 'home') {
        // Promotion to Finance/Home!
        const promotedId: MinistryId = myMin.id === 'railways' ? 'home' : 'finance';
        next.player.assignedMinistryId = promotedId;
        next.ministries.forEach((m) => {
          m.isPlayerControlled = m.id === promotedId;
          if (m.id === promotedId) m.ministerName = next.player.name;
        });
        next.metrics.nationalPop = clamp(next.metrics.nationalPop + 4, 0, 100);
        next.newsTicker.unshift({
          id: `news_promo_${next.turn}`,
          turn: next.turn,
          dateLabel,
          headline: `CABINET RESHUFFLE: Top-ranked Minister ${next.player.name} promoted to ${
            next.ministries.find((m) => m.id === promotedId)?.name
          }!`,
          category: 'Politics',
        });
      } else if (myMin.performanceIndex < 36 || myMin.corruptionExposure > 78) {
        // Demoted / Sacked in reshuffle
        next.player.role = 'MP';
        next.player.assignedMinistryId = null;
        next.ministries.forEach((m) => {
          m.isPlayerControlled = false;
        });
        next.metrics.partyTrust = clamp(next.metrics.partyTrust - 12, 0, 100);
        next.newsTicker.unshift({
          id: `news_sack_${next.turn}`,
          turn: next.turn,
          dateLabel,
          headline: `CABINET RESHUFFLE: ${next.player.name} dropped from Council of Ministers amid ministry scrutiny.`,
          category: 'Politics',
        });
      }
    }
  }

  // 4. Business Empire Passive Revenue & Conflict-of-Interest / Raid Risk
  let mediaBoostTotal = 0;
  const inGovernment = next.player.role === 'PM' || next.player.role === 'MINISTER';
  next.businesses.forEach((biz) => {
    if (!biz.owned) return;
    if (biz.underRaid) {
      biz.underRaid = false; // Raid clears after 1 turn of frozen earnings
      return;
    }
    const mult = 1 + (biz.level - 1) * 0.45;
    next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr + biz.monthlyWhiteCr * mult);
    next.finances.slushFundCr = round1(next.finances.slushFundCr + biz.monthlySlushCr * mult);
    mediaBoostTotal += biz.mediaBoost * biz.level;
    if (inGovernment && biz.conflictRisk >= 3) {
      next.player.auditRisk = clamp(next.player.auditRisk + biz.conflictRisk, 0, 100);
    }
  });

  if (mediaBoostTotal > 0) {
    next.tvNetworks.forEach((tv) => {
      tv.playerFavorability = clamp(tv.playerFavorability + Math.min(3, Math.round(mediaBoostTotal / 6)), 10, 95);
    });
  }

  // High exposure triggers ED/CBI probe or raid
  if (next.player.corruptionExposure >= 60 && next.turn % 3 === 0) {
    const existingProbe = next.courtCases.find((c) => c.target === 'Player' && c.agency === 'ED' && c.stage !== 'Dismissed');
    if (!existingProbe) {
      next.courtCases.unshift({
        id: `case_ed_${next.turn}`,
        title: 'ED PMLA Money Laundering & Shell Asset Inquiry',
        agency: 'ED',
        target: 'Player',
        targetName: next.player.name,
        severity: 'Critical',
        stage: 'Preliminary Inquiry',
        convictionRisk: 42,
        advocateTier: 'None',
        bailStatus: 'Not Required',
        monthsRemaining: 7,
      });
      next.newsTicker.unshift({
        id: `news_ed_${next.turn}`,
        turn: next.turn,
        dateLabel,
        headline: `BREAKING: Enforcement Directorate registers ECIR inquiry linked to ${next.player.name}'s associates.`,
        category: 'Courts',
      });
    }
  }

  // 5. Constituency Projects Progress
  next.constituencyProjects.forEach((proj) => {
    if (proj.status === 'In Progress') {
      proj.progress = Math.min(100, proj.progress + 34);
      if (proj.progress >= 100) {
        if (proj.skimmedKickback && next.turn % 3 === 0) {
          proj.status = 'Scandal Hit';
          next.metrics.constituencyPop = clamp(next.metrics.constituencyPop - 5, 0, 100);
          next.player.corruptionExposure = clamp(next.player.corruptionExposure + 12, 0, 100);
          next.newsTicker.unshift({
            id: `news_proj_scandal_${next.turn}`,
            turn: next.turn,
            dateLabel,
            headline: `SCANDAL: Substandard work exposed in "${proj.name}" after kickback skim allegations!`,
            category: 'Crisis',
          });
        } else {
          proj.status = 'Completed';
          next.metrics.constituencyPop = clamp(next.metrics.constituencyPop + proj.seatPopReward, 0, 100);
          const homeSt = next.states.find((s) => s.id === next.player.homeStateId);
          if (homeSt) homeSt.playerStatePop = clamp(homeSt.playerStatePop + 2, 0, 100);
          next.newsTicker.unshift({
            id: `news_proj_done_${next.turn}`,
            turn: next.turn,
            dateLabel,
            headline: `Constituency milestone: "${proj.name}" inaugurated to strong local acclaim.`,
            category: 'Politics',
          });
        }
      }
    }
  });

  // 6. Court Cases Progression
  next.courtCases.forEach((c) => {
    if (c.stage === 'Dismissed' || c.stage === 'Convicted') return;
    c.monthsRemaining = Math.max(0, c.monthsRemaining - 1);
    if (c.monthsRemaining === 0 && c.target === 'Player') {
      const defenseReduction =
        c.advocateTier === 'Constitutional Luminary'
          ? 34
          : c.advocateTier === 'Senior Advocate'
          ? 20
          : c.advocateTier === 'Local Counsel'
          ? 8
          : 0;
      const effectiveRisk = clamp(c.convictionRisk - defenseReduction, 5, 95);
      if (effectiveRisk >= 55 && c.bailStatus !== 'Anticipatory Bail') {
        c.stage = 'Trial Hearings';
        c.bailStatus = 'Custody';
        c.monthsRemaining = 4;
        next.player.inCustodyTurns = Math.max(next.player.inCustodyTurns, 2);
        next.maxActionPoints = 3;
        next.actionPoints = 3;
        next.player.sympathyWave = clamp(next.player.sympathyWave + 8, 0, 24);
        next.newsTicker.unshift({
          id: `news_custody_${next.turn}`,
          turn: next.turn,
          dateLabel,
          headline: `COURT ORDER: ${next.player.name} remanded to judicial custody in "${c.title}" — supporters rally!`,
          category: 'Courts',
        });
      } else {
        c.stage = 'Dismissed';
        next.metrics.nationalPop = clamp(next.metrics.nationalPop + 2, 0, 100);
        next.newsTicker.unshift({
          id: `news_dismiss_${next.turn}`,
          turn: next.turn,
          dateLabel,
          headline: `COURT RELIEF: "${c.title}" quashed/dismissed for lack of prosecutorial evidence.`,
          category: 'Courts',
        });
      }
    }
  });

  // 7. Smart Opposition / Rival AI Turn Engine
  const briefing: IntelEntry[] = [];
  const rivalNPCs = next.npcs.filter((n) => n.partyId !== next.player.partyId);
  const weakestState = [...next.states].sort((a, b) => a.playerStatePop - b.playerStatePop)[0];
  const strongestState = [...next.states].sort((a, b) => b.playerStatePop - a.playerStatePop)[0];

  if (rivalNPCs.length > 0 && weakestState) {
    const leadRival = rivalNPCs[next.turn % rivalNPCs.length];
    const rivalParty = next.parties.find((pt) => pt.id === leadRival.partyId);
    weakestState.playerStatePop = clamp(weakestState.playerStatePop - 2, 10, 95);
    weakestState.partyStrength[leadRival.partyId] = clamp((weakestState.partyStrength[leadRival.partyId] ?? 15) + 2, 5, 70);
    briefing.push({
      id: `intel_state_${next.turn}`,
      actor: leadRival.name,
      partyShort: rivalParty?.shortName ?? 'OPP',
      action: `Launched a 14-district Yatra targeting your vulnerable booths in ${weakestState.name}.`,
      effect: `${weakestState.name} approval -2% · ${rivalParty?.shortName} state strength +2`,
      threatLevel: 'High',
    });
  }

  if (next.player.corruptionExposure >= 35 && rivalNPCs.length > 1) {
    const attackRival = rivalNPCs[(next.turn + 1) % rivalNPCs.length];
    const rivalParty = next.parties.find((pt) => pt.id === attackRival.partyId);
    next.metrics.nationalPop = clamp(next.metrics.nationalPop - 2, 0, 100);
    briefing.push({
      id: `intel_expose_${next.turn}`,
      actor: attackRival.name,
      partyShort: rivalParty?.shortName ?? 'OPP',
      action: 'Held a televised press dossier exposing your audit trail and demanded a JPC probe.',
      effect: 'National Popularity -2% · Media scrutiny elevated',
      threatLevel: 'High',
    });
  } else if (strongestState && rivalNPCs.length > 1) {
    const allianceRival = rivalNPCs[(next.turn + 1) % rivalNPCs.length];
    const rivalParty = next.parties.find((pt) => pt.id === allianceRival.partyId);
    briefing.push({
      id: `intel_poach_${next.turn}`,
      actor: allianceRival.name,
      partyShort: rivalParty?.shortName ?? 'OPP',
      action: `Quietly sounded out 4 dissatisfied backbenchers from ${strongestState.name} ahead of the next session.`,
      effect: 'Monitor your Faction Loyalty in Backroom tab',
      threatLevel: 'Medium',
    });
  }

  if (next.metrics.loyalMPs > 4 && next.turn % 3 === 0) {
    next.metrics.loyalMPs = Math.max(2, next.metrics.loyalMPs - 1);
    briefing.push({
      id: `intel_whip_${next.turn}`,
      actor: 'Rival Floor Managers',
      partyShort: 'FLOOR',
      action: 'Poached 1 fence-sitting MP from your personal faction using state board chairmanships.',
      effect: 'Loyal MPs -1',
      threatLevel: 'Medium',
    });
  }
  next.turnBriefing = briefing;

  // 8. Expire old secret deals & generate a fresh temptation deal every 2 turns
  next.secretDeals = next.secretDeals.filter((d) => d.status !== 'Pending' || d.expiresTurn >= next.turn);
  if (next.turn % 2 === 0 && next.secretDeals.filter((d) => d.status === 'Pending').length < 3) {
    const newDeal: SecretDeal = {
      id: `deal_dyn_${next.turn}`,
      title:
        next.turn % 4 === 0
          ? 'Stay Absent During Crucial Parliamentary Division'
          : 'Quietly Clear Coastal SEZ Environmental Waiver',
      senderName: next.turn % 4 === 0 ? 'Rival Floor Whip' : 'Rajeshwar Singhal',
      senderOrg: next.turn % 4 === 0 ? 'Backchannel Broker' : 'Bharat Ports & Logistics',
      description:
        next.turn % 4 === 0
          ? 'Take a sudden "medical leave" during the upcoming floor test vote in exchange for ₹55 Cr slush support.'
          : 'Fast-track port corridor clearance without fresh hearings for ₹38 Cr in electoral slush funds.',
      category: next.turn % 4 === 0 ? 'CrossVote' : 'Kickback',
      slushOfferCr: next.turn % 4 === 0 ? 55 : 38,
      whiteOfferCr: 0,
      exposureDelta: next.turn % 4 === 0 ? 15 : 11,
      loyaltyDelta: next.turn % 4 === 0 ? -10 : 0,
      popDelta: -2,
      expiresTurn: next.turn + 3,
      status: 'Pending',
    };
    next.secretDeals.unshift(newDeal);
  }

  // 9. Organic National Crisis trigger every 2-3 turns if < 2 active crises
  const activeCrises = next.crises.filter((c) => !c.resolved);
  if (next.turn % 2 === 1 && activeCrises.length < 2) {
    const template = ORGANIC_CRISIS_POOL[(next.turn + next.month) % ORGANIC_CRISIS_POOL.length];
    const crisis: CrisisEvent = {
      ...structuredClone(template),
      id: `crisis_t${next.turn}`,
      turnTriggered: next.turn,
      resolved: false,
    };
    next.crises.unshift(crisis);
    next.newsTicker.unshift({
      id: `news_crisis_${next.turn}`,
      turn: next.turn,
      dateLabel,
      headline: `URGENT CRISIS: ${crisis.title}`,
      category: 'Crisis',
      impactSummary: crisis.summary,
    });
  }

  // 10. Anti-incumbency / Opposition momentum drift
  const isRuling = next.coalitionPartnerIds.includes(next.player.partyId);
  if (isRuling && next.kpis.unemployment > 8.0) {
    next.metrics.nationalPop = clamp(next.metrics.nationalPop - 1, 0, 100);
  }

  // Trim ticker length
  next.newsTicker = next.newsTicker.slice(0, 35);
  next.socialFeed = next.socialFeed.slice(0, 30);

  // 11. Trigger scheduled election when countdown reaches 0
  if (next.monthsToElection <= 0) {
    next = resolveElection(next, 'Scheduled General Election');
  }

  return next;
}

export function applyAIOutcome(state: GameState, outcome: AIActionResult, promptLabel: string): GameState {
  const next = structuredClone(state);
  const d = outcome.deltas ?? {};

  if (d.constituencyPop) next.metrics.constituencyPop = clamp(Math.round(next.metrics.constituencyPop + d.constituencyPop), 0, 100);
  if (d.nationalPop) next.metrics.nationalPop = clamp(Math.round(next.metrics.nationalPop + d.nationalPop), 0, 100);
  if (d.partyTrust) next.metrics.partyTrust = clamp(Math.round(next.metrics.partyTrust + d.partyTrust), 0, 100);
  if (d.cadreSupport) next.metrics.cadreSupport = clamp(Math.round(next.metrics.cadreSupport + d.cadreSupport), 0, 100);
  if (d.loyalMPs) next.metrics.loyalMPs = clamp(Math.round(next.metrics.loyalMPs + d.loyalMPs), 0, 200);
  if (d.whiteWealthCr) next.finances.whiteWealthCr = round1(Math.max(0, next.finances.whiteWealthCr + d.whiteWealthCr));
  if (d.slushFundCr) next.finances.slushFundCr = round1(Math.max(0, next.finances.slushFundCr + d.slushFundCr));
  if (d.partyTreasuryCr) next.finances.partyTreasuryCr = round1(Math.max(0, next.finances.partyTreasuryCr + d.partyTreasuryCr));
  if (d.corruptionExposure) next.player.corruptionExposure = clamp(Math.round(next.player.corruptionExposure + d.corruptionExposure), 0, 100);
  if (d.mediaBuzz) next.player.mediaBuzz = clamp(Math.round(next.player.mediaBuzz + d.mediaBuzz), 0, 100);
  if (d.gdpGrowth) next.kpis.gdpGrowth = round1(clamp(next.kpis.gdpGrowth + d.gdpGrowth, 1.5, 11.5));
  if (d.inflation) next.kpis.inflation = round1(clamp(next.kpis.inflation + d.inflation, 1.5, 14));
  if (d.unemployment) next.kpis.unemployment = round1(clamp(next.kpis.unemployment + d.unemployment, 2, 16));
  if (d.socialHarmony) next.kpis.socialHarmony = clamp(Math.round(next.kpis.socialHarmony + d.socialHarmony), 5, 100);
  if (d.security) next.kpis.security = clamp(Math.round(next.kpis.security + d.security), 5, 100);

  const dateLabel = formatDateLabel(next.month, next.year);

  if (outcome.headline) {
    next.newsTicker.unshift({
      id: `news_ai_${Date.now()}`,
      turn: next.turn,
      dateLabel,
      headline: outcome.headline,
      category: 'Politics',
      impactSummary: outcome.narrative.slice(0, 110),
    });
  }

  if (outcome.socialPost?.content) {
    next.socialFeed.unshift({
      id: `post_ai_${Date.now()}`,
      author: outcome.socialPost.author || 'Sansad Pulse',
      handle: outcome.socialPost.handle || '@SansadPulseIN',
      roleTag: 'Live Reaction',
      content: outcome.socialPost.content,
      hashtag: outcome.socialPost.hashtag || '#IndianPolitics',
      likes: 1800 + Math.abs(d.nationalPop ?? 2) * 650,
      reposts: 520 + Math.abs(d.mediaBuzz ?? 3) * 210,
      sentiment: outcome.socialPost.sentiment || 'Viral',
      timestamp: 'Just now',
    });
  }

  if (outcome.newCourtCase?.title) {
    next.courtCases.unshift({
      id: `case_ai_${Date.now()}`,
      title: outcome.newCourtCase.title,
      agency: outcome.newCourtCase.agency || 'Supreme Court',
      target: 'Player',
      targetName: next.player.name,
      severity: outcome.newCourtCase.severity || 'Medium',
      stage: 'Preliminary Inquiry',
      convictionRisk: outcome.newCourtCase.severity === 'Critical' ? 52 : 28,
      advocateTier: 'None',
      bailStatus: 'Not Required',
      monthsRemaining: 6,
    });
  }

  if (outcome.newBill?.title) {
    const newBill: Bill = {
      id: `bill_custom_${Date.now()}`,
      title: outcome.newBill.title,
      shortCode: outcome.newBill.shortCode || `BILL-${next.turn}`,
      category: outcome.newBill.category || 'Custom',
      summary: outcome.newBill.summary,
      sponsorPartyId: next.player.partyId,
      stage: next.player.role === 'PM' ? 'Cabinet' : 'Draft',
      isCustom: true,
      whipIssued: false,
      amendmentsAccepted: 0,
      debateLog: [],
      impacts: outcome.newBill.impacts ?? { nationalPop: 3 },
    };
    next.bills.unshift(newBill);
  }

  if (outcome.newCrisis?.title) {
    next.crises.unshift({
      id: `crisis_ai_${Date.now()}`,
      title: outcome.newCrisis.title,
      severity: outcome.newCrisis.severity || 'High',
      category: outcome.newCrisis.category || 'Scandal',
      summary: outcome.newCrisis.summary,
      resolved: false,
      turnTriggered: next.turn,
      options:
        outcome.newCrisis.options && outcome.newCrisis.options.length >= 2
          ? outcome.newCrisis.options
          : [
              {
                id: 'ai_opt_1',
                label: 'Take decisive public ownership & announce reform package',
                popDelta: 3,
                partyTrustDelta: 1,
                outcomeText: 'Your swift political response calms public debate.',
              },
              {
                id: 'ai_opt_2',
                label: 'Launch fierce counter-offensive blaming rival sabotage',
                popDelta: -1,
                partyTrustDelta: 3,
                exposureDelta: 4,
                outcomeText: 'Your core cadre rallies behind your aggressive stance.',
              },
            ],
    });
  }

  next.aiHistory.unshift({
    id: `aih_${Date.now()}`,
    turn: next.turn,
    prompt: promptLabel,
    narrative: outcome.narrative,
    source: outcome.source,
    model: outcome.modelUsed,
  });
  next.aiHistory = next.aiHistory.slice(0, 20);

  return next;
}

export function generateLocalFallbackAI(
  kind: 'speech' | 'custom_bill' | 'social_post' | 'tv_interview_start' | 'tv_interview_answer' | 'all_party' | 'custom_move' | 'dynamic_scenario',
  userText: string,
  state: GameState,
  errorReason?: string
): AIActionResult {
  const cleanText = userText.trim() || 'Strategic parliamentary intervention';
  const party = state.parties.find((p) => p.id === state.player.partyId);
  const homeConst = state.constituencies.find((c) => c.id === state.player.homeConstituencyId);
  const lower = cleanText.toLowerCase();

  const isPopulist = /farmer|msp|jobs|youth|hospital|water|free|welfare|inflation|price/.test(lower);
  const isAggressive = /scam|expose|raid|protest|bandh|resign|attack|corrupt|arrest/.test(lower);
  const isReform = /tax|gst|digital|ai|infra|highway|reform|startup|invest|court/.test(lower);

  if (kind === 'custom_bill') {
    const shortCode = `CUST-${state.turn}${Math.floor(Math.random() * 9)}`;
    return {
      narrative: `Your legislative cell drafted "${cleanText}" with legal vetting from parliamentary counsel. Floor whips across ${party?.shortName ?? 'your party'} are assessing coalition numbers ahead of introduction.`,
      headline: `${state.player.name} drafts new legislative bill: "${cleanText.slice(0, 68)}"`,
      socialPost: {
        author: 'PRS Legislative Desk',
        handle: '@PRSWatchIN',
        content: `New draft bill tabled by ${state.player.name}: "${cleanText.slice(0, 110)}". Analysts expect heated debate in the upcoming sitting.`,
        hashtag: '#SansadBills',
        sentiment: 'Neutral',
      },
      deltas: {
        nationalPop: isPopulist || isReform ? 3 : 1,
        partyTrust: 2,
        mediaBuzz: 5,
      },
      newBill: {
        title: cleanText.length > 8 ? cleanText : 'Special Governance Reform Bill, 2026',
        shortCode,
        category: 'Custom',
        summary: `Custom legislation authored by ${state.player.name} addressing ${cleanText}.`,
        impacts: {
          nationalPop: isPopulist ? 4 : 2,
          gdp: isReform ? 0.3 : 0.1,
          socialHarmony: isAggressive ? -3 : 3,
          fiscalDeficit: isPopulist ? 0.25 : 0,
        },
      },
      source: 'fallback',
      modelUsed: 'local-engine',
      errorMessage: errorReason,
    };
  }

  if (kind === 'tv_interview_start') {
    return {
      narrative: `Studio cameras roll live on prime-time television. Millions tune in as the anchor opens with tough questions tailored to your current record.`,
      headline: `LIVE PRIMETIME: ${state.player.name} faces fiery studio grilling on national television`,
      socialPost: {
        author: 'TV News Tracker',
        handle: '@PrimeTimeTRP',
        content: `${state.player.name} takes the hot seat tonight! Expect fireworks on inflation (${state.kpis.inflation}%), jobs, and Sansad strategy.`,
        hashtag: '#LiveInterview',
        sentiment: 'Viral',
      },
      deltas: { mediaBuzz: 6 },
      interviewQuestions: [
        {
          question: `Retail inflation stands at ${state.kpis.inflation}% and unemployment at ${state.kpis.unemployment}%. Voters in ${homeConst?.name ?? 'your constituency'} are asking why relief hasn't reached their kitchen budgets yet—what is your direct answer?`,
          context: 'Economic Accountability',
        },
        {
          question:
            state.player.corruptionExposure > 30
              ? `Opponents are circulating audit dossiers alleging backroom deals and a ${state.player.corruptionExposure}% exposure index around your camp. Will you submit to an independent probe?`
              : `Your rivals claim your party's parliamentary floor strategy is undermining coalition consensus. Are you preparing for horse-trading or a snap test of strength?`,
          context: 'Integrity & Coalition Math',
        },
        {
          question: `With ${state.monthsToElection} months left to the next General Election, what single concrete guarantee will convince undecided Indian voters to back ${party?.shortName ?? 'your front'}?`,
          context: 'Electoral Vision',
        },
      ],
      source: 'fallback',
      modelUsed: 'local-engine',
      errorMessage: errorReason,
    };
  }

  if (kind === 'tv_interview_answer') {
    const popGain = isPopulist || isReform ? 3 : isAggressive ? 2 : 1;
    return {
      narrative: `Your televised reply drew sharp panel debate across social media, shifting prime-time sentiment.`,
      headline: `${state.player.name}'s sharp prime-time comeback trends across Indian newsrooms`,
      socialPost: {
        author: 'Civic Debate Live',
        handle: '@CivicDebateIN',
        content: `Quote of the night from ${state.player.name}: "${cleanText.slice(0, 100)}" — clips crossing 400k views within minutes.`,
        hashtag: '#PrimetimeClash',
        sentiment: popGain >= 2 ? 'Supportive' : 'Neutral',
      },
      deltas: {
        nationalPop: popGain,
        mediaBuzz: 5,
        partyTrust: isAggressive ? 2 : 1,
      },
      anchorReaction:
        isAggressive
          ? `The anchor pushes back sharply, calling your counter-attack "classic political diversion," though studio TRP spikes dramatically.`
          : `The anchor nods at the specifics while pressing on fiscal timelines, giving your argument credible airtime.`,
      source: 'fallback',
      modelUsed: 'local-engine',
      errorMessage: errorReason,
    };
  }

  if (kind === 'dynamic_scenario') {
    const scenarios = [
      {
        title: 'Supreme Court Suo Motu Notice on Electoral Funding & Agency Autonomy',
        category: 'Judiciary' as const,
        summary:
          'A Constitution Bench has summoned top law officers and party presidents after whistleblower documents alleged selective enforcement ahead of state polls.',
      },
      {
        title: 'Midnight Resort Politics: 14 Coalition MPs Go Incommunicado in Goa',
        category: 'Coalition' as const,
        summary:
          'Intelligence reports confirm a chartered aircraft flew 14 wavering MPs to a coastal resort amid rumors of a surprise Floor Test demand.',
      },
      {
        title: 'Investigative Sting Exposes Infra Tender Cartel Linked to Senior Whips',
        category: 'Scandal' as const,
        summary:
          'Hidden-camera footage aired simultaneously across three portals showing lobbyists bragging about fixed highway contracts.',
      },
    ];
    const picked = scenarios[state.turn % scenarios.length];
    return {
      narrative: `Unscripted political shockwave hits Lutyens' Delhi: ${picked.title}. ${picked.summary}`,
      headline: `FLASHPOINT: ${picked.title}`,
      socialPost: {
        author: 'Lutyens Insider',
        handle: '@LutyensWire',
        content: `Emergency meetings underway across New Delhi! ${picked.title} could reshape the Lok Sabha floor equation overnight.`,
        hashtag: '#BreakingSansad',
        sentiment: 'Viral',
      },
      deltas: { mediaBuzz: 8, nationalPop: -1 },
      newCrisis: {
        title: picked.title,
        severity: 'Critical',
        category: picked.category,
        summary: picked.summary,
        options: [
          {
            id: 'dyn_opt_1',
            label: 'Convene emergency War Room & issue transparent white paper',
            popDelta: 3,
            partyTrustDelta: 2,
            exposureDelta: -3,
            outcomeText: 'Proactive transparency stabilizes nervous allies and neutralizes media panic.',
          },
          {
            id: 'dyn_opt_2',
            label: 'Deploy backchannel whips & counter-attack rival leadership',
            popDelta: -1,
            partyTrustDelta: 4,
            exposureDelta: 6,
            outcomeText: 'Your floor managers lock down wavering MPs, though opposition outrage intensifies.',
          },
        ],
      },
      source: 'fallback',
      modelUsed: 'local-engine',
      errorMessage: errorReason,
    };
  }

  if (kind === 'all_party') {
    return {
      narrative: `Inside the Parliament Library Building, party floor leaders responded cautiously to your proposal: "${cleanText}". Regional parties agreed to pause disruptions for 30 days in exchange for bipartisan committee representation.`,
      headline: `All-Party Summit: ${state.player.name} brokers working truce on key national agenda`,
      socialPost: {
        author: 'Parliamentary Affairs Desk',
        handle: '@SansadAffairs',
        content: `Constructive breakthrough at the All-Party Meeting led by ${state.player.name}. Floor leaders signal willingness to debate pending bills.`,
        hashtag: '#AllPartyMeet',
        sentiment: 'Supportive',
      },
      deltas: {
        nationalPop: 3,
        partyTrust: 2,
        socialHarmony: 4,
        mediaBuzz: 4,
      },
      source: 'fallback',
      modelUsed: 'local-engine',
      errorMessage: errorReason,
    };
  }

  // Speech, social_post, or custom_move
  const popDelta = isPopulist ? 3 : isReform ? 2 : isAggressive ? 1 : 2;
  const seatDelta = kind === 'speech' ? 3 : 1;
  return {
    narrative: `Your ${kind === 'speech' ? 'Zero Hour address in the Lok Sabha' : kind === 'social_post' ? 'JanManch digital offensive' : 'custom political maneuver'} ("${cleanText.slice(0, 120)}") sparked immediate reactions across party whips and television newsrooms. ${
      isPopulist
        ? 'Grassroots voters and constituency cadres amplified the message widely.'
        : isAggressive
        ? 'Opposition spokespersons scrambled to issue point-by-point rebuttals.'
        : 'Policy analysts noted the disciplined framing and timing.'
    }`,
    headline: `${state.player.name} triggers nationwide debate: "${cleanText.slice(0, 72)}"`,
    socialPost: {
      author: kind === 'social_post' ? state.player.name : 'Bharat Political Pulse',
      handle: kind === 'social_post' ? `@${state.player.name.replace(/\s+/g, '')}` : '@BharatPulseIN',
      content:
        kind === 'social_post'
          ? cleanText.slice(0, 220)
          : `Strong intervention by ${state.player.name} (${party?.shortName}): "${cleanText.slice(0, 120)}" — reverberating across ${homeConst?.name ?? 'Delhi'}!`,
      hashtag: isPopulist ? '#JanAwaaz' : isAggressive ? '#SansadShowdown' : '#SovereignIndia',
      sentiment: isAggressive ? 'Viral' : 'Supportive',
    },
    deltas: {
      constituencyPop: seatDelta,
      nationalPop: popDelta,
      partyTrust: isAggressive ? 2 : 1,
      cadreSupport: isPopulist ? 3 : 1,
      mediaBuzz: 6,
    },
    source: 'fallback',
    modelUsed: 'local-engine',
    errorMessage: errorReason,
  };
}

export function serializeSave(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function parseSave(raw: string): GameState {
  const parsed = JSON.parse(raw) as Partial<GameState>;
  if (
    !parsed ||
    typeof parsed.turn !== 'number' ||
    !parsed.player ||
    !parsed.metrics ||
    !Array.isArray(parsed.parties) ||
    !Array.isArray(parsed.states) ||
    !Array.isArray(parsed.ministries)
  ) {
    throw new Error('Invalid SANSAD save file format.');
  }
  return parsed as GameState;
}
