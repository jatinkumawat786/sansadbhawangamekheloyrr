import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_LOK_SABHA_SEATS,
  calculateLokSabhaProjection,
  calculateSpeakerMicChance,
  createInitialGameState,
  evaluateBillVote,
  getTenthScheduleStatus,
  parseSave,
  processTurnAdvance,
  resolveElection,
  serializeSave,
} from './gameEngine';

test('Lok Sabha seat projection always sums to exactly 543 seats', () => {
  const state = createInitialGameState({
    leaderName: 'Vikramaditya Rao',
    mode: 'PM',
    partyId: 'brld',
    homeStateId: 'up',
    homeConstituencyId: 'varanasi',
    ideology: 'Nationalist Reformer',
  });
  const proj = calculateLokSabhaProjection(state);
  const sum = Object.values(proj.byParty).reduce((a, b) => a + b, 0);
  assert.equal(sum, TOTAL_LOK_SABHA_SEATS);
  assert.ok(proj.rulingCoalitionSeats > 0);
  assert.ok(proj.oppositionAllianceSeats > 0);
});

test('Cabinet Minister mode enforces strict single-ministry control', () => {
  const state = createInitialGameState({
    leaderName: 'Ananya Deshmukh',
    mode: 'MINISTER',
    partyId: 'brld',
    homeStateId: 'mah',
    homeConstituencyId: 'nagpur',
    ideology: 'Economic Liberal',
    ministryId: 'railways',
  });
  const controlled = state.ministries.filter((m) => m.isPlayerControlled);
  assert.equal(controlled.length, 1);
  assert.equal(controlled[0].id, 'railways');
  assert.equal(controlled[0].ministerName, 'Ananya Deshmukh');
  assert.equal(state.ministries.filter((m) => !m.isPlayerControlled).length, 7);
});

test('Speaker mic chance is 100% for PM/LoP and probability-gated for Local MP', () => {
  const pmState = createInitialGameState({
    leaderName: 'Dev Sen',
    mode: 'PM',
    partyId: 'brld',
    homeStateId: 'up',
    homeConstituencyId: 'varanasi',
    ideology: 'Nationalist Reformer',
  });
  assert.equal(calculateSpeakerMicChance(pmState), 100);

  const mpState = createInitialGameState({
    leaderName: 'Rohan Verma',
    mode: 'MP',
    partyId: 'idc',
    homeStateId: 'har',
    homeConstituencyId: 'rohtak',
    ideology: 'Social Democrat',
  });
  const mpChance = calculateSpeakerMicChance(mpState);
  assert.ok(mpChance < 100 && mpChance >= 18);
  assert.equal(mpState.micGrantedThisTurn, false);
});

test('10th Schedule Anti-Defection requires 2/3rds loyal MPs for legal split', () => {
  const state = createInitialGameState({
    leaderName: 'Karan Mehta',
    mode: 'MP',
    partyId: 'sjp',
    homeStateId: 'mah',
    homeConstituencyId: 'south_mumbai',
    ideology: 'Economic Liberal',
  });
  const sjp = state.parties.find((p) => p.id === 'sjp')!;
  const statusLow = getTenthScheduleStatus(state);
  assert.equal(statusLow.canLegallySplit, false);
  assert.equal(statusLow.requiredForSplit, Math.ceil((sjp.seats * 2) / 3));

  state.metrics.loyalMPs = statusLow.requiredForSplit;
  const statusHigh = getTenthScheduleStatus(state);
  assert.equal(statusHigh.canLegallySplit, true);
});

test('Bill division vote updates stage, tally, and detects Whip defiance', () => {
  const state = createInitialGameState({
    leaderName: 'Meera Nair',
    mode: 'MP',
    partyId: 'brld',
    homeStateId: 'ker',
    homeConstituencyId: 'thiruvananthapuram',
    ideology: 'Social Democrat',
  });
  // bill_agri is sponsored by brld and has whipIssued = true
  const res = evaluateBillVote(state, 'bill_agri', 'No');
  assert.equal(res.whipDefied, true);
  assert.ok(res.disqualificationWarning?.includes('10th Schedule'));
  const updatedBill = res.nextState.bills.find((b) => b.id === 'bill_agri')!;
  assert.ok(updatedBill.stage === 'Passed' || updatedBill.stage === 'Defeated');
  assert.ok((updatedBill.ayes ?? 0) > 0 && (updatedBill.noes ?? 0) > 0);
});

test('Turn advance progresses calendar, credits businesses, runs rival AI, and resets AP', () => {
  const state = createInitialGameState({
    leaderName: 'Arjun Malhotra',
    mode: 'PM',
    partyId: 'brld',
    homeStateId: 'del',
    homeConstituencyId: 'new_delhi',
    ideology: 'Nationalist Reformer',
  });
  state.actionPoints = 1;
  const initialWhite = state.finances.whiteWealthCr;
  const next = processTurnAdvance(state);
  assert.equal(next.turn, 2);
  assert.equal(next.month, 3);
  assert.equal(next.actionPoints, 5);
  assert.ok(next.finances.whiteWealthCr > initialWhite);
  assert.ok(next.turnBriefing.length >= 1);
});

test('Election loss transitions PM seamlessly to Opposition without Game Over', () => {
  const state = createInitialGameState({
    leaderName: 'Suresh Tiwari',
    mode: 'PM',
    partyId: 'brld',
    homeStateId: 'up',
    homeConstituencyId: 'varanasi',
    ideology: 'Nationalist Reformer',
  });
  // Tank national popularity & ruling party state strength so opposition wins
  state.metrics.nationalPop = 12;
  state.metrics.constituencyPop = 55;
  state.states.forEach((s) => {
    s.partyStrength.brld = 12;
    s.partyStrength.idc = 48;
    s.partyStrength.sjm = 28;
  });
  const after = resolveElection(state, 'Scheduled General Election');
  assert.equal(after.player.role, 'LOP');
  assert.equal(after.monthsToElection, 60);
  assert.ok(after.lastElectionResult);
  assert.equal(after.lastElectionResult?.playerNewRole, 'LOP');
});

test('Save serialization and parsing round-trips cleanly', () => {
  const state = createInitialGameState({
    leaderName: 'Priya Singh',
    mode: 'LOP',
    partyId: 'idc',
    homeStateId: 'up',
    homeConstituencyId: 'raebareli',
    ideology: 'Social Democrat',
  });
  const json = serializeSave(state);
  const restored = parseSave(json);
  assert.equal(restored.player.name, 'Priya Singh');
  assert.equal(restored.player.role, 'LOP');
  assert.equal(restored.states.length, 17);
  assert.ok(restored.constituencies.length >= 40);
});
